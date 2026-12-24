import { MISSING_BACKEND_CONFIG_MESSAGE, supabase } from '../lib/supabaseClient';
import { publishSyncTopic } from '../lib/syncBus';
import type { UserRole } from '../types/auth';
import type {
  AnnouncementItem,
  IssuedCertificateRecord,
  PublishStatus,
} from '../types/community';

export interface AnnouncementRecord extends AnnouncementItem {
  status: PublishStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminMemberRecord {
  id: string;
  fullName: string;
  email: string;
  studentId: string;
  institution: string;
  department: string;
  academicYear: string;
  phone: string;
  role: UserRole;
  createdAt: string;
}

export interface AdminSummary {
  eventsCount: number;
  publishedEventsCount: number;
  workshopsCount: number;
  publishedWorkshopsCount: number;
  teamCount: number;
  publishedTeamCount: number;
  leadershipCount: number;
  albumCount: number;
  publishedAlbumCount: number;
  announcementsCount: number;
  publishedAnnouncementsCount: number;
  membersCount: number;
  eventRegistrationsCount: number;
  workshopRegistrationsCount: number;
}

interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  message?: string;
}

function mapAnnouncement(row: Record<string, unknown>): AnnouncementRecord {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    category: String(row.category ?? 'Notice'),
    dateLabel: String(row.date_label ?? ''),
    summary: String(row.summary ?? ''),
    status: row.status === 'draft' ? 'draft' : 'published',
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapMember(row: Record<string, unknown>): AdminMemberRecord {
  return {
    id: String(row.id),
    fullName: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    studentId: String(row.student_id ?? ''),
    institution: String(row.institution ?? ''),
    department: String(row.department ?? ''),
    academicYear: String(row.academic_year ?? ''),
    phone: String(row.phone ?? ''),
    role: row.role === 'admin' ? 'admin' : 'member',
    createdAt: String(row.created_at ?? ''),
  };
}

export const adminService = {
  async getSummary(): Promise<{ ok: boolean; data?: AdminSummary; error?: string }> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const [
      eventsRes,
      workshopsRes,
      teamRes,
      facultyRes,
      albumRes,
      annRes,
      membersRes,
      evtRegRes,
      wsRegRes,
    ] = await Promise.all([
      supabase.from('events').select('id, status').is('deleted_at', null),
      supabase.from('workshops').select('id, status').is('deleted_at', null),
      supabase.from('team_members').select('id, status'),
      supabase.from('leadership_faculty').select('id, status'),
      supabase.from('album_photos').select('id, status'),
      supabase.from('announcements').select('id, status'),
      supabase.from('member_profiles').select('id', { count: 'exact', head: true }),
      supabase.from('event_registrations').select('id', { count: 'exact', head: true }),
      supabase.from('workshop_registrations').select('id', { count: 'exact', head: true }),
    ]);

    const events = eventsRes.data ?? [];
    const workshops = workshopsRes.data ?? [];
    const team = teamRes.data ?? [];
    const faculty = facultyRes.data ?? [];
    const album = albumRes.data ?? [];
    const anns = annRes.data ?? [];

    return {
      ok: true,
      data: {
        eventsCount: events.length,
        publishedEventsCount: events.filter((e) => e.status === 'published').length,
        workshopsCount: workshops.length,
        publishedWorkshopsCount: workshops.filter((w) => w.status === 'published').length,
        teamCount: team.length,
        publishedTeamCount: team.filter((t) => t.status === 'published').length,
        leadershipCount: faculty.length,
        albumCount: album.length,
        publishedAlbumCount: album.filter((p) => p.status === 'published').length,
        announcementsCount: anns.length,
        publishedAnnouncementsCount: anns.filter((a) => a.status === 'published').length,
        membersCount: membersRes.count ?? 0,
        eventRegistrationsCount: evtRegRes.count ?? 0,
        workshopRegistrationsCount: wsRegRes.count ?? 0,
      },
    };
  },

  // --- Member Directory & Role Management ---
  async listMembers(): Promise<{
    ok: boolean;
    items: AdminMemberRecord[];
    error?: string;
  }> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('member_profiles')
      .select(
        'id, full_name, email, student_id, institution, department, academic_year, phone, role, created_at'
      )
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((r) => mapMember(r as Record<string, unknown>)),
    };
  },

  async updateMemberAdmin(
    id: string,
    input: {
      fullName: string;
      studentId: string;
      department: string;
      academicYear: string;
      role: UserRole;
    }
  ): Promise<ActionResult<AdminMemberRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('member_profiles')
      .update({
        full_name: input.fullName.trim(),
        student_id: input.studentId.trim(),
        department: input.department.trim(),
        academic_year: input.academicYear.trim(),
        role: input.role,
      })
      .eq('id', id)
      .select(
        'id, full_name, email, student_id, institution, department, academic_year, phone, role, created_at'
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to update member.' };
    }

    publishSyncTopic('all');
    return {
      ok: true,
      data: mapMember(data as Record<string, unknown>),
      message: 'Member account updated in Supabase.',
    };
  },

  // --- Announcements ---
  async listAnnouncementsAdmin(): Promise<{
    ok: boolean;
    items: AnnouncementRecord[];
    error?: string;
  }> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('announcements')
      .select('id, title, category, date_label, summary, status, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (error) return { ok: false, items: [], error: error.message };
    return {
      ok: true,
      items: (data ?? []).map((r) => mapAnnouncement(r as Record<string, unknown>)),
    };
  },

  async listPublishedAnnouncements(): Promise<{
    ok: boolean;
    items: AnnouncementRecord[];
    error?: string;
  }> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('announcements')
      .select('id, title, category, date_label, summary, status, created_at, updated_at')
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (error) return { ok: false, items: [], error: error.message };
    return {
      ok: true,
      items: (data ?? []).map((r) => mapAnnouncement(r as Record<string, unknown>)),
    };
  },

  async saveAnnouncement(input: {
    id?: string;
    title: string;
    category: string;
    dateLabel: string;
    summary: string;
    status: PublishStatus;
  }): Promise<ActionResult<AnnouncementRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const payload = {
      title: input.title.trim(),
      category: input.category.trim() || 'Notice',
      date_label: input.dateLabel.trim() || 'Recent',
      summary: input.summary.trim(),
      status: input.status,
    };

    const query = input.id
      ? supabase.from('announcements').update(payload).eq('id', input.id)
      : supabase.from('announcements').insert(payload);

    const { data, error } = await query
      .select('id, title, category, date_label, summary, status, created_at, updated_at')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to save announcement.' };
    }

    publishSyncTopic('announcements');
    return {
      ok: true,
      data: mapAnnouncement(data as Record<string, unknown>),
      message: input.id ? 'Announcement updated.' : 'Announcement published.',
    };
  },

  async toggleAnnouncementStatus(
    id: string,
    currentStatus: PublishStatus
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const nextStatus: PublishStatus =
      currentStatus === 'published' ? 'draft' : 'published';

    const { error } = await supabase
      .from('announcements')
      .update({ status: nextStatus })
      .eq('id', id);

    if (error) return { ok: false, error: error.message };
    publishSyncTopic('announcements');
    return { ok: true, message: `Announcement marked ${nextStatus}.` };
  },

  async deleteAnnouncement(id: string): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    publishSyncTopic('announcements');
    return { ok: true, message: 'Announcement deleted.' };
  },

  // --- Issued Certificates ---
  async issueCertificate(input: {
    memberId?: string;
    memberEmail: string;
    title: string;
    programTitle: string;
    issueDate: string;
    fileUrl?: string;
    issuedBy: string;
  }): Promise<ActionResult<IssuedCertificateRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('issued_certificates')
      .insert({
        member_id: input.memberId || null,
        member_email: input.memberEmail.trim(),
        title: input.title.trim(),
        program_title: input.programTitle.trim(),
        issue_date: input.issueDate,
        file_url: input.fileUrl?.trim() ?? '',
        issued_by: input.issuedBy,
      })
      .select('id, member_id, member_email, title, program_title, issue_date, file_url')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to issue certificate.' };
    }

    return {
      ok: true,
      data: {
        id: String(data.id),
        memberId: data.member_id ? String(data.member_id) : undefined,
        memberEmail: data.member_email ? String(data.member_email) : undefined,
        title: String(data.title),
        programTitle: String(data.program_title),
        issueDate: String(data.issue_date),
        fileUrl: data.file_url ? String(data.file_url) : undefined,
        source: 'live',
      },
      message: 'Official NDSC certificate issued.',
    };
  },
};
