import { Request, Response, NextFunction } from 'express';
import { OtpService } from '../../services/Otp.service';
import { sendServiceResult } from '../../utils/service_result';

export const ListGroupOtps = async (req: Request, res: Response, next: NextFunction) => {
  const result = await OtpService.listGroupOtps(res.locals.user_id, req.params.groupId);
  sendServiceResult(res, next, result);
};

export const PublishOtp = async (req: Request, res: Response, next: NextFunction) => {
  const result = await OtpService.publishOtp(
    res.locals.user_id,
    req.params.groupId,
    req.body
  );
  sendServiceResult(res, next, result);
};

export const MarkOtpCopied = async (req: Request, res: Response, next: NextFunction) => {
  const result = await OtpService.markOtpCopied(res.locals.user_id, req.params.otpId);
  sendServiceResult(res, next, result);
};
