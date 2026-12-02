import { Request, Response, NextFunction } from 'express';

const ResponseProcessor = {
  process_response: (_req: Request, res: Response, _next: NextFunction) => {
    const status = typeof res.locals.status === 'number' ? res.locals.status : 200;
    const message = res.locals.message ?? 'Success';
    const data = res.locals.data ?? null;

    res.status(status).send({
      message,
      data,
    });
  },
};

export { ResponseProcessor };
