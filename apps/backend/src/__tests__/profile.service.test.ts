import { makeProfileService } from '../services/profile.service';
import { ForbiddenError, NotFoundError } from '../types/errors';
import type { IProfileRepository, ProfileWithDocs } from '../repositories/interfaces/IProfileRepository';
import type { IReferenceRepository } from '../repositories/interfaces/IReferenceRepository';
import type { Profile, Document, TenantReference } from '@rental-trust/database';

// NOTE ON SCOPE (see final report for full discrepancy write-up):
// TICKET-017's original "Done when" describes a much larger profile.service
// surface — getByTenantId (storageKey-stripped), getUploadUrl, confirmUpload,
// deleteDocument, addReference/deleteReference with ownership checks, and a
// pure computeCompletion formula. The document-upload/completion half of that
// spec was actually implemented in services/document.service.ts (TICKET-020,
// already tested in document.service.test.ts — see getUploadUrl there).
// The profile.service.ts file that ships today only exposes getOrCreate,
// addReference, and removeReference. This suite tests that real surface.

describe('makeProfileService', () => {
  let mockProfileRepo: jest.Mocked<IProfileRepository>;
  let mockReferenceRepo: jest.Mocked<IReferenceRepository>;
  let service: ReturnType<typeof makeProfileService>;

  const TENANT_ID = 'tenant-1';
  const PROFILE_ID = 'profile-1';

  const baseProfile: Profile = {
    id: PROFILE_ID,
    tenantId: TENANT_ID,
    completionPercent: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const baseDocument: Document = {
    id: 'doc-1',
    profileId: PROFILE_ID,
    type: 'GOVERNMENT_ID',
    storageKey: 'tenants/tenant-1/abc/passport.pdf',
    fileName: 'passport.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 512000,
    replacedAt: null,
    uploadedAt: new Date(),
  };

  const baseReference: TenantReference = {
    id: 'ref-1',
    profileId: PROFILE_ID,
    name: 'Jane Landlord',
    relationship: 'Previous landlord',
    phone: null,
    email: 'jane@example.com',
    createdAt: new Date(),
  };

  const profileWithDocs: ProfileWithDocs = {
    ...baseProfile,
    documents: [baseDocument],
    references: [baseReference],
  };

  beforeEach(() => {
    mockProfileRepo = {
      findByTenantId: jest.fn(),
      create: jest.fn(),
      updateCompletion: jest.fn(),
    };
    mockReferenceRepo = {
      countReferences: jest.fn(),
      addReference: jest.fn(),
      findReferenceById: jest.fn(),
      deleteReference: jest.fn(),
    };

    service = makeProfileService(mockProfileRepo, mockReferenceRepo);
  });

  describe('getOrCreate', () => {
    it('returns the existing profile without creating a new one', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(profileWithDocs);

      const result = await service.getOrCreate(TENANT_ID);

      expect(mockProfileRepo.findByTenantId).toHaveBeenCalledWith(TENANT_ID);
      expect(mockProfileRepo.create).not.toHaveBeenCalled();
      expect(result).toEqual(profileWithDocs);
    });

    it('creates a profile and re-fetches it when none exists yet', async () => {
      mockProfileRepo.findByTenantId
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(profileWithDocs);
      mockProfileRepo.create.mockResolvedValue(baseProfile);

      const result = await service.getOrCreate(TENANT_ID);

      expect(mockProfileRepo.create).toHaveBeenCalledWith(TENANT_ID);
      expect(mockProfileRepo.findByTenantId).toHaveBeenCalledTimes(2);
      expect(result).toEqual(profileWithDocs);
    });

    it('throws NotFoundError if the profile is still missing immediately after creation', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(null);
      mockProfileRepo.create.mockResolvedValue(baseProfile);

      await expect(service.getOrCreate(TENANT_ID)).rejects.toThrow(NotFoundError);
    });

    // Constitution Rule 2: "Raw S3 keys never reach the client." The schema
    // comment on Document.storageKey says the same. getOrCreate is the only
    // read path in this service and it returns repo.findByTenantId's result
    // unmodified — there is no field-stripping step. This test documents that
    // current, observable behavior; see the report for why this is flagged
    // as a discrepancy against Constitution Rule 2 rather than silently
    // treated as correct.
    // The service intentionally keeps storageKey — callers such as document.service
    // need it to build pre-signed URLs. Stripping happens at the HTTP boundary in
    // profile.handlers.ts, matching this repo's convention (see the landlordId/id
    // strip in 9384edf: "strip at HTTP layer, not repository layer"). The
    // Constitution Rule 2 guarantee is asserted in profile.handlers.test.ts
    // ("never returns the raw storageKey on documents").
    it('keeps storageKey internally — stripping is the HTTP layer’s responsibility', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(profileWithDocs);

      const result = await service.getOrCreate(TENANT_ID);

      expect(result.documents[0]).toHaveProperty('storageKey', baseDocument.storageKey);
    });
  });

  describe('addReference', () => {
    const newReferenceData = { name: 'John Doe', relationship: 'Employer', email: 'john@example.com' };

    it('throws NotFoundError when the tenant has no profile', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(null);

      await expect(service.addReference(TENANT_ID, newReferenceData)).rejects.toThrow(NotFoundError);
      expect(mockReferenceRepo.addReference).not.toHaveBeenCalled();
    });

    it('adds a reference scoped to the tenant profile when under the limit', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(profileWithDocs);
      mockReferenceRepo.countReferences.mockResolvedValue(1);
      mockReferenceRepo.addReference.mockResolvedValue(baseReference);

      const result = await service.addReference(TENANT_ID, newReferenceData);

      expect(mockReferenceRepo.countReferences).toHaveBeenCalledWith(PROFILE_ID);
      expect(mockReferenceRepo.addReference).toHaveBeenCalledWith({ profileId: PROFILE_ID, ...newReferenceData });
      expect(result).toEqual(baseReference);
    });

    it('throws ForbiddenError once the reference limit (3) is reached', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(profileWithDocs);
      mockReferenceRepo.countReferences.mockResolvedValue(3);

      await expect(service.addReference(TENANT_ID, newReferenceData)).rejects.toThrow(ForbiddenError);
      expect(mockReferenceRepo.addReference).not.toHaveBeenCalled();
    });
  });

  describe('removeReference', () => {
    it('throws NotFoundError when the tenant has no profile', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(null);

      await expect(service.removeReference(TENANT_ID, 'ref-1')).rejects.toThrow(NotFoundError);
      expect(mockReferenceRepo.deleteReference).not.toHaveBeenCalled();
    });

    it('throws ForbiddenError when the reference does not exist', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(profileWithDocs);
      mockReferenceRepo.findReferenceById.mockResolvedValue(null);

      await expect(service.removeReference(TENANT_ID, 'ref-missing')).rejects.toThrow(ForbiddenError);
      expect(mockReferenceRepo.deleteReference).not.toHaveBeenCalled();
    });

    it('throws ForbiddenError when the reference belongs to a different tenant profile (Constitution Rule 1)', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(profileWithDocs);
      mockReferenceRepo.findReferenceById.mockResolvedValue({ ...baseReference, profileId: 'someone-elses-profile' });

      await expect(service.removeReference(TENANT_ID, 'ref-1')).rejects.toThrow(ForbiddenError);
      expect(mockReferenceRepo.deleteReference).not.toHaveBeenCalled();
    });

    it('deletes the reference when it belongs to the requesting tenant', async () => {
      mockProfileRepo.findByTenantId.mockResolvedValue(profileWithDocs);
      mockReferenceRepo.findReferenceById.mockResolvedValue(baseReference);

      await service.removeReference(TENANT_ID, 'ref-1');

      expect(mockReferenceRepo.deleteReference).toHaveBeenCalledWith('ref-1');
    });
  });
});
