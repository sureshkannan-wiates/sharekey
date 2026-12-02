import { Request, Response, NextFunction } from 'express';
import { NotificationService } from '../../services/Notification.service';
import { sendServiceResult } from '../../utils/service_result';

export const ListNotifications = async (_req: Request, res: Response, next: NextFunction) => {
  const result = await NotificationService.listNotifications(res.locals.user_id);
  sendServiceResult(res, next, result);
};

export const MarkNotificationRead = async (req: Request, res: Response, next: NextFunction) => {
  const result = await NotificationService.markAsRead(
    res.locals.user_id,
    req.params.notificationId
  );
  sendServiceResult(res, next, result);
};

export const MarkAllNotificationsRead = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  const result = await NotificationService.markAllAsRead(res.locals.user_id);
  sendServiceResult(res, next, result);
};
