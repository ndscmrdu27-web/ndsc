import {
  MISSING_BACKEND_CONFIG_MESSAGE,
  supabase,
} from '../lib/supabaseClient';
import { isValidUuid, uploadMemberFileToStorage } from '../lib/storageUpload';
import type {
  AchievementCategory,
  IssuedCertificateRecord,
  MemberAchievement,
  MemberActivityItem,
  MemberProject,
  MemberSkill,
  ProjectStatus,
  SkillCategory,
  SkillProficiency,
} from '../types/community';

export interface PublicMemberPortfolio {
  teamMember: {
    id: string;
    linkedMemberId: string | null;
    fullName: string;
    position: string;
    teamGroup: string;
    department: string;
    rollNumber: string;
    phoneNumber: string;
    bio: string;
    photoUrl: string;
    linkedInUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    designationOrder: number;
  };
  profile: {
    id: string;
    email: string;
    fullName: string;
    phone: string;
    studentId: string;
    institution: string;
    department: string;
    degreeCourse: string;
    academicYear: string;
    graduationYear: string;
    section: string;
    location: string;
    careerInterests: string;
    areasOfInterest: string;
    linkedInUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    bio: string;
    avatarUrl: string;
  } | null;
  achievements: MemberAchievement[];
  projects: MemberProject[];
  skills: MemberSkill[];
  certificates: IssuedCertificateRecord[];
}

interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  message?: string;
}

