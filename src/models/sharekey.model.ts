export type GroupRole = 'admin' | 'holder' | 'viewer';
export type AccessMode = 'view_only' | 'view_and_copy' | 'custom';
export type SharingStatus = 'active' | 'inactive' | 'pending' | 'unavailable';
export type AvatarTone = 'blue' | 'emerald' | 'indigo' | 'amber' | 'slate';
export type GroupIconKey = 'briefcase' | 'megaphone' | 'headset' | 'truck' | 'palette' | 'users';
export type GroupActivityType =
  | 'created'
  | 'joined'
  | 'sharing_on'
  | 'sharing_off'
  | 'copied'
  | 'admin_change';
export type NotificationCategory = 'group' | 'security' | 'general';

export interface CustomAccessOptions {
  otpHistory: boolean;
  senderDetails: boolean;
  groupActivity: boolean;
}

export interface ProfileModel {
  id: string;
  display_name: string;
  username: string;
  mobile: string;
  email: string;
  avatar_tone: AvatarTone;
  biometrics_enabled: boolean;
  hide_notif_previews: boolean;
  registered_numbers: string[];
  created_at: string;
  updated_at: string;
}

export interface GroupMemberModel {
  id: string;
  group_id: string;
  user_id: string;
  role: GroupRole;
  sharing_status: SharingStatus | null;
  joined_at: string;
}

export interface OtpMessageModel {
  id: string;
  group_id: string;
  holder_id: string | null;
  holder_name: string;
  sender_label: string;
  masked_value: string;
  code_value: string;
  copied_by: string | null;
  copied_by_user_id: string | null;
  expires_at: string;
  created_at: string;
}

export interface GroupActivityEventModel {
  id: string;
  group_id: string;
  actor_id: string | null;
  type: GroupActivityType;
  text: string;
  created_at: string;
}

export interface NotificationModel {
  id: string;
  user_id: string;
  category: NotificationCategory;
  title: string;
  preview: string;
  unread: boolean;
  created_at: string;
}
