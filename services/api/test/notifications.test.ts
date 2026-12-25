import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  PushNotificationsService,
  isValidIanaTimezone,
  isWithinQuietHours,
  resolveChannelId,
} from '../src/modules/notifications/push-notifications.service';

describe('PushNotificationsService (existing platform.user_devices)', () => {
  it('rejects invalid non-Expo push tokens cleanly', async () => {
    const svc = new PushNotificationsService({} as any);
    await assert.rejects(
      () =>
        svc.registerDevice('user-1', {
          deviceToken: 'invalid-raw-token',
          deviceOs: 'android',
        }),
      { name: 'BadRequestException' },
    );
  });

  it('registers valid Expo token and deactivates same token on other accounts', async () => {
    const devices: any[] = [
      { id: 'd-old', accountId: 'user-old', deviceToken: 'ExponentPushToken[abc]', isActive: true },
    ];
    const mockPrisma: any = {
      userDevice: {
        findFirst: async ({ where }: any) =>
          devices.find(
            (d) => d.accountId === where.accountId && d.deviceToken === where.deviceToken,
          ) || null,
        updateMany: async ({ where, data }: any) => {
          let count = 0;
          for (const d of devices) {
            const diffAccount = where.NOT?.accountId ? d.accountId !== where.NOT.accountId : true;
            const matchAccount = where.accountId ? d.accountId === where.accountId : true;
            if (d.deviceToken === where.deviceToken && diffAccount && matchAccount) {
              Object.assign(d, data);
              count += 1;
            }
          }
          return { count };
        },
        create: async ({ data }: any) => {
          const row = { id: 'd-new', ...data, updatedAt: new Date() };
          devices.push(row);
          return row;
        },
        update: async ({ where, data }: any) => {
          const row = devices.find((d) => d.id === where.id);
          Object.assign(row, data);
          return row;
        },
      },
    };

    const svc = new PushNotificationsService(mockPrisma);
    const created = await svc.registerDevice('user-new', {
      deviceToken: 'ExponentPushToken[abc]',
      deviceOs: 'ios',
      appVersion: '1.0.0',
    });

    assert.equal(created.isActive, true);
    assert.equal(devices[0].isActive, false);

    // BOLA: another user cannot deactivate user-new's token
    const denied = await svc.deactivateDevice('user-other', 'ExponentPushToken[abc]');
    assert.equal(denied.deactivated, 0);

    const own = await svc.deactivateDevice('user-new', 'ExponentPushToken[abc]');
    assert.equal(own.deactivated, 1);
  });

  it('skips push dispatch cleanly when pushEnabled is false', async () => {
    const mockPrisma: any = {
      notificationPreference: {
        findUnique: async () => ({ pushEnabled: false, soundEnabled: true }),
      },
      userDevice: {
        findMany: async () => [{ id: 'd1', deviceToken: 'ExponentPushToken[xyz]' }],
      },
    };
    const svc = new PushNotificationsService(mockPrisma);
    const result = await svc.sendToAccount('user-1', { kind: 'new_message' });
    assert.equal(result.sent, 0);
    assert.equal(result.skippedReason, 'push_disabled');
  });

  it('validates IANA timezones and evaluates overnight quiet hours across regions', () => {
    assert.equal(isValidIanaTimezone('Asia/Kolkata'), true);
    assert.equal(isValidIanaTimezone('Europe/London'), true);
    assert.equal(isValidIanaTimezone('America/New_York'), true);
    assert.equal(isValidIanaTimezone('Mars/Olympus_Mons'), false);

    // 18:00 UTC = 23:30 IST (inside 22:30 -> 07:30 Asia/Kolkata)
    const utc18 = new Date('2026-12-26T18:00:00Z');
    assert.equal(isWithinQuietHours('22:30', '07:30', utc18, 'Asia/Kolkata'), true);
    // Same instant in London is 18:00 GMT (outside 22:30 -> 07:30)
    assert.equal(isWithinQuietHours('22:30', '07:30', utc18, 'Europe/London'), false);
    // Same instant in New York is 13:00 EST (outside 22:30 -> 07:30)
    assert.equal(isWithinQuietHours('22:30', '07:30', utc18, 'America/New_York'), false);
    // Daytime window boundary check (exclusive end)
    const utc0200 = new Date('2026-12-26T02:00:00Z'); // 07:30 IST
    assert.equal(isWithinQuietHours('22:30', '07:30', utc0200, 'Asia/Kolkata'), false);

    assert.equal(resolveChannelId('new_message'), 'messages');
    assert.equal(resolveChannelId('call_invite'), 'calls');
    assert.equal(resolveChannelId('new_like'), 'matches_likes');
  });

  it('reconciles Expo Push receipts and deactivates delayed DeviceNotRegistered tokens', async () => {
    const tickets: any[] = [
      {
        id: 'row-1',
        ticketId: 't-ok',
        deviceId: 'dev-1',
        accountId: 'u-1',
        kind: 'new_message',
        status: 'pending',
        retryCount: 0,
        nextPollAt: new Date(Date.now() - 1000),
      },
      {
        id: 'row-2',
        ticketId: 't-dead',
        deviceId: 'dev-2',
        accountId: 'u-2',
        kind: 'new_message',
        status: 'pending',
        retryCount: 0,
        nextPollAt: new Date(Date.now() - 1000),
      },
    ];
    const deactivatedDeviceIds: string[] = [];
    const mockPrisma: any = {
      pushReceiptTicket: {
        findMany: async () => tickets.filter((t) => t.status === 'pending'),
        update: async ({ where, data }: any) => {
          const hit = tickets.find((t) => t.id === where.id);
          if (hit) Object.assign(hit, data);
          return hit;
        },
        updateMany: async () => ({ count: 0 }),
      },
      userDevice: {
        updateMany: async ({ where, data }: any) => {
          if (data.isActive === false) deactivatedDeviceIds.push(where.id);
          return { count: 1 };
        },
      },
    };

    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            't-ok': { status: 'ok' },
            't-dead': { status: 'error', details: { error: 'DeviceNotRegistered' } },
          },
        }),
      }) as any) as typeof fetch;

    try {
      const svc = new PushNotificationsService(mockPrisma);
      const stats = await svc.pollPendingReceipts(50, new Date());
      assert.equal(stats.polled, 2);
      assert.equal(stats.handedOff, 1);
      assert.equal(stats.errors, 1);
      assert.equal(stats.deactivated, 1);
      assert.deepEqual(deactivatedDeviceIds, ['dev-2']);
      assert.equal(tickets[0].status, 'handed_off');
      assert.equal(tickets[1].status, 'error');
      assert.equal(tickets[1].lastErrorCode, 'DeviceNotRegistered');
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
