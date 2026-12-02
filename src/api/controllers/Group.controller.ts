import { Request, Response, NextFunction } from 'express';
import { GroupService } from '../../services/Group.service';
import { sendServiceResult } from '../../utils/service_result';

export const ListMyGroups = async (_req: Request, res: Response, next: NextFunction) => {
  const result = await GroupService.listMyGroups(res.locals.user_id);
  sendServiceResult(res, next, result);
};

export const GetGroupById = async (req: Request, res: Response, next: NextFunction) => {
  const result = await GroupService.getGroupById(res.locals.user_id, req.params.groupId);
  sendServiceResult(res, next, result);
};

export const CreateGroup = async (req: Request, res: Response, next: NextFunction) => {
  const result = await GroupService.createGroup(res.locals.user_id, req.body);
  sendServiceResult(res, next, result);
};

export const UpdateGroup = async (req: Request, res: Response, next: NextFunction) => {
  const result = await GroupService.updateGroup(
    res.locals.user_id,
    req.params.groupId,
    req.body
  );
  sendServiceResult(res, next, result);
};

export const JoinGroupByInvite = async (req: Request, res: Response, next: NextFunction) => {
  const result = await GroupService.joinByInviteCode(res.locals.user_id, req.body);
  sendServiceResult(res, next, result);
};

export const AddGroupMember = async (req: Request, res: Response, next: NextFunction) => {
  const result = await GroupService.addMember(
    res.locals.user_id,
    req.params.groupId,
    req.body
  );
  sendServiceResult(res, next, result);
};

export const UpdateGroupMember = async (req: Request, res: Response, next: NextFunction) => {
  const result = await GroupService.updateMember(
    res.locals.user_id,
    req.params.groupId,
    req.params.memberId,
    req.body
  );
  sendServiceResult(res, next, result);
};

export const LeaveGroup = async (req: Request, res: Response, next: NextFunction) => {
  const result = await GroupService.leaveGroup(res.locals.user_id, req.params.groupId);
  sendServiceResult(res, next, result);
};
