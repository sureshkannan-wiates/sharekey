import express from 'express';
import { AuthMiddleware, AuthPolicy } from '../middleware/auth.middleware';
import { ResponseProcessor } from '../middleware/response.processor';
import { ListGroupOtps, MarkOtpCopied, PublishOtp } from '../controllers/Otp.controller';

const OtpRouter = express.Router();

OtpRouter.get(
  '/:groupId',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  ListGroupOtps,
  ResponseProcessor.process_response
);
OtpRouter.post(
  '/:groupId',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  PublishOtp,
  ResponseProcessor.process_response
);
OtpRouter.post(
  '/:otpId/copy',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  MarkOtpCopied,
  ResponseProcessor.process_response
);

export default OtpRouter;
