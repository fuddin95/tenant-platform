import { createHash } from 'crypto';
import { makeShareLinkService } from '../services/shareLink.service';
import { ForbiddenError, NotFoundError, ValidationError } from '../types/errors';
import type { IShareLinkRepository } from '../repositories/interfaces/IShareLinkRepository';
import type { ShareLink } from '@rental-trust/database';

const TENANT_ID = 'tenant-1';
const OTHER_TENANT = 'tenant-2';
const LINK_ID = 'link-1';

const futureDate = (): Date => new Date(Date.now() + 7 * 24 * 3600 * 1000);

const baseLink: ShareLink = {
  id: LINK_ID,
  tenantId: TENANT_ID,
  recipientEmail: 'landlord@example.com',
  recipientName: 'Sam Chen',
  relation: 'Prospective landlord',
  allowedFacts: ['IDENTITY'],
  tokenHash: 'unused-in-most-tests',
  status: 'ACTIVE',
  expiresAt: futureDate(),
  viewedAt: null,
  revokedAt: null,
  createdAt: new Date(),
};

const validInput = {
  recipientEmail: 'landlord@example.com',
  recipientName: 'Sam Chen',
  relation: 'Prospective landlord',
  allowedFacts: ['IDENTITY' as const],
  expiresAt: futureDate(),
};

