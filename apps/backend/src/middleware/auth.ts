import type { NextFunction, Request, Response } from 'express';
import { sendError } from '../utils/apiResponse';

export function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const expected = process.env.API_KEY;
  if (!expected) {
    return next();
  }

  const headerKey = req.headers['x-api-key'];
  const authHeader = req.headers.authorization;
  const bearer =
    typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : null;

  const provided = (typeof headerKey === 'string' ? headerKey : null) ?? bearer;
  if (!provided || provided !== expected) {
    return sendError(res, 401, 'Unauthorized');
  }

  return next();
}
