import { z } from 'zod';
import type { RequestHandler } from 'express';
import type { ProfileService } from '../services/profile.service';
import { asyncHandler } from '../utils/asyncHandler';

const AddReferenceSchema = z.object({
  name: z.string().min(1),
  relationship: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().email().optional(),
});

export type ProfileHandlers = {
  get: RequestHandler;
  addReference: RequestHandler;
  removeReference: RequestHandler;
};

export const makeProfileHandlers = (service: ProfileService): ProfileHandlers => ({
  get: asyncHandler(async (req, res) => {
    const profile = await service.getOrCreate(req.user.sub);
    // Constitution Rule 2: the profile includes full Document rows, which carry the
    // raw S3 storageKey. Strip it at the HTTP boundary — schema.prisma marks this
    // field "NEVER returned to client directly". Documents are viewed through
    // pre-signed URLs from GET /documents/:id/url, never by key.
    const { documents, ...rest } = profile;
    res.json({
      ...rest,
      documents: documents.map(({ storageKey: _storageKey, ...doc }) => doc),
    });
  }),

  addReference: asyncHandler(async (req, res) => {
    const data = AddReferenceSchema.parse(req.body);
    const reference = await service.addReference(req.user.sub, data);
    res.status(201).json(reference);
  }),

  removeReference: asyncHandler(async (req, res) => {
    await service.removeReference(req.user.sub, req.params.id);
    res.status(204).send();
  }),
});
