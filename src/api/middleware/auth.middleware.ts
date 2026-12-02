import { Request, Response, NextFunction } from 'express';
import { getSupabaseClient } from '../../utils/supabase';

export enum AuthPolicy {
  PUBLIC = 'PUBLIC',
  AUTHENTICATED = 'AUTHENTICATED',
}

export const AuthMiddleware = {
  authorise_request: async (
    req: Request,
    res: Response,
    next: NextFunction,
    policy: AuthPolicy = AuthPolicy.AUTHENTICATED
  ) => {
    if (policy === AuthPolicy.PUBLIC) {
      return next();
    }

    const authHeader = req.headers['authorization'];
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : undefined;

    if (!token) {
      return res.status(401).json({ message: 'No authorization token provided', data: null });
    }

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.getUser(token);

      if (error || !data.user) {
        return res.status(401).json({
          message: 'Invalid or expired token: ' + (error?.message ?? 'Unauthorized'),
          data: null,
        });
      }

      res.locals.user = data.user;
      res.locals.user_id = data.user.id;
      res.locals.access_token = token;
      return next();
    } catch (err: any) {
      return res.status(500).json({
        message: 'Authentication verification failed: ' + (err?.message ?? 'Unknown error'),
        data: null,
      });
    }
  },
};
