import { Response, NextFunction } from 'express';

export interface ServiceResult<T = unknown> {
  status: number;
  message: string;
  data: T | null;
}

export const ok = <T>(data: T, message = 'Success', status = 200): ServiceResult<T> => ({
  status,
  message,
  data,
});

export const fail = (message: string, status = 400): ServiceResult<null> => ({
  status,
  message,
  data: null,
});

export const sendServiceResult = (
  res: Response,
  next: NextFunction,
  result: ServiceResult<unknown>
): void => {
  res.locals.status = result.status;
  res.locals.message = result.message;
  res.locals.data = result.data;
  next();
};
