import { Request, Response, NextFunction } from 'express';
import { UserService } from '../../services/User.service';
import { sendServiceResult } from '../../utils/service_result';

export const GetMyProfile = async (_req: Request, res: Response, next: NextFunction) => {
  const result = await UserService.getMyProfile(res.locals.user_id);
  sendServiceResult(res, next, result);
};

export const UpdateMyProfile = async (req: Request, res: Response, next: NextFunction) => {
  const result = await UserService.updateMyProfile(res.locals.user_id, req.body);
  sendServiceResult(res, next, result);
};

export const SearchUsers = async (req: Request, res: Response, next: NextFunction) => {
  const query = String(req.query.q ?? '');
  const result = await UserService.searchUsersByUsername(query);
  sendServiceResult(res, next, result);
};