function mapAchievementRow(row: Record<string, unknown>): MemberAchievement {
  return {
    id: String(row.id),
    memberId: String(row.member_id),
    title: String(row.title ?? ''),
    category: (String(row.category ?? 'Other') as AchievementCategory),
    issuingOrganization: String(row.issuing_organization ?? ''),
    dateReceived: String(row.date_received ?? ''),
    description: String(row.description ?? ''),
    proofUrl: row.proof_url ? String(row.proof_url) : undefined,
    proofName: row.proof_name ? String(row.proof_name) : undefined,
    verified: Boolean(row.verified),
    verifiedBy: row.verified_by ? String(row.verified_by) : undefined,
    source: 'live',
    createdAt: String(row.created_at ?? ''),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapProjectRow(row: Record<string, unknown>): MemberProject {
  const stackRaw = row.tech_stack;
  const techStack = Array.isArray(stackRaw)
    ? stackRaw.map((s) => String(s))
    : [];
  return {
    id: String(row.id),
    memberId: String(row.member_id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    category: String(row.category ?? 'Data Science'),
    techStack,
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    githubUrl: row.github_url ? String(row.github_url) : undefined,
    liveDemoUrl: row.live_demo_url ? String(row.live_demo_url) : undefined,
    startDate: row.start_date ? String(row.start_date) : undefined,
    completionDate: row.completion_date ? String(row.completion_date) : undefined,
    status: (String(row.status ?? 'In Progress') as ProjectStatus),
    teamMembers: row.team_members ? String(row.team_members) : undefined,
    source: 'live',
    createdAt: String(row.created_at ?? ''),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapSkillRow(row: Record<string, unknown>): MemberSkill {
  return {
    id: String(row.id),
    memberId: String(row.member_id),
    name: String(row.name ?? ''),
    category: (String(row.category ?? 'Data Science') as SkillCategory),
    proficiency: (String(row.proficiency ?? 'Intermediate') as SkillProficiency),
    source: 'live',
    createdAt: String(row.created_at ?? ''),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export const memberPortalService = {
  async uploadPortfolioFile(
    memberId: string,
    file: File,
    folder: 'achievements' | 'projects',
    options: { allowPdf?: boolean; maxMb?: number } = {}
  ) {
    return uploadMemberFileToStorage(memberId, file, folder, options);
  },

  async recordMemberActivity(
    memberId: string,
    type: MemberActivityItem['type'],
    actionLabel: string,
    detail: string
  ): Promise<void> {
    if (!supabase || !memberId) return;
    await supabase.from('member_activities').insert({
      member_id: memberId,
      activity_type: type,
      action_label: actionLabel,
      detail,
    });
  },

  async listActivities(memberId: string): Promise<MemberActivityItem[]> {
    if (!supabase || !memberId) return [];
    const { data, error } = await supabase
      .from('member_activities')
      .select('id, member_id, activity_type, action_label, detail, created_at')
      .eq('member_id', memberId)
      .order('created_at', { ascending: false })
      .limit(15);

    if (error || !data) return [];
    return data.map((r) => ({
      id: String(r.id),
      memberId: String(r.member_id),
      type: (String(r.activity_type) as MemberActivityItem['type']),
      actionLabel: String(r.action_label),
      detail: String(r.detail ?? ''),
      createdAt: String(r.created_at),
    }));
  },

  // --- Achievements ---
  async listAchievements(memberId: string): Promise<MemberAchievement[]> {
    if (!supabase || !memberId) return [];
    const { data, error } = await supabase
      .from('member_achievements')
      .select('*')
      .eq('member_id', memberId)
      .order('date_received', { ascending: false });

    if (error || !data) return [];
    return data.map((r) => mapAchievementRow(r as Record<string, unknown>));
  },

  async saveAchievement(
    memberId: string,
    input: {
      id?: string;
      title: string;
      category: AchievementCategory;
      issuingOrganization: string;
      dateReceived: string;
      description: string;
      proofUrl?: string;
      proofName?: string;
    }
  ): Promise<ActionResult<MemberAchievement>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const payload = {
      member_id: memberId,
      title: input.title.trim(),
      category: input.category,
      issuing_organization: input.issuingOrganization.trim(),
      date_received: input.dateReceived,
      description: input.description.trim(),
      proof_url: input.proofUrl?.trim() ?? '',
      proof_name: input.proofName?.trim() ?? '',
    };

    const query = input.id
      ? supabase
          .from('member_achievements')
          .update(payload)
          .eq('id', input.id)
          .eq('member_id', memberId)
      : supabase.from('member_achievements').insert(payload);

    const { data, error } = await query.select('*').single();
    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to save achievement.' };
    }

    await this.recordMemberActivity(
      memberId,
      'achievement',
      input.id ? 'Updated achievement' : 'Added achievement',
      payload.title
    );

    return {
      ok: true,
      data: mapAchievementRow(data as Record<string, unknown>),
      message: input.id ? 'Achievement updated.' : 'Achievement added.',
    };
  },

  async deleteAchievement(memberId: string, id: string): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('member_achievements')
      .delete()
      .eq('id', id)
      .eq('member_id', memberId);

    if (error) return { ok: false, error: error.message };
    return { ok: true, message: 'Achievement removed.' };
  },

  // --- Projects ---
  async listProjects(memberId: string): Promise<MemberProject[]> {
    if (!supabase || !memberId) return [];
    const { data, error } = await supabase
      .from('member_projects')
      .select('*')
      .eq('member_id', memberId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((r) => mapProjectRow(r as Record<string, unknown>));
  },

  async saveProject(
    memberId: string,
    input: {
      id?: string;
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
    }
  ): Promise<ActionResult<MemberProject>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const payload = {
      member_id: memberId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category.trim(),
      tech_stack: input.techStack.map((s) => s.trim()).filter(Boolean),
      image_url: input.imageUrl?.trim() ?? '',
      github_url: input.githubUrl?.trim() ?? '',
      live_demo_url: input.liveDemoUrl?.trim() ?? '',
      start_date: input.startDate ?? '',
      completion_date: input.completionDate ?? '',
      status: input.status,
      team_members: input.teamMembers?.trim() ?? '',
    };

    const query = input.id
      ? supabase
          .from('member_projects')
          .update(payload)
          .eq('id', input.id)
          .eq('member_id', memberId)
      : supabase.from('member_projects').insert(payload);

    const { data, error } = await query.select('*').single();
    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to save project.' };
    }

    await this.recordMemberActivity(
      memberId,
      'project',
      input.id ? 'Updated project' : 'Added project',
      payload.title
    );

    return {
      ok: true,
      data: mapProjectRow(data as Record<string, unknown>),
      message: input.id ? 'Project updated.' : 'Project added.',
    };
  },

  async deleteProject(memberId: string, id: string): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('member_projects')
      .delete()
      .eq('id', id)
      .eq('member_id', memberId);

    if (error) return { ok: false, error: error.message };
    return { ok: true, message: 'Project deleted.' };
  },

  // --- Skills ---
  async listSkills(memberId: string): Promise<MemberSkill[]> {
    if (!supabase || !memberId) return [];
    const { data, error } = await supabase
      .from('member_skills')
      .select('*')
      .eq('member_id', memberId)
      .order('category', { ascending: true })
      .order('name', { ascending: true });

    if (error || !data) return [];
    return data.map((r) => mapSkillRow(r as Record<string, unknown>));
  },

  async saveSkill(
    memberId: string,
    input: {
      id?: string;
      name: string;
      category: SkillCategory;
      proficiency: SkillProficiency;
    }
  ): Promise<ActionResult<MemberSkill>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const payload = {
      member_id: memberId,
      name: input.name.trim(),
      category: input.category,
      proficiency: input.proficiency,
    };

    const query = input.id
      ? supabase
          .from('member_skills')
          .update(payload)
          .eq('id', input.id)
          .eq('member_id', memberId)
      : supabase.from('member_skills').insert(payload);

    const { data, error } = await query.select('*').single();
    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to save skill.' };
    }

    await this.recordMemberActivity(
      memberId,
      'skill',
      input.id ? 'Updated skill' : 'Added skill',
      `${payload.name} (${payload.proficiency})`
    );

    return {
      ok: true,
      data: mapSkillRow(data as Record<string, unknown>),
      message: input.id ? 'Skill updated.' : 'Skill added.',
    };
  },

  async deleteSkill(memberId: string, id: string): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('member_skills')
      .delete()
      .eq('id', id)
      .eq('member_id', memberId);

    if (error) return { ok: false, error: error.message };
    return { ok: true, message: 'Skill removed.' };
  },

  // --- Official Issued Certificates ---
  async listIssuedCertificates(
    memberId: string,
    memberEmail: string
  ): Promise<IssuedCertificateRecord[]> {
    if (!supabase || !memberId) return [];
    const { data, error } = await supabase
      .from('issued_certificates')
      .select('id, member_id, member_email, title, program_title, issue_date, file_url')
      .order('issue_date', { ascending: false });

    if (error || !data) return [];
    const normalizedEmail = memberEmail.trim().toLowerCase();
    return data
      .filter(
        (c) =>
          c.member_id === memberId ||
          (c.member_email &&
            String(c.member_email).toLowerCase() === normalizedEmail)
      )
      .map((c) => ({
        id: String(c.id),
        memberId: c.member_id ? String(c.member_id) : undefined,
        memberEmail: c.member_email ? String(c.member_email) : undefined,
        title: String(c.title),
        programTitle: String(c.program_title),
        issueDate: String(c.issue_date),
        fileUrl: c.file_url ? String(c.file_url) : undefined,
        source: 'live',
      }));
  },

  async getPublicMemberPortfolio(
    teamMemberId: string
  ): Promise<{ ok: boolean; data?: PublicMemberPortfolio; error?: string }> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }
    if (!isValidUuid(teamMemberId)) {
      return { ok: false, error: 'Member profile not found.' };
    }

    const { data, error } = await supabase.rpc('get_public_member_portfolio', {
      p_team_member_id: teamMemberId,
    });

    if (error) {
      return { ok: false, error: error.message };
    }
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'This team member profile is unavailable.' };
    }

    const payload = data as Record<string, unknown>;
    const rawTeam = (payload.teamMember ?? {}) as Record<string, unknown>;
    const rawProfile = (payload.profile ?? null) as Record<string, unknown> | null;
    const rawAchievements = Array.isArray(payload.achievements)
      ? (payload.achievements as Record<string, unknown>[])
      : [];
    const rawProjects = Array.isArray(payload.projects)
      ? (payload.projects as Record<string, unknown>[])
      : [];
    const rawSkills = Array.isArray(payload.skills)
      ? (payload.skills as Record<string, unknown>[])
      : [];
    const rawCerts = Array.isArray(payload.certificates)
      ? (payload.certificates as Record<string, unknown>[])
      : [];

    return {
      ok: true,
      data: {
        teamMember: {
          id: String(rawTeam.id ?? teamMemberId),
          linkedMemberId: rawTeam.linkedMemberId ? String(rawTeam.linkedMemberId) : null,
          fullName: String(rawTeam.fullName ?? ''),
          position: String(rawTeam.position ?? ''),
          teamGroup: String(rawTeam.teamGroup ?? ''),
          department: String(rawTeam.department ?? ''),
          rollNumber: String(rawTeam.rollNumber ?? ''),
          phoneNumber: String(rawTeam.phoneNumber ?? ''),
          bio: String(rawTeam.bio ?? ''),
          photoUrl: String(rawTeam.photoUrl ?? ''),
          linkedInUrl: String(rawTeam.linkedInUrl ?? ''),
          githubUrl: String(rawTeam.githubUrl ?? ''),
          portfolioUrl: String(rawTeam.portfolioUrl ?? ''),
          designationOrder: Number(rawTeam.designationOrder ?? 0),
        },
        profile: rawProfile
          ? {
              id: String(rawProfile.id ?? ''),
              email: String(rawProfile.email ?? ''),
              fullName: String(rawProfile.fullName ?? ''),
              phone: String(rawProfile.phone ?? ''),
              studentId: String(rawProfile.studentId ?? ''),
              institution: String(rawProfile.institution ?? ''),
              department: String(rawProfile.department ?? ''),
              degreeCourse: String(rawProfile.degreeCourse ?? ''),
              academicYear: String(rawProfile.academicYear ?? ''),
              graduationYear: String(rawProfile.graduationYear ?? ''),
              section: String(rawProfile.section ?? ''),
              location: String(rawProfile.location ?? ''),
              careerInterests: String(rawProfile.careerInterests ?? ''),
              areasOfInterest: String(rawProfile.areasOfInterest ?? ''),
              linkedInUrl: String(rawProfile.linkedInUrl ?? ''),
              githubUrl: String(rawProfile.githubUrl ?? ''),
              portfolioUrl: String(rawProfile.portfolioUrl ?? ''),
              bio: String(rawProfile.bio ?? ''),
              avatarUrl: String(rawProfile.avatarUrl ?? ''),
            }
          : null,
        achievements: rawAchievements.map(mapAchievementRow),
        projects: rawProjects.map(mapProjectRow),
        skills: rawSkills.map((row) => ({
          id: String(row.id),
          memberId: String(row.member_id ?? ''),
          name: String(row.name ?? ''),
          category: (String(row.category ?? 'Data Science') as SkillCategory),
          proficiency: (String(row.proficiency ?? 'Intermediate') as SkillProficiency),
          source: 'live',
          createdAt: String(row.created_at ?? ''),
        })),
        certificates: rawCerts.map((c) => ({
          id: String(c.id),
          memberId: c.member_id ? String(c.member_id) : undefined,
          title: String(c.title ?? ''),
          programTitle: String(c.program_title ?? ''),
          issueDate: String(c.issue_date ?? ''),
          fileUrl: c.file_url ? String(c.file_url) : undefined,
          source: 'live',
        })),
      },
    };
  },
};
