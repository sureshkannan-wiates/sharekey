import express from 'express';
import { AuthMiddleware, AuthPolicy } from '../middleware/auth.middleware';
import { ResponseProcessor } from '../middleware/response.processor';
import {
  AddGroupMember,
  CreateGroup,
  GetGroupById,
  JoinGroupByInvite,
  LeaveGroup,
  ListMyGroups,
  UpdateGroup,
  UpdateGroupMember,
} from '../controllers/Group.controller';

const GroupRouter = express.Router();

GroupRouter.get(
  '/',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  ListMyGroups,
  ResponseProcessor.process_response
);
GroupRouter.get(
  '/:groupId',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  GetGroupById,
  ResponseProcessor.process_response
);
GroupRouter.post(
  '/',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  CreateGroup,
  ResponseProcessor.process_response
);
GroupRouter.put(
  '/:groupId',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  UpdateGroup,
  ResponseProcessor.process_response
);
GroupRouter.post(
  '/join',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  JoinGroupByInvite,
  ResponseProcessor.process_response
);
GroupRouter.post(
  '/:groupId/members',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  AddGroupMember,
  ResponseProcessor.process_response
);
GroupRouter.put(
  '/:groupId/members/:memberId',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  UpdateGroupMember,
  ResponseProcessor.process_response
);
GroupRouter.delete(
  '/:groupId/leave',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  LeaveGroup,
  ResponseProcessor.process_response
);

export default GroupRouter;
