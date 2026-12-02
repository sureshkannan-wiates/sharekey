import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../../services/Auth.service';
import { sendServiceResult } from '../../utils/service_result';

export const SignUp = async (req: Request, res: Response, next: NextFunction) => {
  const result = await AuthService.signUp(req.body);
  sendServiceResult(res, next, result);
};

export const Login = async (req: Request, res: Response, next: NextFunction) => {
  const result = await AuthService.login(req.body);
  sendServiceResult(res, next, result);
};

export const RefreshToken = async (req: Request, res: Response, next: NextFunction) => {
  const result = await AuthService.refreshToken(req.body);
  sendServiceResult(res, next, result);
};

export const Logout = async (_req: Request, res: Response, next: NextFunction) => {
  const result = await AuthService.logout();
  sendServiceResult(res, next, result);
};

export const CheckUsername = async (req: Request, res: Response, next: NextFunction) => {
  const username = String(req.query.username ?? '');
  const result = await AuthService.checkUsernameAvailability(username);
  sendServiceResult(res, next, result);
};
