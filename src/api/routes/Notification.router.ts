import express from 'express';
import { AuthMiddleware, AuthPolicy } from '../middleware/auth.middleware';
import { ResponseProcessor } from '../middleware/response.processor';
import {
  ListNotifications,
  MarkAllNotificationsRead,
  MarkNotificationRead,
} from '../controllers/Notification.controller';

const NotificationRouter = express.Router();

NotificationRouter.get(
  '/',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  ListNotifications,
  ResponseProcessor.process_response
);
NotificationRouter.put(
  '/read-all',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  MarkAllNotificationsRead,
  ResponseProcessor.process_response
);
NotificationRouter.put(
  '/:notificationId/read',
  (req, res, next) => AuthMiddleware.authorise_request(req, res, next, AuthPolicy.AUTHENTICATED),
  MarkNotificationRead,
  ResponseProcessor.process_response
);

export default NotificationRouter;
