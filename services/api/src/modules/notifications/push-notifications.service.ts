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
const EXPO_RECEIPTS_URL = 'https://exp.host/--/api/v2/push/getReceipts';
const EXPO_TOKEN_PREFIX = /^(ExpoPushToken|ExponentPushToken)\[/;
const PUSH_TIMEOUT_MS = 5000;
const PUSH_MAX_RETRIES = 1;
const RECEIPT_POLL_DELAY_MS = 15 * 60_000; // 15 minutes per Expo Push guidance
const RECEIPT_RETENTION_WINDOW_MS = 24 * 60 * 60_000; // Expo retains receipts for 24h
const RECEIPT_MAX_RETRIES = 6;

export function isValidIanaTimezone(tz: string | null | undefined): boolean {
  if (!tz || typeof tz !== 'string') return false;
  const trimmed = tz.trim();
  if (!trimmed || trimmed.length > 64) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

export function resolveChannelId(kind: PushNotificationKind): string {
  switch (kind) {
    case 'new_message':
      return 'messages';
    case 'call_invite':
      return 'calls';
    case 'new_like':
    case 'new_match':
      return 'matches_likes';
    case 'game_invite':
    case 'virtual_date':
      return 'default';
  }
}

/**
 * Returns true if `now` falls inside the configured HH:MM quiet-hours window
 * evaluated in the user's validated IANA timezone (defaults to 'UTC').
 * Supports overnight windows such as 22:30 -> 07:30 and DST transitions.
 */
export function isWithinQuietHours(
  start: string | null | undefined,
  end: string | null | undefined,
  now: Date = new Date(),
  timezone: string = 'UTC',
): boolean {
  if (!start || !end) return false;
  const parseMinutes = (hhmm: string): number | null => {
    const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  };
  const startMin = parseMinutes(start);
  const endMin = parseMinutes(end);
  if (startMin === null || endMin === null || startMin === endMin) return false;

  const safeTz = isValidIanaTimezone(timezone) ? timezone.trim() : 'UTC';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const currentMin = (hour === 24 ? 0 : hour) * 60 + minute;

  if (startMin < endMin) {
    return currentMin >= startMin && currentMin < endMin;
  }
  return currentMin >= startMin || currentMin < endMin;
}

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
      timezone: isValidIanaTimezone(prefs?.timezone) ? prefs!.timezone : 'UTC',
    };
  }

  async updatePreferences(
    accountId: string,
    payload: {
      pushEnabled?: boolean;
      soundEnabled?: boolean;
      quietHoursStart?: string | null;
      quietHoursEnd?: string | null;
      timezone?: string;
    },
  ) {
    if (payload.timezone !== undefined && !isValidIanaTimezone(payload.timezone)) {
      throw new BadRequestException('Invalid IANA timezone identifier.');
    }
    return this.prisma.notificationPreference.upsert({
      where: { accountId },
      create: {
        accountId,
        pushEnabled: payload.pushEnabled ?? true,
        soundEnabled: payload.soundEnabled ?? true,
        quietHoursStart: payload.quietHoursStart ?? null,
        quietHoursEnd: payload.quietHoursEnd ?? null,
        timezone: payload.timezone?.trim() || 'UTC',
      },
      update: {
        ...(payload.pushEnabled !== undefined ? { pushEnabled: payload.pushEnabled } : {}),
        ...(payload.soundEnabled !== undefined ? { soundEnabled: payload.soundEnabled } : {}),
        ...(payload.quietHoursStart !== undefined
          ? { quietHoursStart: payload.quietHoursStart }
          : {}),
        ...(payload.quietHoursEnd !== undefined ? { quietHoursEnd: payload.quietHoursEnd } : {}),
        ...(payload.timezone !== undefined ? { timezone: payload.timezone.trim() } : {}),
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

    const inQuietHours = isWithinQuietHours(
      prefs.quietHoursStart,
      prefs.quietHoursEnd,
      new Date(),
      prefs.timezone,
    );
    const copy = this.resolvePrivacySafeCopy(notification.kind);
    const mergedData: Record<string, string> = {
      type: notification.kind,
      ...(notification.deepLink ? { deepLink: notification.deepLink } : {}),
      ...(notification.data ?? {}),
    };
    const channelId = resolveChannelId(notification.kind);
    const messages: ExpoPushPayload[] = devices.map((d) => ({
      to: d.deviceToken,
      title: copy.title,
      body: copy.body,
      data: mergedData,
      channelId,
      priority:
        notification.kind === 'call_invite'
          ? 'high'
          : inQuietHours
            ? 'normal'
            : 'default',
      ...(prefs.soundEnabled && !inQuietHours ? { sound: 'default' } : {}),
    }));

    let lastStatus = 0;
    for (let attempt = 0; attempt <= PUSH_MAX_RETRIES; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), PUSH_TIMEOUT_MS);
      try {
        const res = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(messages),
          signal: controller.signal,
        });
        lastStatus = res.status;

        if (!res.ok) {
          const retryable = res.status === 429 || res.status >= 500;
          if (retryable && attempt < PUSH_MAX_RETRIES) {
            await new Promise((resolve) => setTimeout(resolve, 350 + Math.round(Math.random() * 250)));
            continue;
          }
          this.logger.warn(
            `push.dispatch.failed kind=${notification.kind} status=${res.status} devices=${devices.length}`,
          );
          return { sent: 0, skippedReason: 'provider_error' };
        }

        const body = (await res.json().catch(() => null)) as {
          data?: { id?: string; status?: string; details?: { error?: string } }[];
        } | null;

        let deactivatedCount = 0;
        let ticketErrors = 0;
        const acceptedTickets: { ticketId: string; deviceId: string }[] = [];
        if (Array.isArray(body?.data)) {
          for (let i = 0; i < body.data.length; i += 1) {
            const ticket = body.data[i];
            if (ticket?.status === 'ok' && ticket.id && devices[i]) {
              acceptedTickets.push({ ticketId: ticket.id, deviceId: devices[i].id });
            } else if (ticket?.status === 'error') {
              ticketErrors += 1;
              const errCode = ticket.details?.error || 'unknown';
              if (errCode === 'DeviceNotRegistered') {
                await this.prisma.userDevice.updateMany({
                  where: { id: devices[i].id },
                  data: { isActive: false },
                });
                deactivatedCount += 1;
              } else {
                this.logger.warn(
                  `push.ticket.error kind=${notification.kind} code=${errCode}`,
                );
              }
            }
          }
        }

        const prismaAny = this.prisma as any;
        if (
          acceptedTickets.length > 0 &&
          typeof prismaAny.pushReceiptTicket?.createMany === 'function'
        ) {
          const nextPollAt = new Date(Date.now() + RECEIPT_POLL_DELAY_MS);
          await prismaAny.pushReceiptTicket
            .createMany({
              data: acceptedTickets.map((t) => ({
                ticketId: t.ticketId,
                deviceId: t.deviceId,
                accountId,
                kind: notification.kind,
                status: 'pending',
                retryCount: 0,
                nextPollAt,
              })),
              skipDuplicates: true,
            })
            .catch(() => undefined);
        }

        this.logger.log(
          `push.dispatch.ok kind=${notification.kind} accepted=${acceptedTickets.length} submitted=${messages.length} ticketErrors=${ticketErrors} deactivated=${deactivatedCount} quiet=${inQuietHours}`,
        );
        return { sent: messages.length };
      } catch {
        if (attempt < PUSH_MAX_RETRIES) {
          await new Promise((resolve) => setTimeout(resolve, 350 + Math.round(Math.random() * 250)));
          continue;
        }
        this.logger.warn(
          `push.dispatch.network_error kind=${notification.kind} lastStatus=${lastStatus} devices=${devices.length}`,
        );
        return { sent: 0, skippedReason: 'network_error' };
      } finally {
        clearTimeout(timeout);
      }
    }

    return { sent: 0, skippedReason: 'provider_error' };
  }

  /**
   * Reconciles accepted Expo Push ticket IDs against the Expo Push receipts API.
   * IMPORTANT: Expo receipt `status: 'ok'` means Expo handed the notification off to
   * the upstream push service (FCM/APNs) — NOT confirmed device delivery.
   * Deactivates delayed DeviceNotRegistered tokens. Never logs full tokens or message content.
   */
  async pollPendingReceipts(
    limit = 100,
    now: Date = new Date(),
  ): Promise<{ polled: number; handedOff: number; deactivated: number; errors: number }> {
    const stats = { polled: 0, handedOff: 0, deactivated: 0, errors: 0 };
    const prismaAny = this.prisma as any;
    if (typeof prismaAny.pushReceiptTicket?.findMany !== 'function') {
      return stats;
    }

    const pending = await prismaAny.pushReceiptTicket.findMany({
      where: { status: 'pending', nextPollAt: { lte: now } },
      orderBy: { nextPollAt: 'asc' },
      take: Math.max(1, Math.min(1000, limit)),
    });
    if (!Array.isArray(pending) || pending.length === 0) {
      return stats;
    }

    stats.polled = pending.length;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PUSH_TIMEOUT_MS);
    try {
      const res = await fetch(EXPO_RECEIPTS_URL, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: pending.map((t: any) => t.ticketId) }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const nextDelay = Math.min(10 * 60_000, RECEIPT_POLL_DELAY_MS * 2);
        await prismaAny.pushReceiptTicket.updateMany({
          where: { id: { in: pending.map((t: any) => t.id) } },
          data: {
            nextPollAt: new Date(now.getTime() + nextDelay),
            lastErrorCode: `http_${res.status}`,
          },
        });
        this.logger.warn(`push.receipts.failed status=${res.status} count=${pending.length}`);
        return stats;
      }

      const json = (await res.json().catch(() => null)) as {
        data?: Record<string, { status?: string; details?: { error?: string } }>;
      } | null;
      const receipts = json?.data ?? {};

      for (const row of pending) {
        const receipt = receipts[row.ticketId];
        if (!receipt) {
          const nextRetry = Number(row.retryCount ?? 0) + 1;
          const createdMs = row.createdAt ? new Date(row.createdAt).getTime() : now.getTime();
          const ageMs = Math.max(0, now.getTime() - createdMs);
          if (nextRetry >= RECEIPT_MAX_RETRIES || ageMs >= RECEIPT_RETENTION_WINDOW_MS) {
            await prismaAny.pushReceiptTicket.update({
              where: { id: row.id },
              data: {
                status: 'error',
                retryCount: nextRetry,
                lastErrorCode: 'receipt_expired_or_timeout',
                resolvedAt: now,
              },
            });
            stats.errors += 1;
          } else {
            const backoffMs = Math.min(
              8 * 60 * 60_000,
              RECEIPT_POLL_DELAY_MS * Math.pow(2, nextRetry),
            );
            await prismaAny.pushReceiptTicket.update({
              where: { id: row.id },
              data: {
                retryCount: nextRetry,
                nextPollAt: new Date(now.getTime() + backoffMs),
              },
            });
          }
          continue;
        }

        if (receipt.status === 'ok') {
          await prismaAny.pushReceiptTicket.update({
            where: { id: row.id },
            data: { status: 'handed_off', resolvedAt: now, lastErrorCode: null },
          });
          stats.handedOff += 1;
        } else {
          const errCode = receipt.details?.error || 'unknown';
          await prismaAny.pushReceiptTicket.update({
            where: { id: row.id },
            data: { status: 'error', lastErrorCode: errCode, resolvedAt: now },
          });
          stats.errors += 1;
          if (errCode === 'DeviceNotRegistered') {
            await this.prisma.userDevice.updateMany({
              where: { id: row.deviceId },
              data: { isActive: false },
            });
            stats.deactivated += 1;
          }
        }
      }

      this.logger.log(
        `push.receipts.reconciled polled=${stats.polled} handedOff=${stats.handedOff} errors=${stats.errors} deactivated=${stats.deactivated}`,
      );
      return stats;
    } catch {
      this.logger.warn(`push.receipts.network_error count=${pending.length}`);
      return stats;
    } finally {
      clearTimeout(timeout);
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
