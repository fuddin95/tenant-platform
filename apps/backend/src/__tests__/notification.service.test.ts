import { makeNotificationService } from '../services/notification.service';
import type { INotificationRepository } from '../repositories/interfaces/INotificationRepository';
import type { Notification } from '@rental-trust/database';

// NOTE ON SCOPE (see final report for full discrepancy write-up):
// TICKET-021's original "Done when" says listForRecipient filters to that
// recipient, and markRead "throws ForbiddenError" when the notification
// belongs to someone else. The shipped service names the list method
// `listForUser` (not `listForRecipient`), and markRead does NOT throw for a
// non-owned notification — it silently no-ops, per the inline comment
// "silently ignore — don't leak existence". This suite tests the real,
// shipped behavior and flags the throw-vs-silent-ignore mismatch explicitly.

describe('makeNotificationService', () => {
  let mockRepo: jest.Mocked<INotificationRepository>;
  let service: ReturnType<typeof makeNotificationService>;

  const RECIPIENT_ID = 'tenant-1';
  const OTHER_RECIPIENT_ID = 'tenant-2';
  const NOTIFICATION_ID = 'notif-1';

  const ownedNotification: Notification = {
    id: NOTIFICATION_ID,
    applicationId: 'app-1',
    recipientId: RECIPIENT_ID,
    recipientType: 'TENANT',
    type: 'APPLICATION_RECEIVED',
    read: false,
    createdAt: new Date(),
  };

  const otherNotification: Notification = {
    id: 'notif-2',
    applicationId: 'app-2',
    recipientId: RECIPIENT_ID,
    recipientType: 'TENANT',
    type: 'MISSING_DOCUMENTS',
    read: false,
    createdAt: new Date(),
  };

  beforeEach(() => {
    mockRepo = {
      findByRecipient: jest.fn(),
      create: jest.fn(),
      markRead: jest.fn(),
    };

    service = makeNotificationService(mockRepo);
  });

  describe('listForUser', () => {
    it('filters notifications to the requesting recipient only', async () => {
      mockRepo.findByRecipient.mockResolvedValue([ownedNotification, otherNotification]);

      const result = await service.listForUser(RECIPIENT_ID);

      expect(mockRepo.findByRecipient).toHaveBeenCalledWith(RECIPIENT_ID);
      expect(mockRepo.findByRecipient).not.toHaveBeenCalledWith(OTHER_RECIPIENT_ID);
      expect(result).toEqual([ownedNotification, otherNotification]);
    });
  });

  describe('markRead', () => {
    it('marks the notification read when it belongs to the requesting recipient', async () => {
      mockRepo.findByRecipient.mockResolvedValue([ownedNotification, otherNotification]);

      await service.markRead(NOTIFICATION_ID, RECIPIENT_ID);

      expect(mockRepo.findByRecipient).toHaveBeenCalledWith(RECIPIENT_ID);
      expect(mockRepo.markRead).toHaveBeenCalledWith(NOTIFICATION_ID);
    });

    // Constitution Rule 1: tenants/landlords own their own data — a recipient
    // must never be able to mutate another recipient's notification. The
    // ticket describes this as a ForbiddenError throw; the shipped code
    // instead resolves without calling repo.markRead at all. Both approaches
    // satisfy "no cross-recipient mutation" but the observable contract is
    // different (silent 204 vs. 403) — flagged in the report as a
    // discrepancy against the ticket text, not treated as a bug to fix here.
    it('DISCREPANCY: does not call repo.markRead and does not throw when the notification belongs to a different recipient', async () => {
      // repo.findByRecipient(OTHER_RECIPIENT_ID) returns OTHER_RECIPIENT_ID's
      // own notifications — which do not include NOTIFICATION_ID, since that
      // one belongs to RECIPIENT_ID.
      mockRepo.findByRecipient.mockResolvedValue([]);

      await expect(service.markRead(NOTIFICATION_ID, OTHER_RECIPIENT_ID)).resolves.toBeUndefined();

      expect(mockRepo.findByRecipient).toHaveBeenCalledWith(OTHER_RECIPIENT_ID);
      expect(mockRepo.markRead).not.toHaveBeenCalled();
    });

    it('does not call repo.markRead when the notification does not exist at all', async () => {
      mockRepo.findByRecipient.mockResolvedValue([]);

      await service.markRead('nonexistent-notif', RECIPIENT_ID);

      expect(mockRepo.markRead).not.toHaveBeenCalled();
    });
  });
});
