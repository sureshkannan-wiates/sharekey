import { getSupabaseClient } from '../utils/supabase';
import { LoginDto, RefreshTokenDto, SignUpDto } from '../dtos/sharekey.dto';
import { fail, ok, ServiceResult } from '../utils/service_result';

export const AuthService = {
  async signUp(dto: SignUpDto): Promise<ServiceResult<unknown>> {
    const username = dto.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      return fail('Username must be 3-24 characters (lowercase letters, numbers, underscores).', 400);
    }

    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (existing) {
      return fail('Username is already taken.', 409);
    }

    const { data, error } = await supabase.auth.signUp({
      email: dto.email.trim(),
      password: dto.password,
      options: {
        data: {
          display_name: dto.displayName.trim(),
          username,
          mobile: dto.mobile?.trim() ?? '',
        },
      },
    });

    if (error) {
      return fail(error.message, 400);
    }

    return ok(
      {
        user: data.user,
        session: data.session,
      },
      'Account created successfully.',
      201
    );
  },

  async login(dto: LoginDto): Promise<ServiceResult<unknown>> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: dto.email.trim(),
      password: dto.password,
    });

    if (error) {
      return fail(error.message, 401);
    }

    return ok(
      {
        user: data.user,
        session: data.session,
      },
      'Logged in successfully.'
    );
  },

  async refreshToken(dto: RefreshTokenDto): Promise<ServiceResult<unknown>> {
    if (!dto.refreshToken) {
      return fail('Refresh token is required.', 400);
    }
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: dto.refreshToken,
    });

    if (error) {
      return fail(error.message, 401);
    }

    return ok({ session: data.session, user: data.user }, 'Session refreshed.');
  },

  async logout(): Promise<ServiceResult<unknown>> {
    return ok({ loggedOut: true }, 'Logged out successfully.');
  },

  async checkUsernameAvailability(rawUsername: string): Promise<ServiceResult<unknown>> {
    const username = rawUsername.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      return ok({ username, status: 'invalid', available: false }, 'Invalid username format.');
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      return fail(error.message, 500);
    }

    const available = !data;
    return ok(
      {
        username,
        status: available ? 'available' : 'taken',
        available,
      },
      available ? 'Username is available.' : 'Username is already taken.'
    );
  },
};