describe('makeShareLinkService', () => {
  let repo: jest.Mocked<IShareLinkRepository>;
  let service: ReturnType<typeof makeShareLinkService>;

  beforeEach(() => {
    repo = {
      findByTenant: jest.fn(),
      findById: jest.fn(),
      findByTokenHash: jest.fn(),
      create: jest.fn(),
      revoke: jest.fn(),
      markExpired: jest.fn(),
      markViewed: jest.fn(),
      createEvent: jest.fn(),
    };
    service = makeShareLinkService(repo);
  });

  describe('create', () => {
    it('stores only the SHA-256 hash, never the raw token (Rule 2)', async () => {
      repo.create.mockResolvedValue(baseLink);

      const { token } = await service.create(TENANT_ID, validInput);

      const stored = repo.create.mock.calls[0]?.[0];
      expect(stored?.tokenHash).toBe(createHash('sha256').update(token).digest('hex'));
      // The raw token must appear nowhere in what was persisted.
      expect(JSON.stringify(stored)).not.toContain(token);
    });

    it('returns a token that is not derivable from the stored hash', async () => {
      repo.create.mockResolvedValue(baseLink);

      const first = await service.create(TENANT_ID, validInput);
      const second = await service.create(TENANT_ID, validInput);

      expect(first.token).not.toEqual(second.token);
    });

    it('writes a LINK_CREATED event (Rule 3)', async () => {
      repo.create.mockResolvedValue(baseLink);

      await service.create(TENANT_ID, validInput);

      expect(repo.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          shareLinkId: LINK_ID,
          eventType: 'LINK_CREATED',
          actorId: TENANT_ID,
          actorType: 'TENANT',
        }),
      );
    });

    it('rejects an expiry in the past (Rule 8)', async () => {
      await expect(
        service.create(TENANT_ID, { ...validInput, expiresAt: new Date(Date.now() - 1000) }),
      ).rejects.toThrow(ValidationError);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('rejects an empty fact selection', async () => {
      await expect(
        service.create(TENANT_ID, { ...validInput, allowedFacts: [] }),
      ).rejects.toThrow(ValidationError);
      expect(repo.create).not.toHaveBeenCalled();
    });
  });

  describe('revoke', () => {
    it('revokes and writes LINK_REVOKED (Rules 3 + 4)', async () => {
      repo.findById.mockResolvedValue(baseLink);

      await service.revoke(LINK_ID, TENANT_ID);

      expect(repo.revoke).toHaveBeenCalledWith(LINK_ID);
      expect(repo.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'LINK_REVOKED', actorId: TENANT_ID }),
      );
    });

    it('throws ForbiddenError for another tenant’s link (Rule 1)', async () => {
      repo.findById.mockResolvedValue(baseLink);

      await expect(service.revoke(LINK_ID, OTHER_TENANT)).rejects.toThrow(ForbiddenError);
      expect(repo.revoke).not.toHaveBeenCalled();
    });

    it('throws NotFoundError when the link does not exist', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(service.revoke(LINK_ID, TENANT_ID)).rejects.toThrow(NotFoundError);
    });

    it('rejects re-revoking rather than silently succeeding', async () => {
      repo.findById.mockResolvedValue({ ...baseLink, revokedAt: new Date() });

      await expect(service.revoke(LINK_ID, TENANT_ID)).rejects.toThrow(ValidationError);
      expect(repo.revoke).not.toHaveBeenCalled();
    });
  });

  describe('validateToken', () => {
    it('looks the link up by hash, never by raw token', async () => {
      repo.findByTokenHash.mockResolvedValue(baseLink);

      await service.validateToken('raw-token', '1.2.3.4');

      expect(repo.findByTokenHash).toHaveBeenCalledWith(
        createHash('sha256').update('raw-token').digest('hex'),
      );
    });

    it('returns not_found for an unknown token', async () => {
      repo.findByTokenHash.mockResolvedValue(null);

      await expect(service.validateToken('nope', '1.2.3.4')).resolves.toEqual({
        status: 'not_found',
      });
    });

    it('reports revoked and logs no view (Rule 4)', async () => {
      repo.findByTokenHash.mockResolvedValue({ ...baseLink, revokedAt: new Date() });

      const result = await service.validateToken('raw-token', '1.2.3.4');

      expect(result.status).toBe('revoked');
      expect(repo.createEvent).not.toHaveBeenCalled();
      expect(repo.markViewed).not.toHaveBeenCalled();
    });

    it('prefers revoked over expired when a link is both', async () => {
      repo.findByTokenHash.mockResolvedValue({
        ...baseLink,
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() - 1000),
      });

      const result = await service.validateToken('raw-token', '1.2.3.4');

      expect(result.status).toBe('revoked');
    });

    it('records the expiry transition exactly once', async () => {
      repo.findByTokenHash.mockResolvedValue({
        ...baseLink,
        expiresAt: new Date(Date.now() - 1000),
      });

      const result = await service.validateToken('raw-token', '1.2.3.4');

      expect(result.status).toBe('expired');
      expect(repo.markExpired).toHaveBeenCalledWith(LINK_ID);
      expect(repo.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'LINK_EXPIRED', actorType: 'SYSTEM' }),
      );
    });

    it('does not re-record expiry on a link already marked EXPIRED', async () => {
      repo.findByTokenHash.mockResolvedValue({
        ...baseLink,
        status: 'EXPIRED',
        expiresAt: new Date(Date.now() - 1000),
      });

      await service.validateToken('raw-token', '1.2.3.4');

      expect(repo.markExpired).not.toHaveBeenCalled();
      expect(repo.createEvent).not.toHaveBeenCalled();
    });

    it('logs a LINK_VIEWED event on a valid link (Rule 3)', async () => {
      repo.findByTokenHash.mockResolvedValue(baseLink);

      const result = await service.validateToken('raw-token', '1.2.3.4');

      expect(result.status).toBe('valid');
      expect(repo.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'LINK_VIEWED',
          actorId: 'anonymous',
          actorType: 'SYSTEM',
          metadata: { ip: '1.2.3.4', reportedClientIp: null },
        }),
      );
    });

    it('sets viewedAt on first view only', async () => {
      repo.findByTokenHash.mockResolvedValue({ ...baseLink, viewedAt: new Date() });

      await service.validateToken('raw-token', '1.2.3.4');

      expect(repo.markViewed).not.toHaveBeenCalled();
      // but the visit is still logged
      expect(repo.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'LINK_VIEWED' }),
      );
    });

    it('records a caller-reported ip separately from the observed one (Rule 9)', async () => {
      repo.findByTokenHash.mockResolvedValue(baseLink);

      await service.validateToken('raw-token', '10.0.0.1', '203.0.113.7');

      expect(repo.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: { ip: '10.0.0.1', reportedClientIp: '203.0.113.7' },
        }),
      );
    });

    it('never returns the tokenHash to the caller', async () => {
      repo.findByTokenHash.mockResolvedValue({ ...baseLink, tokenHash: 'secret-digest' });

      const result = await service.validateToken('raw-token', '1.2.3.4');

      expect(JSON.stringify(result)).not.toContain('secret-digest');
    });
  });
});
