export type UserRole = 'member' | 'admin';

export interface MemberProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  dateOfBirth?: string;
  location?: string;
  institution?: string;
  studentId: string;
  department: string;
  degreeCourse?: string;
  academicYear: string;
  graduationYear?: string;
  section: string;
  linkedInUrl: string;
  githubUrl?: string;
  portfolioUrl?: string;
  careerInterests?: string;
  areasOfInterest?: string;
  bio: string;
  avatarUrl: string;
  role: UserRole;
  communityRole?: string;
  membershipStatus?: string;
}

export interface ProfileUpdatePayload {
  fullName: string;
  email?: string;
  phone: string;
  dateOfBirth?: string;
  location?: string;
  institution?: string;
  studentId: string;
  department: string;
  degreeCourse?: string;
  academicYear: string;
  graduationYear?: string;
  section: string;
  linkedInUrl: string;
  githubUrl?: string;
  portfolioUrl?: string;
  careerInterests?: string;
  areasOfInterest?: string;
  bio: string;
  avatarFile?: File | null;
  avatarRemoved?: boolean;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  message?: string;
  role?: UserRole;
  userId?: string;
  hasSession?: boolean;
}

export type WelcomeAnimationMode = 'new' | 'returning';

export interface WelcomeOverlayState {
  id: number;
  mode: WelcomeAnimationMode;
  memberName: string;
}

export interface RegisterMemberInput {
  fullName: string;
  email: string;
  studentId: string;
  institution?: string;
  department: string;
  academicYear?: string;
  password: string;
}

export interface AuthContextValue {
  user: MemberProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isBackendConfigured: boolean;
  missingConfigMessage: string;
  welcomeOverlay: WelcomeOverlayState | null;
  dismissWelcomeOverlay: () => void;
  signInMember: (email: string, password: string) => Promise<AuthResult>;
  signInAdmin: (email: string, password: string) => Promise<AuthResult>;
  registerMember: (input: RegisterMemberInput) => Promise<AuthResult>;
  verifyEmailCode: (
    email: string,
    code: string,
    profileDraft?: Partial<RegisterMemberInput>
  ) => Promise<AuthResult>;
  resendVerificationCode: (email: string) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (newPassword: string) => Promise<AuthResult>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<AuthResult>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}
