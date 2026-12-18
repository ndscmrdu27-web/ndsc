import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import {
  MISSING_BACKEND_CONFIG_MESSAGE,
  isBackendConfigured,
  supabase,
} from '../lib/supabaseClient';
import { authService, welcomeTracker } from '../services/authService';
import { profileService } from '../services/profileService';
import { teamService } from '../services/teamService';
import type {
  AuthContextValue,
  AuthResult,
  MemberProfile,
  ProfileUpdatePayload,
  RegisterMemberInput,
  WelcomeOverlayState,
} from '../types/auth';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MemberProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isBackendConfigured);
  const [welcomeOverlay, setWelcomeOverlay] =
    useState<WelcomeOverlayState | null>(null);
  const welcomeSeqRef = useRef(0);

  const dismissWelcomeOverlay = useCallback(() => {
    setWelcomeOverlay(null);
  }, []);

  const triggerMemberWelcome = useCallback(
    (profile: MemberProfile, forcedMode?: 'new' | 'returning') => {
      const seen = welcomeTracker.hasSeen(profile.id);
      const pendingByEmail = welcomeTracker.consumePendingEmail(profile.email);
      const mode =
        forcedMode ?? (!seen || pendingByEmail ? 'new' : 'returning');
      welcomeTracker.markSeen(profile.id);
      const memberName = profile.fullName.trim() || profile.email || 'Member';
      const nextId = ++welcomeSeqRef.current;
      setWelcomeOverlay({ id: nextId, mode, memberName });
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    if (!isBackendConfigured) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    const profile = await authService.fetchCurrentProfile();
    setUser(profile);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void refreshProfile();

    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshProfile();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshProfile]);

  const signInMember = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const result = await authService.signInMember(email, password);
      if (result.ok) {
        const profile = await authService.fetchCurrentProfile();
        setUser(profile);
        if (profile) {
          triggerMemberWelcome(profile);
        }
      }
      return result;
    },
    [triggerMemberWelcome]
  );

  const signInAdmin = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const result = await authService.signInAdmin(email, password);
      if (result.ok) {
        const profile = await authService.fetchCurrentProfile();
        setUser(profile);
      }
      return result;
    },
    []
  );

  const registerMember = useCallback(
    async (input: RegisterMemberInput): Promise<AuthResult> => {
      const result = await authService.registerMember(input);
      if (result.ok) {
        if (result.hasSession) {
          const profile = await authService.fetchCurrentProfile();
          setUser(profile);
          if (profile) {
            triggerMemberWelcome(profile, 'new');
          }
        } else {
          welcomeTracker.markPendingEmail(input.email);
        }
      }
      return result;
    },
    [triggerMemberWelcome]
  );

  const verifyEmailCode = useCallback(
    async (
      email: string,
      code: string,
      profileDraft?: Partial<RegisterMemberInput>
    ): Promise<AuthResult> => {
      const result = await authService.verifyEmailOtp(email, code, profileDraft);
      if (result.ok && result.hasSession) {
        const profile = await authService.fetchCurrentProfile();
        setUser(profile);
        if (profile) {
          triggerMemberWelcome(profile, 'new');
        }
      }
      return result;
    },
    [triggerMemberWelcome]
  );

  const resendVerificationCode = useCallback(
    (email: string) => authService.resendVerificationCode(email),
    []
  );

  const requestPasswordReset = useCallback(
    (email: string) => authService.requestPasswordReset(email),
    []
  );

  const updatePassword = useCallback(
    (newPassword: string) => authService.updatePassword(newPassword),
    []
  );

  const updateProfile = useCallback(
    async (payload: ProfileUpdatePayload): Promise<AuthResult> => {
      if (!user) {
        return { ok: false, error: 'You must be signed in to update your profile.' };
      }
      const { result, updated } = await profileService.updateMemberProfile(
        user,
        payload
      );
      if (result.ok && updated) {
        setUser(updated);
        const syncRes = await teamService.syncMemberOwnTeamProfile(updated.id, {
          fullName: updated.fullName,
          ...(payload.avatarFile || payload.avatarRemoved || updated.avatarUrl
            ? { photoUrl: payload.avatarRemoved ? '' : updated.avatarUrl }
            : {}),
          bio: updated.bio,
          department: updated.department,
          rollNumber: updated.studentId,
          phoneNumber: updated.phone,
          linkedInUrl: updated.linkedInUrl,
          githubUrl: updated.githubUrl,
          portfolioUrl: updated.portfolioUrl,
        });
        if (!syncRes.ok) {
          return {
            ok: false,
            error:
              syncRes.error ??
              'Profile saved, but synchronizing linked public team card failed.',
          };
        }
      }
      return result;
    },
    [user]
  );

  const signOut = useCallback(async () => {
    setWelcomeOverlay(null);
    await authService.signOut();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      isBackendConfigured,
      missingConfigMessage: MISSING_BACKEND_CONFIG_MESSAGE,
      welcomeOverlay,
      dismissWelcomeOverlay,
      signInMember,
      signInAdmin,
      registerMember,
      verifyEmailCode,
      resendVerificationCode,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      refreshProfile,
      signOut,
    }),
    [
      user,
      isLoading,
      welcomeOverlay,
      dismissWelcomeOverlay,
      signInMember,
      signInAdmin,
      registerMember,
      verifyEmailCode,
      resendVerificationCode,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      refreshProfile,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
