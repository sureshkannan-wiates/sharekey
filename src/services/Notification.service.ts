import { getSupabaseClient } from '../utils/supabase';
import { fail, ok, ServiceResult } from '../utils/service_result';

export const NotificationService = {
  async listNotifications(userId: string): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      return fail(error.message, 500);
    }

    return ok(data ?? [], 'Notifications fetched.');
  },

  async markAsRead(userId: string, notificationId: string): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('notifications')
      .update({ unread: false })
      .eq('id', notificationId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      return fail(error.message, 404);
    }

    return ok(data, 'Notification marked as read.');
  },

  async markAllAsRead(userId: string): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('notifications')
      .update({ unread: false })
      .eq('user_id', userId)
      .eq('unread', true);

    if (error) {
      return fail(error.message, 500);
    }

    return ok({ updated: true }, 'All notifications marked as read.');
  },
};
