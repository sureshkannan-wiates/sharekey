import { getSupabaseClient } from '../utils/supabase';
import { PublishOtpDto } from '../dtos/sharekey.dto';
import { fail, ok, ServiceResult } from '../utils/service_result';

export const OtpService = {
  async listGroupOtps(userId: string, groupId: string): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data: membership } = await supabase
      .from('group_members')
      .select('id')
      .eq('group_id', groupId)
      .eq('user_id', userId)
      .maybeSingle();

    if (!membership) {
      return fail('You are not a member of this group.', 403);
    }

    const { data, error } = await supabase
      .from('otp_messages')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      return fail(error.message, 500);
    }

    return ok(data ?? [], 'OTP messages fetched.');
  },

  async publishOtp(
    userId: string,
    groupId: string,
    dto: PublishOtpDto
  ): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data: membership } = await supabase
      .from('group_members')
      .select('role')
      .eq('group_id', groupId)
      .eq('user_id', userId)
      .maybeSingle();

    if (!membership || !['holder', 'admin'].includes(membership.role)) {
      return fail('Only holders or admins can publish OTPs.', 403);
    }

    const [{ data: group }, { data: profile }] = await Promise.all([
      supabase.from('groups').select('otp_expiry_minutes').eq('id', groupId).single(),
      supabase.from('profiles').select('display_name, username').eq('id', userId).single(),
    ]);

    const expiryMinutes = group?.otp_expiry_minutes ?? 2;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('otp_messages')
      .insert({
        group_id: groupId,
        holder_id: userId,
        holder_name: profile?.display_name || profile?.username || 'Holder',
        sender_label: dto.senderLabel.trim(),
        code_value: dto.codeValue.trim(),
        masked_value: dto.maskedValue?.trim() || '••• •••',
        expires_at: expiresAt,
      })
      .select('*')
      .single();

    if (error) {
      return fail(error.message, 400);
    }

    return ok(data, 'OTP published.', 201);
  },

  async markOtpCopied(userId: string, otpId: string): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name, username')
      .eq('id', userId)
      .single();

    const copiedByName = profile?.display_name || profile?.username || 'Member';

    const { data: otp, error } = await supabase
      .from('otp_messages')
      .update({
        copied_by: copiedByName,
        copied_by_user_id: userId,
      })
      .eq('id', otpId)
      .select('*')
      .single();

    if (error || !otp) {
      return fail(error?.message ?? 'OTP not found.', 404);
    }

    await supabase.from('group_activity_events').insert({
      group_id: otp.group_id,
      actor_id: userId,
      type: 'copied',
      text: `${copiedByName} copied ${otp.sender_label} code`,
    });

    return ok(otp, 'OTP marked as copied.');
  },
};
