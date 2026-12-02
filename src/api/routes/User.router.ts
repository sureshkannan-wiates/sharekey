import express from 'express';
import { AuthMiddleware, AuthPolicy } from '../middleware/auth.middleware';
import { ResponseProcessor } from '../middleware/response.processor';
import { GetMyProfile, SearchUsers, UpdateMyProfile } from '../controllers/User.controller';

const UserRouter = express.Router();

UserRouter.get(
  '/me',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  GetMyProfile,
  ResponseProcessor.process_response
);
UserRouter.put(
  '/me',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  UpdateMyProfile,
  ResponseProcessor.process_response
);
UserRouter.get(
  '/search',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  SearchUsers,
  ResponseProcessor.process_response
);

export default UserRouter;
