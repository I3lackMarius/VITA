import type { Response } from 'express';

export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

export type ApiError = {
  ok: false;
  error: {
    message: string;
    code?: string;
    details?: unknown;
  };
};

export function sendSuccess<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ ok: true, data } satisfies ApiSuccess<T>);
}

export function sendError(
  res: Response,
  status: number,
  message: string,
  code?: string,
  details?: unknown
) {
  const error: ApiError['error'] = { message };
  if (code) {
    error.code = code;
  }
  if (details) {
    error.details = details;
  }
  return res.status(status).json({ ok: false, error });
}
