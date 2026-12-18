import {
  MISSING_BACKEND_CONFIG_MESSAGE,
  isBackendConfigured,
  supabase,
} from '../lib/supabaseClient';
import type {
  AuthResult,
  MemberProfile,
  RegisterMemberInput,
  UserRole,
} from '../types/auth';

const WELCOME_SEEN_KEY_PREFIX = 'ndsc_member_welcome_seen_';
const WELCOME_PENDING_EMAIL_PREFIX = 'ndsc_member_welcome_pending_';

export const welcomeTracker = {
  hasSeen(memberId: string): boolean {
    if (typeof window === 'undefined' || !memberId) return false;
    try {
      return window.localStorage.getItem(`${WELCOME_SEEN_KEY_PREFIX}${memberId}`) === '1';
    } catch {
      return false;
    }
  },
  markSeen(memberId: string) {
    if (typeof window === 'undefined' || !memberId) return;
    try {
      window.localStorage.setItem(`${WELCOME_SEEN_KEY_PREFIX}${memberId}`, '1');
    } catch {
      // Ignore storage error
    }
  },
  markPendingEmail(email: string) {
    if (typeof window === 'undefined' || !email) return;
    try {
      window.localStorage.setItem(
        `${WELCOME_PENDING_EMAIL_PREFIX}${email.trim().toLowerCase()}`,
        '1'
      );
    } catch {
      // Ignore storage error
    }
  },
  consumePendingEmail(email: string): boolean {
    if (typeof window === 'undefined' || !email) return false;
    const key = `${WELCOME_PENDING_EMAIL_PREFIX}${email.trim().toLowerCase()}`;
    try {
      const pending = window.localStorage.getItem(key) === '1';
      if (pending) window.localStorage.removeItem(key);
      return pending;
    } catch {
      return false;
    }
  },
};

function mapRowToProfile(
  authUser: { id: string; email?: string; app_metadata?: Record<string, unknown> },
  row: Record<string, unknown> | null
): MemberProfile {
  const appRole = authUser.app_metadata?.role;
  const dbRole = row?.role;
  const role: UserRole =
    appRole === 'admin' || dbRole === 'admin' ? 'admin' : 'member';

  return {
    id: authUser.id,
    email: String(row?.email ?? authUser.email ?? ''),
    fullName: String(row?.full_name ?? ''),
    phone: String(row?.phone ?? ''),
    studentId: String(row?.student_id ?? ''),
    institution: String(row?.institution ?? ''),
    department: String(row?.department ?? ''),
    degreeCourse: String(row?.degree_course ?? ''),
    academicYear: String(row?.academic_year ?? ''),
    graduationYear: String(row?.graduation_year ?? ''),
    section: String(row?.section ?? ''),
    dateOfBirth: String(row?.date_of_birth ?? ''),
    location: String(row?.location ?? ''),
    careerInterests: String(row?.career_interests ?? ''),
    areasOfInterest: String(row?.areas_of_interest ?? ''),
    linkedInUrl: String(row?.linkedin_url ?? ''),
    githubUrl: String(row?.github_url ?? ''),
    portfolioUrl: String(row?.portfolio_url ?? ''),
    bio: String(row?.bio ?? ''),
    avatarUrl: String(row?.avatar_url ?? ''),
    role,
    communityRole: role === 'admin' ? 'NDSC Administrator' : 'NDSC Member',
    membershipStatus: 'Active Member',
  };
}

export const authService = {
  isConfigured(): boolean {
    return isBackendConfigured;
  },

  async fetchCurrentProfile(): Promise<MemberProfile | null> {
    if (!supabase) return null;

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const { data: profileRow } = await supabase
      .from('member_profiles')
      .select(
        'id, email, full_name, phone, student_id, institution, department, degree_course, academic_year, graduation_year, section, date_of_birth, location, career_interests, areas_of_interest, linkedin_url, github_url, portfolio_url, bio, avatar_url, role'
      )
      .eq('id', user.id)
      .maybeSingle();

    return mapRowToProfile(user, profileRow as Record<string, unknown> | null);
  },

  async signInMember(email: string, password: string): Promise<AuthResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      return { ok: false, error: error?.message ?? 'Invalid email or password.' };
    }

    const profile = await this.fetchCurrentProfile();
    return {
      ok: true,
      role: profile?.role ?? 'member',
      userId: profile?.id ?? data.user.id,
      hasSession: true,
    };
  },

  async signInAdmin(email: string, password: string): Promise<AuthResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      return { ok: false, error: error?.message ?? 'Invalid administrator credentials.' };
    }

    const profile = await this.fetchCurrentProfile();
    if (!profile || profile.role !== 'admin') {
      await supabase.auth.signOut();
      return {
        ok: false,
        error:
          'Access denied: this account does not have Nova Admin authorization.',
      };
    }

    return { ok: true, role: 'admin', userId: profile.id, hasSession: true };
  },

  async registerMember(input: RegisterMemberInput): Promise<AuthResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          student_id: input.studentId.trim(),
          institution: (input.institution ?? '').trim(),
          department: input.department.trim(),
          academic_year: (input.academicYear ?? '').trim(),
        },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (data.user && data.session) {
      // Update extended academic fields once an active session exists (trigger already creates base row).
      await supabase
        .from('member_profiles')
        .update({
          full_name: input.fullName.trim(),
          student_id: input.studentId.trim(),
          institution: (input.institution ?? '').trim(),
          department: input.department.trim(),
          academic_year: (input.academicYear ?? '').trim(),
        })
        .eq('id', data.user.id);
    }

    return {
      ok: true,
      role: 'member',
      userId: data.user?.id,
      hasSession: Boolean(data.session),
      message: data.session
        ? 'Account created and signed in.'
        : 'Account created! You can now sign in with your email and password.',
    };
  },

  async requestPasswordReset(email: string): Promise<AuthResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const redirectTo = `${window.location.origin}/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    return {
      ok: true,
      message:
        'Password reset instructions have been sent if an account exists for that email address.',
    };
  },

  async updatePassword(newPassword: string): Promise<AuthResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, error: error.message };
    }

    return {
      ok: true,
      message: 'Your password has been updated. You may now log in.',
    };
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    await supabase.auth.signOut();
  },
};
