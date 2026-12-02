import { getSupabaseClient } from '../utils/supabase';
import {
  AddMemberDto,
  CreateGroupDto,
  JoinGroupDto,
  UpdateGroupDto,
  UpdateMemberDto,
} from '../dtos/sharekey.dto';
import { fail, ok, ServiceResult } from '../utils/service_result';

async function hydrateGroup(groupId: string, currentUserId: string) {
  const supabase = getSupabaseClient();

  const [groupRes, membersRes, otpsRes, activityRes] = await Promise.all([
    supabase.from('groups').select('*').eq('id', groupId).single(),
    supabase
      .from('group_members')
      .select('id, role, sharing_status, user_id, profiles:user_id (id, display_name, username)')
      .eq('group_id', groupId),
    supabase
      .from('otp_messages')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('group_activity_events')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  if (groupRes.error || !groupRes.data) {
    return null;
  }

  const group = groupRes.data;
  const rawMembers = membersRes.data ?? [];
  const currentMembership = rawMembers.find((m: any) => m.user_id === currentUserId);

  const members = rawMembers.map((m: any) => ({
    id: m.id,
    name: m.profiles?.display_name ?? '',
    username: m.profiles?.username ?? '',
    role: m.role,
    isCurrentUser: m.user_id === currentUserId,
    sharingStatus: m.sharing_status,
  }));

  const now = Date.now();
  const recentUpdates = (otpsRes.data ?? []).map((o: any, idx: number) => {
    const expiresMs = new Date(o.expires_at).getTime();
    const remainingSec = Math.max(0, Math.floor((expiresMs - now) / 1000));
    return {
      id: o.id,
      senderLabel: o.sender_label,
      maskedValue: o.masked_value,
      codeValue: o.code_value,
      holderName: o.holder_name,
      timestamp: o.created_at,
      copiedBy: o.copied_by,
      expiresInSeconds: remainingSec,
      expired: remainingSec === 0,
      sortOrder: (otpsRes.data?.length ?? 0) - idx,
    };
  });

  const activityEvents = (activityRes.data ?? []).map((a: any, idx: number) => ({
    id: a.id,
    type: a.type,
    text: a.text,
    timestamp: a.created_at,
    sortOrder: (activityRes.data?.length ?? 0) - idx,
  }));

  const latestOtp = recentUpdates[0];

  return {
    id: group.id,
    name: group.name,
    description: group.description,
    memberCount: members.length,
    currentUserRole: currentMembership?.role ?? 'viewer',
    avatarTone: group.avatar_tone,
    avatarIcon: group.avatar_icon,
    accessMode: group.access_mode,
    customOptions: group.custom_options,
    otpExpiryMinutes: group.otp_expiry_minutes,
    lastMessage: latestOtp
      ? `${latestOtp.senderLabel} · ${latestOtp.codeValue}`
      : 'No OTPs shared yet',
    timestamp: latestOtp?.timestamp ?? group.created_at,
    unreadCount: 0,
    inviteCodeMasked: `sharekey.app/join/••••-${String(group.invite_code).slice(-4)}`,
    createdAt: group.created_at,
    holderSharingEnabled: group.holder_sharing_enabled,
    holderMaskedNumber: group.holder_masked_number,
    portalTag: group.portal_tag,
    allowedSenders: group.allowed_senders ?? [],
    members,
    recentUpdates,
    activityEvents,
  };
}

export const GroupService = {
  async listMyGroups(userId: string): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data: memberships, error } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('user_id', userId);

    if (error) {
      return fail(error.message, 500);
    }

    const groupIds = (memberships ?? []).map((m) => m.group_id);
    const hydrated = await Promise.all(groupIds.map((id) => hydrateGroup(id, userId)));
    return ok(hydrated.filter(Boolean), 'Groups fetched.');
  },

  async getGroupById(userId: string, groupId: string): Promise<ServiceResult<unknown>> {
    const group = await hydrateGroup(groupId, userId);
    if (!group) {
      return fail('Group not found.', 404);
    }
    return ok(group, 'Group fetched.');
  },

  async createGroup(userId: string, dto: CreateGroupDto): Promise<ServiceResult<unknown>> {
    if (!dto.name?.trim()) {
      return fail('Group name is required.', 400);
    }

    const supabase = getSupabaseClient();
    const { data: group, error } = await supabase
      .from('groups')
      .insert({
        name: dto.name.trim(),
        description: dto.description?.trim() ?? '',
        avatar_tone: dto.avatarTone ?? 'blue',
        avatar_icon: dto.avatarIcon ?? 'users',
        access_mode: dto.accessMode ?? 'view_and_copy',
        custom_options: dto.customOptions ?? {
          otpHistory: true,
          senderDetails: true,
          groupActivity: true,
        },
        otp_expiry_minutes: dto.otpExpiryMinutes ?? 2,
        portal_tag: dto.portalTag ?? null,
        allowed_senders: dto.allowedSenders ?? [],
        holder_masked_number: dto.holderMaskedNumber ?? null,
        created_by: userId,
      })
      .select('*')
      .single();

    if (error || !group) {
      return fail(error?.message ?? 'Failed to create group.', 400);
    }

    await supabase.from('group_members').insert({
      group_id: group.id,
      user_id: userId,
      role: 'holder',
      sharing_status: 'active',
    });

    await supabase.from('group_activity_events').insert({
      group_id: group.id,
      actor_id: userId,
      type: 'created',
      text: `Created "${group.name}" as Holder`,
    });

    if (dto.adminUsernames?.length) {
      const { data: admins } = await supabase
        .from('profiles')
        .select('id, display_name, username')
        .in('username', dto.adminUsernames.map((u) => u.trim().toLowerCase()));

      if (admins?.length) {
        await supabase.from('group_members').insert(
          admins.map((a) => ({
            group_id: group.id,
            user_id: a.id,
            role: 'admin',
          }))
        );
      }
    }

    const hydrated = await hydrateGroup(group.id, userId);
    return ok(hydrated, 'Group created.', 201);
  },

  async updateGroup(
    userId: string,
    groupId: string,
    dto: UpdateGroupDto
  ): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data: member } = await supabase
      .from('group_members')
      .select('role')
      .eq('group_id', groupId)
      .eq('user_id', userId)
      .maybeSingle();

    if (!member || !['admin', 'holder'].includes(member.role)) {
      return fail('Only admins or holders can update group settings.', 403);
    }

    const updates: Record<string, unknown> = {};
    if (dto.name !== undefined) updates.name = dto.name.trim();
    if (dto.description !== undefined) updates.description = dto.description.trim();
    if (dto.accessMode !== undefined) updates.access_mode = dto.accessMode;
    if (dto.customOptions !== undefined) updates.custom_options = dto.customOptions;
    if (dto.otpExpiryMinutes !== undefined) updates.otp_expiry_minutes = dto.otpExpiryMinutes;
    if (dto.holderSharingEnabled !== undefined) {
      updates.holder_sharing_enabled = dto.holderSharingEnabled;
    }
    if (dto.portalTag !== undefined) updates.portal_tag = dto.portalTag;
    if (dto.allowedSenders !== undefined) updates.allowed_senders = dto.allowedSenders;

    const { error } = await supabase.from('groups').update(updates).eq('id', groupId);
    if (error) {
      return fail(error.message, 400);
    }

    if (dto.holderSharingEnabled !== undefined) {
      await supabase.from('group_activity_events').insert({
        group_id: groupId,
        actor_id: userId,
        type: dto.holderSharingEnabled ? 'sharing_on' : 'sharing_off',
        text: dto.holderSharingEnabled ? 'Sharing enabled' : 'Sharing paused',
      });
    }

    const hydrated = await hydrateGroup(groupId, userId);
    return ok(hydrated, 'Group updated.');
  },

  async joinByInviteCode(userId: string, dto: JoinGroupDto): Promise<ServiceResult<unknown>> {
    const code = dto.inviteCode.trim().toUpperCase();
    if (!code) {
      return fail('Invite code is required.', 400);
    }

    const supabase = getSupabaseClient();
    const { data: group, error } = await supabase
      .from('groups')
      .select('id, name')
      .eq('invite_code', code)
      .maybeSingle();

    if (error || !group) {
      return fail('Invalid invite code.', 404);
    }

    const { error: memberError } = await supabase.from('group_members').upsert(
      {
        group_id: group.id,
        user_id: userId,
        role: 'viewer',
      },
      { onConflict: 'group_id,user_id' }
    );

    if (memberError) {
      return fail(memberError.message, 400);
    }

    await supabase.from('group_activity_events').insert({
      group_id: group.id,
      actor_id: userId,
      type: 'joined',
      text: 'Joined group via invite code',
    });

    const hydrated = await hydrateGroup(group.id, userId);
    return ok(hydrated, 'Joined group.');
  },

  async addMember(
    userId: string,
    groupId: string,
    dto: AddMemberDto
  ): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data: requester } = await supabase
      .from('group_members')
      .select('role')
      .eq('group_id', groupId)
      .eq('user_id', userId)
      .maybeSingle();

    if (!requester || !['admin', 'holder'].includes(requester.role)) {
      return fail('Only admins or holders can add members.', 403);
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, display_name')
      .eq('username', dto.username.trim().toLowerCase())
      .maybeSingle();

    if (!profile) {
      return fail('User not found.', 404);
    }

    const role = dto.role ?? 'viewer';
    const { error } = await supabase.from('group_members').upsert(
      {
        group_id: groupId,
        user_id: profile.id,
        role,
      },
      { onConflict: 'group_id,user_id' }
    );

    if (error) {
      return fail(error.message, 400);
    }

    await supabase.from('group_activity_events').insert({
      group_id: groupId,
      actor_id: userId,
      type: 'joined',
      text: `${profile.display_name || dto.username} added as ${role}`,
    });

    const hydrated = await hydrateGroup(groupId, userId);
    return ok(hydrated, 'Member added.');
  },

  async updateMember(
    userId: string,
    groupId: string,
    memberId: string,
    dto: UpdateMemberDto
  ): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const updates: Record<string, unknown> = {};
    if (dto.role !== undefined) updates.role = dto.role;
    if (dto.sharingStatus !== undefined) updates.sharing_status = dto.sharingStatus;

    const { error } = await supabase
      .from('group_members')
      .update(updates)
      .eq('id', memberId)
      .eq('group_id', groupId);

    if (error) {
      return fail(error.message, 400);
    }

    const hydrated = await hydrateGroup(groupId, userId);
    return ok(hydrated, 'Member updated.');
  },

  async leaveGroup(userId: string, groupId: string): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', userId);

    if (error) {
      return fail(error.message, 400);
    }

    return ok({ left: true, groupId }, 'Left group.');
  },
};
