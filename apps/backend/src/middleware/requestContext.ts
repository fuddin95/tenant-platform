import { randomBytes } from 'crypto';
import type { RequestHandler } from 'express';

export const requestContext: RequestHandler = (req, res, next) => {
  const reqId = randomBytes(8).toString('hex');
  req.id = reqId;
  res.setHeader('x-request-id', reqId);
  next();
};
