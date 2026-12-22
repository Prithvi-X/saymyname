import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { PushNotificationsService } from '../src/modules/notifications/push-notifications.service';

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
});
