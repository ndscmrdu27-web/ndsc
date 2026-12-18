export interface LeadershipProfile {
  id: string;
  roleTitle: 'Head of Department (HOD)' | 'Faculty Coordinator' | string;
  fullName: string;
  designation: string;
  department: string;
  phoneNumber?: string;
  email?: string;
  bio?: string;
  photoUrl?: string;
  displayOrder?: number;
  status?: TeamPublishStatus;
  isPlaceholder: boolean;
  source?: 'demo' | 'live';
  updatedAt?: string;
}

export type TeamGroupName =
  | 'Core Leadership'
  | 'Operations & Tech'
  | 'Finance & Outreach'
  | 'Media & Content'
  | 'Creative & Production';

export type TeamPublishStatus = 'published' | 'draft' | 'inactive';

export interface CommunityMemberProfile {
  id: string;
  linkedMemberId?: string;
  fullName: string;
  position: string;
  teamGroup?: TeamGroupName;
  department?: string;
  rollNumber?: string;
  phoneNumber?: string;
  bio?: string;
  photoUrl?: string;
  linkedInUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  designationOrder?: number;
  status?: TeamPublishStatus;
  createdAt?: string;
  updatedAt?: string;
  isPlaceholder: boolean;
  source?: 'demo' | 'live';
}

export interface TeamChangeRequest {
  id: string;
  requestType: 'role_change' | 'profile_update';
  memberId: string;
  teamRecordId?: string;
  submittedByName: string;
  submittedByEmail: string;
  currentInfo: {
    fullName?: string;
    position?: string;
    teamGroup?: TeamGroupName | string;
    bio?: string;
  };
  requestedInfo: {
    fullName?: string;
    position?: string;
    teamGroup?: TeamGroupName | string;
    bio?: string;
    reason?: string;
  };
  status: 'pending' | 'approved' | 'rejected';
  adminRemarks?: string;
  reviewedAt?: string;
  source: 'demo' | 'live';
  createdAt: string;
}

export type PublishStatus = 'draft' | 'published';
export type RegistrationState = 'open' | 'closed' | 'full';

export interface EventRecord {
  id: string;
  title: string;
  imageUrl: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  registrationDeadline?: string;
  registrationFee: string;
  paymentQrUrl: string;
  description: string;
  registrationStatus: RegistrationState;
  status: PublishStatus;
  deletedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface EventInput {
  title: string;
  imageUrl: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  registrationDeadline?: string;
  registrationFee: string;
  paymentQrUrl: string;
  description: string;
  registrationStatus: RegistrationState;
  status: PublishStatus;
}

export type YearOfStudy =
  | '1st Year'
  | '2nd Year'
  | '3rd Year'
  | '4th Year'
  | 'Other';

export type RegistrationSource = 'demo' | 'live';

export interface RegistrationFormValues {
  fullName: string;
  phoneNumber: string;
  email: string;
  institution: string;
  yearOfStudy: YearOfStudy;
  rollNumber: string;
  domain: string;
  paymentAmount?: string;
  paymentScreenshotUrl?: string;
  paymentScreenshotFile?: File | null;
}

export interface EventRegistrationRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  userId?: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  institution: string;
  yearOfStudy: YearOfStudy;
  rollNumber: string;
  domain: string;
  paymentAmount: string;
  paymentScreenshotUrl: string;
  status: 'registered' | 'cancelled';
  source: RegistrationSource;
  createdAt: string;
}

export interface WorkshopRecord {
  id: string;
  title: string;
  coverImageUrl: string;
  workshopDate: string;
  workshopTime: string;
  venueOrMeeting: string;
  registrationDeadline?: string;
  registrationFee: string;
  paymentQrUrl: string;
  description: string;
  speakerInfo: string;
  registrationStatus: RegistrationState;
  status: PublishStatus;
  deletedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkshopInput {
  title: string;
  coverImageUrl: string;
  workshopDate: string;
  workshopTime: string;
  venueOrMeeting: string;
  registrationDeadline?: string;
  registrationFee: string;
  paymentQrUrl: string;
  description: string;
  speakerInfo: string;
  registrationStatus: RegistrationState;
  status: PublishStatus;
}

export interface WorkshopRegistrationRecord {
  id: string;
  workshopId: string;
  workshopTitle: string;
  userId?: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  institution: string;
  yearOfStudy: YearOfStudy;
  rollNumber: string;
  domain: string;
  paymentAmount: string;
  paymentScreenshotUrl: string;
  status: 'registered' | 'cancelled';
  source: RegistrationSource;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  dateLabel: string;
  category: string;
  summary: string;
}

export type AchievementCategory =
  | 'Award'
  | 'Certificate'
  | 'Competition'
  | 'Hackathon'
  | 'Publication'
  | 'Recognition'
  | 'Other';

export interface MemberAchievement {
  id: string;
  memberId: string;
  title: string;
  category: AchievementCategory;
  issuingOrganization: string;
  dateReceived: string;
  description: string;
  proofUrl?: string;
  proofName?: string;
  verified: boolean;
  verifiedBy?: string;
  source: 'demo' | 'live';
  createdAt: string;
  updatedAt?: string;
}

export type ProjectStatus = 'Planning' | 'In Progress' | 'Completed';

export interface MemberProject {
  id: string;
  memberId: string;
  title: string;
  description: string;
  category: string;
  techStack: string[];
  imageUrl?: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  startDate?: string;
  completionDate?: string;
  status: ProjectStatus;
  teamMembers?: string;
  source: 'demo' | 'live';
  createdAt: string;
  updatedAt?: string;
}

export type SkillCategory =
  | 'Programming Languages'
  | 'Web Development'
  | 'Data Science'
  | 'Artificial Intelligence / Machine Learning'
  | 'Databases'
  | 'Cloud and DevOps'
  | 'Tools and Technologies'
  | 'Soft Skills';

export type SkillProficiency = 'Beginner' | 'Intermediate' | 'Advanced';

export interface MemberSkill {
  id: string;
  memberId: string;
  name: string;
  category: SkillCategory;
  proficiency: SkillProficiency;
  source: 'demo' | 'live';
  createdAt: string;
  updatedAt?: string;
}

export interface MemberActivityItem {
  id: string;
  memberId: string;
  type: 'profile' | 'achievement' | 'project' | 'skill' | 'registration';
  actionLabel: string;
  detail: string;
  createdAt: string;
}

export interface IssuedCertificateRecord {
  id: string;
  memberId?: string;
  memberEmail?: string;
  title: string;
  issueDate: string;
  programTitle: string;
  fileUrl?: string;
  source: 'demo' | 'live';
}
