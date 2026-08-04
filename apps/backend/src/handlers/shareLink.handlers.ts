import { z } from 'zod';
import { FactCategory } from '@rental-trust/database';
import type { RequestHandler } from 'express';
import type { ShareLinkService } from '../services/shareLink.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ValidationError } from '../types/errors';

const CreateShareLinkSchema = z.object({
  recipientEmail: z.string().email(),
  recipientName: z.string().min(1).max(200),
  relation: z.string().min(1).max(100),
  allowedFacts: z.array(z.nativeEnum(FactCategory)).min(1),
  // ISO date string; the service enforces that it is in the future (Rule 8).
  expiresAt: z.string().min(1),
});

const ValidateTokenSchema = z.object({
  token: z.string().min(1),
  // Optional and unverified — see the Rule 9 note in shareLink.service.ts.
  clientIp: z.string().max(64).optional(),
});

export type ShareLinkHandlers = {
  list: RequestHandler;
  create: RequestHandler;
  revoke: RequestHandler;
  validate: RequestHandler;
};

export const makeShareLinkHandlers = (service: ShareLinkService): ShareLinkHandlers => ({
  list: asyncHandler(async (req, res) => {
    const links = await service.listByTenant(req.user.sub);
    res.json(links);
  }),

  create: asyncHandler(async (req, res) => {
    const input = CreateShareLinkSchema.parse(req.body);
    const expiresAt = new Date(input.expiresAt);
    if (Number.isNaN(expiresAt.getTime())) {
      // Surfaced as a validation error rather than letting an Invalid Date
      // reach the service and fail an opaque comparison.
      throw new ValidationError('Invalid expiry date');
    }

    const result = await service.create(req.user.sub, { ...input, expiresAt });
    // The raw token is returned exactly once, here. It is never stored and
    // cannot be recovered later — only its SHA-256 digest is persisted.
    res.status(201).json(result);
  }),

  revoke: asyncHandler(async (req, res) => {
    await service.revoke(req.params.id, req.user.sub);
    res.status(204).send();
  }),

  validate: asyncHandler(async (req, res) => {
    const { token, clientIp } = ValidateTokenSchema.parse(req.body);
    // POST with the token in the BODY, not the path. requestContext logs
    // `${method} ${path}`, so a token in the URL would be written to backend
    // logs — and a share token is a bearer credential.
    const result = await service.validateToken(token, req.ip ?? 'unknown', clientIp);
    res.json(result);
  }),
});
