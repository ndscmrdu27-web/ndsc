import type {
  AnnouncementItem,
  CommunityMemberProfile,
  LeadershipProfile,
} from '../types/community';

/**
 * Editable community data placeholders for Team and Member Notices.
 * Events and Workshops are managed strictly via eventsService and workshopsService.
 */
export const leadershipFaculty: LeadershipProfile[] = [
  {
    id: 'hod-placeholder',
    roleTitle: 'Head of Department (HOD)',
    fullName: 'HOD Name (Placeholder)',
    designation: 'Professor & Head of Department',
    department: 'Department of Data Science',
    isPlaceholder: true,
  },
  {
    id: 'faculty-coord-placeholder',
    roleTitle: 'Faculty Coordinator',
    fullName: 'Faculty Coordinator Name (Placeholder)',
    designation: 'Faculty Coordinator — NDSC',
    department: 'Department of Data Science',
    isPlaceholder: true,
  },
];

export const communityCoreMembers: CommunityMemberProfile[] = [
  {
    id: 'core-president',
    fullName: 'Member Name (Placeholder)',
    position: 'President',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-vice-president',
    fullName: 'Member Name (Placeholder)',
    position: 'Vice President',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-general-secretary',
    fullName: 'Member Name (Placeholder)',
    position: 'General Secretary',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-executive-head',
    fullName: 'Member Name (Placeholder)',
    position: 'Executive Head',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-technical-lead',
    fullName: 'Member Name (Placeholder)',
    position: 'Technical Lead',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-treasurer',
    fullName: 'Member Name (Placeholder)',
    position: 'Treasurer',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-pr-lead',
    fullName: 'Member Name (Placeholder)',
    position: 'PR (Promotions Team) Lead',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-sponsor-coordinator',
    fullName: 'Member Name (Placeholder)',
    position: 'Sponsor Coordinator',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-social-media-manager',
    fullName: 'Member Name (Placeholder)',
    position: 'Social Media Manager',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-content-creators',
    fullName: 'Member Name (Placeholder)',
    position: 'Content Creators',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-editor',
    fullName: 'Member Name (Placeholder)',
    position: 'Editor',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-designer',
    fullName: 'Member Name (Placeholder)',
    position: 'Designer',
    linkedInUrl: '',
    isPlaceholder: true,
  },
  {
    id: 'core-photography-videography',
    fullName: 'Member Name (Placeholder)',
    position: 'Photography & Videography',
    linkedInUrl: '',
    isPlaceholder: true,
  },
];

export const memberAnnouncements: AnnouncementItem[] = [
  {
    id: 'ann-1',
    title: 'Connect NDSC Backend for Live Announcements',
    dateLabel: 'System Notice',
    category: 'Platform',
    summary:
      'Live community notices will load from your configured backend database once connected.',
  },
];
