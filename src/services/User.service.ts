import { getSupabaseClient } from '../utils/supabase';
import { UpdateProfileDto } from '../dtos/sharekey.dto';
import { fail, ok, ServiceResult } from '../utils/service_result';

export const UserService = {
  async getMyProfile(userId: string): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      return fail(error.message, 404);
    }

    return ok(data, 'Profile fetched.');
  },

  async updateMyProfile(userId: string, dto: UpdateProfileDto): Promise<ServiceResult<unknown>> {
    const updates: Record<string, unknown> = {};
    if (dto.displayName !== undefined) updates.display_name = dto.displayName.trim();
    if (dto.mobile !== undefined) updates.mobile = dto.mobile.trim();
    if (dto.avatarTone !== undefined) updates.avatar_tone = dto.avatarTone;
    if (dto.biometricsEnabled !== undefined) updates.biometrics_enabled = dto.biometricsEnabled;
    if (dto.hideNotifPreviews !== undefined) updates.hide_notif_previews = dto.hideNotifPreviews;
    if (dto.registeredNumbers !== undefined) updates.registered_numbers = dto.registeredNumbers;

    if (dto.username !== undefined) {
      const normalized = dto.username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(normalized)) {
        return fail('Invalid username format.', 400);
      }
      updates.username = normalized;
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      return fail(error.message, 400);
    }

    return ok(data, 'Profile updated.');
  },

  async searchUsersByUsername(query: string): Promise<ServiceResult<unknown>> {
    const q = query.trim().toLowerCase();
    if (!q) {
      return ok([], 'Empty query.');
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, username, avatar_tone')
      .ilike('username', `%${q}%`)
      .limit(15);

    if (error) {
      return fail(error.message, 500);
    }

    return ok(data ?? [], 'Users fetched.');
  },
};
