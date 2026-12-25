import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface RegisterDevicePayload {
  deviceToken: string;
  deviceOs: 'android' | 'ios';
  appVersion?: string;
}

export interface ExpoPushPayload {
  to: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  sound?: 'default';
  priority?: 'default' | 'normal' | 'high';
  channelId?: string;
}

export type PushNotificationKind =
  | 'new_like'
  | 'new_match'
  | 'new_message'
  | 'call_invite'
  | 'game_invite'
  | 'virtual_date';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_TOKEN_PREFIX = /^(ExpoPushToken|ExponentPushToken)\[/;

@Injectable()
export class PushNotificationsService {
  private readonly logger = new Logger(PushNotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registerDevice(accountId: string, payload: RegisterDevicePayload) {
    const token = String(payload.deviceToken || '').trim();
    if (!token || !EXPO_TOKEN_PREFIX.test(token)) {
      throw new BadRequestException('Invalid Expo push token format.');
    }

    const os = payload.deviceOs === 'ios' ? 'ios' : 'android';
    const existing = await this.prisma.userDevice.findFirst({
      where: { accountId, deviceToken: token },
    });

    if (existing) {
      return this.prisma.userDevice.update({
        where: { id: existing.id },
        data: {
          deviceOs: os,
          appVersion: payload.appVersion?.trim() || existing.appVersion,
          isActive: true,
        },
        select: { id: true, deviceOs: true, isActive: true, updatedAt: true },
      });
    }

    // Deactivate any stale binding of the exact same token on another account
    await this.prisma.userDevice.updateMany({
      where: { deviceToken: token, NOT: { accountId } },
      data: { isActive: false },
    });

    return this.prisma.userDevice.create({
      data: {
        accountId,
        deviceToken: token,
        deviceOs: os,
        appVersion: payload.appVersion?.trim() || null,
        isActive: true,
      },
      select: { id: true, deviceOs: true, isActive: true, updatedAt: true },
    });
  }

  async deactivateDevice(accountId: string, deviceToken: string) {
    const token = String(deviceToken || '').trim();
    if (!token) {
      return { deactivated: 0 };
    }
    const result = await this.prisma.userDevice.updateMany({
      where: { accountId, deviceToken: token, isActive: true },
      data: { isActive: false },
    });
    return { deactivated: result.count };
  }

  async getPreferences(accountId: string) {
    const prefs = await this.prisma.notificationPreference.findUnique({
      where: { accountId },
    });
    return {
      pushEnabled: prefs ? prefs.pushEnabled : true,
      soundEnabled: prefs ? prefs.soundEnabled : true,
      quietHoursStart: prefs?.quietHoursStart ?? null,
      quietHoursEnd: prefs?.quietHoursEnd ?? null,
    };
  }

  async updatePreferences(
    accountId: string,
    payload: {
      pushEnabled?: boolean;
      soundEnabled?: boolean;
      quietHoursStart?: string | null;
      quietHoursEnd?: string | null;
    },
  ) {
    return this.prisma.notificationPreference.upsert({
      where: { accountId },
      create: {
        accountId,
        pushEnabled: payload.pushEnabled ?? true,
        soundEnabled: payload.soundEnabled ?? true,
        quietHoursStart: payload.quietHoursStart ?? null,
        quietHoursEnd: payload.quietHoursEnd ?? null,
      },
      update: {
        ...(payload.pushEnabled !== undefined ? { pushEnabled: payload.pushEnabled } : {}),
        ...(payload.soundEnabled !== undefined ? { soundEnabled: payload.soundEnabled } : {}),
        ...(payload.quietHoursStart !== undefined
          ? { quietHoursStart: payload.quietHoursStart }
          : {}),
        ...(payload.quietHoursEnd !== undefined ? { quietHoursEnd: payload.quietHoursEnd } : {}),
      },
    });
  }

  /**
   * Privacy-safe push dispatch: never include raw message bodies, emails, or PII on lock screens.
   */
  async sendToAccount(
    accountId: string,
    notification: {
      kind: PushNotificationKind;
      deepLink?: string;
      data?: Record<string, string>;
    },
  ): Promise<{ sent: number; skippedReason?: string }> {
    const prefs = await this.getPreferences(accountId);
    if (!prefs.pushEnabled) {
      return { sent: 0, skippedReason: 'push_disabled' };
    }

    const devices = await this.prisma.userDevice.findMany({
      where: { accountId, isActive: true },
      select: { id: true, deviceToken: true },
    });
    if (devices.length === 0) {
      return { sent: 0, skippedReason: 'no_active_devices' };
    }

    const copy = this.resolvePrivacySafeCopy(notification.kind);
    const mergedData: Record<string, string> = {
      type: notification.kind,
      ...(notification.deepLink ? { deepLink: notification.deepLink } : {}),
      ...(notification.data ?? {}),
    };
    const messages: ExpoPushPayload[] = devices.map((d) => ({
      to: d.deviceToken,
      title: copy.title,
      body: copy.body,
      data: mergedData,
      channelId: 'default',
      priority: notification.kind === 'call_invite' ? 'high' : 'default',
      ...(prefs.soundEnabled ? { sound: 'default' } : {}),
    }));

    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });

      if (!res.ok) {
        this.logger.warn(`Expo Push returned HTTP ${res.status}`);
        return { sent: 0, skippedReason: 'provider_error' };
      }

      const body = (await res.json().catch(() => null)) as {
        data?: { status?: string; details?: { error?: string } }[];
      } | null;

      if (Array.isArray(body?.data)) {
        for (let i = 0; i < body.data.length; i += 1) {
          const ticket = body.data[i];
          if (ticket?.status === 'error') {
            const errCode = ticket.details?.error || 'unknown';
            if (errCode === 'DeviceNotRegistered') {
              await this.prisma.userDevice.updateMany({
                where: { id: devices[i].id },
                data: { isActive: false },
              });
            } else {
              this.logger.warn(`Expo Push ticket error for kind=${notification.kind}: ${errCode}`);
            }
          }
        }
      }

      return { sent: messages.length };
    } catch {
      this.logger.warn('Expo Push dispatch failed (network unavailable).');
      return { sent: 0, skippedReason: 'network_error' };
    }
  }

  private resolvePrivacySafeCopy(kind: PushNotificationKind): { title: string; body: string } {
    switch (kind) {
      case 'new_like':
        return { title: 'New like', body: 'Someone liked you on SayMyName.' };
      case 'new_match':
        return { title: 'New match', body: 'Open SayMyName to start a conversation.' };
      case 'new_message':
        return { title: 'New message', body: 'You received a private message on SayMyName.' };
      case 'call_invite':
        return { title: 'Incoming audio call', body: 'Tap to answer on SayMyName.' };
      case 'game_invite':
        return { title: 'Game invite', body: 'A match invited you to play on SayMyName.' };
      case 'virtual_date':
        return { title: 'Virtual date update', body: 'Open SayMyName to view the invite.' };
    }
  }
}
