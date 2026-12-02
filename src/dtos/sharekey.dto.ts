import {
  AccessMode,
  AvatarTone,
  CustomAccessOptions,
  GroupIconKey,
  GroupRole,
  NotificationCategory,
  SharingStatus,
} from '../models/sharekey.model';

export interface SignUpDto {
  email: string;
  password: string;
  displayName: string;
  username: string;
  mobile?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface UpdateProfileDto {
  displayName?: string;
  username?: string;
  mobile?: string;
  avatarTone?: AvatarTone;
  biometricsEnabled?: boolean;
  hideNotifPreviews?: boolean;
  registeredNumbers?: string[];
}

export interface CreateGroupDto {
  name: string;
  description?: string;
  avatarTone?: AvatarTone;
  avatarIcon?: GroupIconKey;
  accessMode?: AccessMode;
  customOptions?: CustomAccessOptions;
  otpExpiryMinutes?: number;
  portalTag?: string;
  allowedSenders?: string[];
  holderMaskedNumber?: string;
  adminUsernames?: string[];
}

export interface UpdateGroupDto {
  name?: string;
  description?: string;
  accessMode?: AccessMode;
  customOptions?: CustomAccessOptions;
  otpExpiryMinutes?: number;
  holderSharingEnabled?: boolean;
  portalTag?: string;
  allowedSenders?: string[];
}

export interface JoinGroupDto {
  inviteCode: string;
}

export interface AddMemberDto {
  username: string;
  role?: GroupRole;
}

export interface UpdateMemberDto {
  role?: GroupRole;
  sharingStatus?: SharingStatus;
}

export interface PublishOtpDto {
  senderLabel: string;
  codeValue: string;
  maskedValue?: string;
}

export interface CreateNotificationDto {
  userId: string;
  category: NotificationCategory;
  title: string;
  preview: string;
}
