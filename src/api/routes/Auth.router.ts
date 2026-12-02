import express from 'express';
import { AuthMiddleware, AuthPolicy } from '../middleware/auth.middleware';
import { ResponseProcessor } from '../middleware/response.processor';
import {
  CheckUsername,
  Login,
  Logout,
  RefreshToken,
  SignUp,
} from '../controllers/Auth.controller';

const AuthRouter = express.Router();

AuthRouter.post(
  '/signup',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.PUBLIC),
  SignUp,
  ResponseProcessor.process_response
);
AuthRouter.post(
  '/login',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.PUBLIC),
  Login,
  ResponseProcessor.process_response
);
AuthRouter.post(
  '/refresh',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.PUBLIC),
  RefreshToken,
  ResponseProcessor.process_response
);
AuthRouter.post(
  '/logout',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  Logout,
  ResponseProcessor.process_response
);
AuthRouter.get(
  '/check-username',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.PUBLIC),
  CheckUsername,
  ResponseProcessor.process_response
);

export default AuthRouter;
