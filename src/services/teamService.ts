import {
  MISSING_BACKEND_CONFIG_MESSAGE,
  supabase,
} from '../lib/supabaseClient';
import { isValidUuid, uploadImageDataUrlIfNeeded } from '../lib/storageUpload';
import { publishSyncTopic } from '../lib/syncBus';
import type {
  CommunityMemberProfile,
  TeamChangeRequest,
  TeamGroupName,
  TeamPublishStatus,
} from '../types/community';

const LEGACY_TEAM_STORAGE_KEY = 'ndsc_demo_admin_team';

export const OFFICIAL_TEAM_GROUPS: TeamGroupName[] = [
  'Core Leadership',
  'Operations & Tech',
  'Finance & Outreach',
  'Media & Content',
  'Creative & Production',
];

export const OFFICIAL_ROLE_GROUP_MAP: Record<string, TeamGroupName> = {
  President: 'Core Leadership',
  'Vice President': 'Core Leadership',
  'General Secretary': 'Operations & Tech',
  'Executive Head': 'Operations & Tech',
  'Technical Lead': 'Operations & Tech',
  Treasurer: 'Finance & Outreach',
  'PR (Promotions Team) Lead': 'Finance & Outreach',
  'Sponsor Coordinator': 'Finance & Outreach',
  'Social Media Manager': 'Media & Content',
  'Content Creators': 'Media & Content',
  Editor: 'Media & Content',
  Designer: 'Creative & Production',
  'Photography & Videography': 'Creative & Production',
};

export interface TeamMemberSaveInput {
  id?: string;
  linkedMemberId?: string;
  fullName: string;
  photoUrl?: string;
  position: string;
  teamGroup: TeamGroupName;
  department?: string;
  rollNumber?: string;
  phoneNumber?: string;
  bio?: string;
  linkedInUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  designationOrder: number;
  status: TeamPublishStatus;
}

interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  message?: string;
}

const TEAM_SELECT_COLS =
  'id, linked_member_id, full_name, position, team_group, department, roll_number, phone_number, bio, photo_url, linkedin_url, github_url, portfolio_url, designation_order, status, created_at, updated_at';

function mapTeamRow(row: Record<string, unknown>): CommunityMemberProfile {
  const fullName = String(row.full_name ?? '');
  return {
    id: String(row.id),
    linkedMemberId: row.linked_member_id ? String(row.linked_member_id) : undefined,
    fullName,
    position: String(row.position ?? ''),
    teamGroup: (row.team_group as TeamGroupName) || undefined,
    department: row.department ? String(row.department) : '',
    rollNumber: row.roll_number ? String(row.roll_number) : '',
    phoneNumber: row.phone_number ? String(row.phone_number) : '',
    bio: row.bio ? String(row.bio) : '',
    photoUrl: row.photo_url ? String(row.photo_url) : '',
    linkedInUrl: row.linkedin_url ? String(row.linkedin_url) : '',
    githubUrl: row.github_url ? String(row.github_url) : '',
    portfolioUrl: row.portfolio_url ? String(row.portfolio_url) : '',
    designationOrder:
      typeof row.designation_order === 'number' ? row.designation_order : 99,
    status:
      row.status === 'draft' || row.status === 'inactive'
        ? row.status
        : 'published',
    isPlaceholder:
      fullName.toLowerCase().includes('placeholder') && !row.linked_member_id,
    source: 'live',
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapRequestRow(row: Record<string, unknown>): TeamChangeRequest {
  return {
    id: String(row.id),
    requestType:
      row.request_type === 'profile_update' ? 'profile_update' : 'role_change',
    memberId: String(row.member_id ?? ''),
    teamRecordId: row.team_record_id ? String(row.team_record_id) : undefined,
    submittedByName: String(row.submitted_by_name ?? ''),
    submittedByEmail: String(row.submitted_by_email ?? ''),
    currentInfo: (row.current_info as TeamChangeRequest['currentInfo']) ?? {},
    requestedInfo:
      (row.requested_info as TeamChangeRequest['requestedInfo']) ?? {},
    status:
      row.status === 'approved' || row.status === 'rejected'
        ? row.status
        : 'pending',
    adminRemarks: row.admin_remarks ? String(row.admin_remarks) : undefined,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : undefined,
    source: 'live',
    createdAt: String(row.created_at ?? ''),
  };
}

async function normalizeSupabaseOrdering(
  priorityId: string,
  desiredOrder: number
): Promise<string | null> {
  if (!supabase) return MISSING_BACKEND_CONFIG_MESSAGE;
  const { data, error } = await supabase
    .from('team_members')
    .select('id, designation_order')
    .order('designation_order', { ascending: true });

  if (error || !data) return error?.message ?? 'Failed to reorder team list.';

  const target = data.find((r) => String(r.id) === priorityId);
  if (!target) return null;

  const others = data.filter((r) => String(r.id) !== priorityId);
  const clampedIdx = Math.max(
    0,
    Math.min(others.length, Math.round(desiredOrder) - 1)
  );
  others.splice(clampedIdx, 0, target);

  for (let i = 0; i < others.length; i++) {
    const nextOrder = i + 1;
    if (others[i].designation_order !== nextOrder) {
      const { error: upErr } = await supabase
        .from('team_members')
        .update({ designation_order: nextOrder })
        .eq('id', others[i].id);
      if (upErr) return upErr.message;
    }
  }
  return null;
}

export const teamService = {
  async listPublishedTeamMembers(): Promise<{
    ok: boolean;
    items: CommunityMemberProfile[];
    error?: string;
  }> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('team_members')
      .select(TEAM_SELECT_COLS)
      .eq('status', 'published')
      .order('designation_order', { ascending: true });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) => mapTeamRow(row as Record<string, unknown>)),
    };
  },

  async listAllTeamAdmin(): Promise<{
    ok: boolean;
    items: CommunityMemberProfile[];
    error?: string;
  }> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('team_members')
      .select(TEAM_SELECT_COLS)
      .order('designation_order', { ascending: true });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) => mapTeamRow(row as Record<string, unknown>)),
    };
  },

  async saveTeamMemberAdmin(
    input: TeamMemberSaveInput
  ): Promise<ActionResult<CommunityMemberProfile>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const cleanLinkedId = input.linkedMemberId?.trim() || undefined;
    if (cleanLinkedId && !isValidUuid(cleanLinkedId)) {
      return {
        ok: false,
        error: 'Linked Member Account ID must be a valid Supabase user UUID.',
      };
    }

    if (cleanLinkedId) {
      let dupQuery = supabase
        .from('team_members')
        .select('id')
        .eq('linked_member_id', cleanLinkedId);
      if (input.id) {
        dupQuery = dupQuery.neq('id', input.id);
      }
      const { data: dupRows } = await dupQuery;
      if (dupRows && dupRows.length > 0) {
        return {
          ok: false,
          error:
            'This member account ID is already linked to another team record.',
        };
      }
    }

    const uploadedPhoto = await uploadImageDataUrlIfNeeded(
      input.photoUrl,
      'team',
      input.position || input.fullName
    );
    if (!uploadedPhoto.ok) {
      return { ok: false, error: uploadedPhoto.error };
    }

    const cleanPosition = input.position.trim();
    const { data: allRows, error: listErr } = await supabase
      .from('team_members')
      .select(TEAM_SELECT_COLS)
      .order('designation_order', { ascending: true });

    if (listErr) {
      return { ok: false, error: listErr.message };
    }

    const existingList = (allRows ?? []).map((r) =>
      mapTeamRow(r as Record<string, unknown>)
    );
    const existing = input.id
      ? existingList.find((m) => m.id === input.id)
      : undefined;

    const posConflict = existingList.find(
      (m) =>
        m.position.trim().toLowerCase() === cleanPosition.toLowerCase() &&
        m.id !== existing?.id
    );

    if (
      posConflict &&
      (!posConflict.isPlaceholder || Boolean(posConflict.linkedMemberId))
    ) {
      return {
        ok: false,
        error: `The position "${cleanPosition}" is already assigned to ${posConflict.fullName}. Edit or remove that member first instead of creating a duplicate.`,
      };
    }

    const requestedOrder = Number.isFinite(input.designationOrder)
      ? Math.max(1, Math.round(input.designationOrder))
      : existing?.designationOrder ?? existingList.length + 1;

    let savedRecordId: string;

    if (posConflict && posConflict.isPlaceholder && !posConflict.linkedMemberId) {
      // Reuse existing open placeholder slot cleanly without duplicate rows
      if (existing) {
        const wasOfficial = Boolean(OFFICIAL_ROLE_GROUP_MAP[existing.position]);
        if (wasOfficial) {
          const { error: resetErr } = await supabase
            .from('team_members')
            .update({
              linked_member_id: null,
              full_name: 'Member Name (Placeholder)',
              photo_url: '',
              department: '',
              roll_number: '',
              phone_number: '',
              bio: '',
              linkedin_url: '',
              github_url: '',
              portfolio_url: '',
              updated_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
          if (resetErr) return { ok: false, error: resetErr.message };
        } else {
          const { error: delErr } = await supabase
            .from('team_members')
            .delete()
            .eq('id', existing.id);
          if (delErr) return { ok: false, error: delErr.message };
        }
      }

      const { data: updatedSlot, error: slotErr } = await supabase
        .from('team_members')
        .update({
          linked_member_id: cleanLinkedId ?? null,
          full_name: input.fullName.trim(),
          photo_url: uploadedPhoto.url,
          position: cleanPosition,
          team_group: input.teamGroup,
          department: input.department?.trim() ?? '',
          roll_number: input.rollNumber?.trim() ?? '',
          phone_number: input.phoneNumber?.trim() ?? '',
          bio: input.bio?.trim() ?? '',
          linkedin_url: input.linkedInUrl?.trim() ?? '',
          github_url: input.githubUrl?.trim() ?? '',
          portfolio_url: input.portfolioUrl?.trim() ?? '',
          status: input.status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', posConflict.id)
        .select('id')
        .single();

      if (slotErr || !updatedSlot) {
        return {
          ok: false,
          error: slotErr?.message ?? 'Failed to assign official team slot.',
        };
      }
      savedRecordId = String(updatedSlot.id);
    } else {
      const payload = {
        linked_member_id: cleanLinkedId ?? null,
        full_name: input.fullName.trim(),
        photo_url: uploadedPhoto.url,
        position: cleanPosition,
        team_group: input.teamGroup,
        department: input.department?.trim() ?? '',
        roll_number: input.rollNumber?.trim() ?? '',
        phone_number: input.phoneNumber?.trim() ?? '',
        bio: input.bio?.trim() ?? '',
        linkedin_url: input.linkedInUrl?.trim() ?? '',
        github_url: input.githubUrl?.trim() ?? '',
        portfolio_url: input.portfolioUrl?.trim() ?? '',
        designation_order: requestedOrder,
        status: input.status,
        updated_at: new Date().toISOString(),
      };

      const query = input.id
        ? supabase.from('team_members').update(payload).eq('id', input.id)
        : supabase.from('team_members').insert(payload);

      const { data, error } = await query.select('id').single();
      if (error || !data) {
        return { ok: false, error: error?.message ?? 'Failed to save team record.' };
      }
      savedRecordId = String(data.id);
    }

    const orderErr = await normalizeSupabaseOrdering(savedRecordId, requestedOrder);
    if (orderErr) {
      return { ok: false, error: orderErr };
    }

    const { data: finalRow } = await supabase
      .from('team_members')
      .select(TEAM_SELECT_COLS)
      .eq('id', savedRecordId)
      .single();

    publishSyncTopic('team');
    return {
      ok: true,
      data: finalRow
        ? mapTeamRow(finalRow as Record<string, unknown>)
        : undefined,
      message: input.id ? 'Team member updated.' : 'Team member added.',
    };
  },

  async reorderTeamMemberAdmin(
    id: string,
    targetOrder: number
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const errMsg = await normalizeSupabaseOrdering(id, targetOrder);
    if (errMsg) return { ok: false, error: errMsg };

    publishSyncTopic('team');
    return { ok: true, message: 'Carousel position order updated.' };
  },

  async setTeamStatusAdmin(
    id: string,
    status: TeamPublishStatus
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('team_members')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) return { ok: false, error: error.message };
    publishSyncTopic('team');
    return { ok: true, message: `Team member status set to ${status}.` };
  },

  async deleteTeamMemberAdmin(id: string): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase.from('team_members').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    publishSyncTopic('team');
    return { ok: true, message: 'Team member removed.' };
  },

  // --- Member Self-Service Linked Team Profile ---
  async getMemberTeamRecord(memberId: string): Promise<{
    ok: boolean;
    item: CommunityMemberProfile | null;
    error?: string;
  }> {
    if (!memberId) return { ok: true, item: null };
    if (!supabase) {
      return { ok: false, item: null, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('team_members')
      .select(TEAM_SELECT_COLS)
      .eq('linked_member_id', memberId)
      .maybeSingle();

    if (error) return { ok: false, item: null, error: error.message };
    return {
      ok: true,
      item: data ? mapTeamRow(data as Record<string, unknown>) : null,
    };
  },

  async syncMemberOwnTeamProfile(
    memberId: string,
    payload: {
      fullName: string;
      photoUrl?: string;
      bio?: string;
      department?: string;
      rollNumber?: string;
      phoneNumber?: string;
      linkedInUrl?: string;
      githubUrl?: string;
      portfolioUrl?: string;
    }
  ): Promise<ActionResult<CommunityMemberProfile | null>> {
    if (!memberId) return { ok: false, error: 'Member identity is required.' };
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const supaUpdate: Record<string, unknown> = {
      full_name: payload.fullName.trim(),
      bio: payload.bio?.trim() ?? '',
      department: payload.department?.trim() ?? '',
      roll_number: payload.rollNumber?.trim() ?? '',
      phone_number: payload.phoneNumber?.trim() ?? '',
      linkedin_url: payload.linkedInUrl?.trim() ?? '',
      github_url: payload.githubUrl?.trim() ?? '',
      portfolio_url: payload.portfolioUrl?.trim() ?? '',
      updated_at: new Date().toISOString(),
    };
    if (payload.photoUrl !== undefined) {
      supaUpdate.photo_url = payload.photoUrl.trim();
    }

    const { data, error } = await supabase
      .from('team_members')
      .update(supaUpdate)
      .eq('linked_member_id', memberId)
      .select(TEAM_SELECT_COLS)
      .maybeSingle();

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('team');
    return {
      ok: true,
      data: data ? mapTeamRow(data as Record<string, unknown>) : null,
      message: 'Public team profile synchronized.',
    };
  },

  // --- Role & Profile Change Request Workflow ---
  async submitChangeRequest(input: {
    requestType: 'role_change' | 'profile_update';
    memberId: string;
    teamRecordId?: string;
    submittedByName: string;
    submittedByEmail: string;
    currentInfo: TeamChangeRequest['currentInfo'];
    requestedInfo: TeamChangeRequest['requestedInfo'];
  }): Promise<ActionResult<TeamChangeRequest>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('team_change_requests')
      .insert({
        request_type: input.requestType,
        member_id: input.memberId,
        team_record_id: input.teamRecordId ?? null,
        submitted_by_name: input.submittedByName.trim(),
        submitted_by_email: input.submittedByEmail.trim(),
        current_info: input.currentInfo,
        requested_info: input.requestedInfo,
        status: 'pending',
      })
      .select('*')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to submit change request.',
      };
    }

    publishSyncTopic('requests');
    return {
      ok: true,
      data: mapRequestRow(data as Record<string, unknown>),
      message: 'Change request submitted for Admin approval.',
    };
  },

  async listMemberRequests(memberId: string): Promise<{
    ok: boolean;
    items: TeamChangeRequest[];
    error?: string;
  }> {
    if (!memberId) return { ok: true, items: [] };
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('team_change_requests')
      .select('*')
      .eq('member_id', memberId)
      .order('created_at', { ascending: false });

    if (error) return { ok: false, items: [], error: error.message };
    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapRequestRow(row as Record<string, unknown>)
      ),
    };
  },

  async listAllRequestsAdmin(): Promise<{
    ok: boolean;
    items: TeamChangeRequest[];
    error?: string;
  }> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('team_change_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return { ok: false, items: [], error: error.message };
    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapRequestRow(row as Record<string, unknown>)
      ),
    };
  },

  async reviewRequestAdmin(
    requestId: string,
    decision: 'approved' | 'rejected',
    adminRemarks?: string
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data: reqRow, error: fetchError } = await supabase
      .from('team_change_requests')
      .select('*')
      .eq('id', requestId)
      .single();

    if (fetchError || !reqRow) {
      return { ok: false, error: fetchError?.message ?? 'Request not found.' };
    }

    const mapped = mapRequestRow(reqRow as Record<string, unknown>);
    if (decision === 'approved') {
      const requestedPos = mapped.requestedInfo.position?.trim();
      const requestedGroup = (mapped.requestedInfo.teamGroup ||
        (requestedPos ? OFFICIAL_ROLE_GROUP_MAP[requestedPos] : undefined) ||
        'Core Leadership') as TeamGroupName;

      const { data: teamRows } = await supabase
        .from('team_members')
        .select(TEAM_SELECT_COLS);
      const teamList = (teamRows ?? []).map((r) =>
        mapTeamRow(r as Record<string, unknown>)
      );

      const currentRow = teamList.find(
        (m) =>
          (mapped.teamRecordId && m.id === mapped.teamRecordId) ||
          m.linkedMemberId === mapped.memberId
      );
      const targetSlot = requestedPos
        ? teamList.find(
            (m) =>
              m.position.trim().toLowerCase() === requestedPos.toLowerCase() &&
              m.id !== currentRow?.id
          )
        : undefined;

      if (targetSlot && (!targetSlot.isPlaceholder || targetSlot.linkedMemberId)) {
        return {
          ok: false,
          error: `Cannot approve: "${requestedPos}" is already assigned to ${targetSlot.fullName}.`,
        };
      }

      if (targetSlot && targetSlot.isPlaceholder && !targetSlot.linkedMemberId) {
        // Move member into existing official placeholder slot and free old slot
        const { error: moveErr } = await supabase
          .from('team_members')
          .update({
            linked_member_id: mapped.memberId,
            full_name:
              mapped.requestedInfo.fullName?.trim() ||
              currentRow?.fullName ||
              mapped.submittedByName,
            photo_url: currentRow?.photoUrl ?? '',
            department: currentRow?.department ?? '',
            roll_number: currentRow?.rollNumber ?? '',
            phone_number: currentRow?.phoneNumber ?? '',
            bio:
              mapped.requestedInfo.bio !== undefined
                ? mapped.requestedInfo.bio
                : (currentRow?.bio ?? ''),
            linkedin_url: currentRow?.linkedInUrl ?? '',
            github_url: currentRow?.githubUrl ?? '',
            portfolio_url: currentRow?.portfolioUrl ?? '',
            team_group: requestedGroup,
            status: 'published',
          })
          .eq('id', targetSlot.id);
        if (moveErr) return { ok: false, error: moveErr.message };

        if (currentRow) {
          const { error: resetErr } = await supabase
            .from('team_members')
            .update({
              linked_member_id: null,
              full_name: 'Member Name (Placeholder)',
              photo_url: '',
              department: '',
              roll_number: '',
              phone_number: '',
              bio: '',
              linkedin_url: '',
              github_url: '',
              portfolio_url: '',
            })
            .eq('id', currentRow.id);
          if (resetErr) return { ok: false, error: resetErr.message };
        }
      } else if (currentRow) {
        const updates: Record<string, unknown> = {};
        if (requestedPos) updates.position = requestedPos;
        if (requestedGroup) updates.team_group = requestedGroup;
        if (mapped.requestedInfo.fullName) {
          updates.full_name = mapped.requestedInfo.fullName;
        }
        if (mapped.requestedInfo.bio !== undefined) {
          updates.bio = mapped.requestedInfo.bio;
        }
        const { error: teamUpdateErr } = await supabase
          .from('team_members')
          .update(updates)
          .eq('id', currentRow.id);
        if (teamUpdateErr) {
          return { ok: false, error: teamUpdateErr.message };
        }
      } else if (requestedPos) {
        const { error: insErr } = await supabase.from('team_members').insert({
          linked_member_id: mapped.memberId,
          full_name: mapped.submittedByName,
          position: requestedPos,
          team_group: requestedGroup,
          bio: mapped.requestedInfo.bio ?? '',
          designation_order: teamList.length + 1,
          status: 'published',
        });
        if (insErr) return { ok: false, error: insErr.message };
      }
    }

    const { error: updateReqErr } = await supabase
      .from('team_change_requests')
      .update({
        status: decision,
        admin_remarks: adminRemarks?.trim() ?? '',
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', requestId);

    if (updateReqErr) {
      return { ok: false, error: updateReqErr.message };
    }

    publishSyncTopic('team');
    publishSyncTopic('requests');
    return {
      ok: true,
      message:
        decision === 'approved'
          ? 'Request approved and official team record updated.'
          : 'Request rejected.',
    };
  },

  getLocalBackupTeamPreview(): {
    totalCount: number;
    customizedCount: number;
  } {
    if (typeof window === 'undefined') {
      return { totalCount: 0, customizedCount: 0 };
    }
    try {
      const raw = window.localStorage.getItem(LEGACY_TEAM_STORAGE_KEY);
      if (!raw) return { totalCount: 0, customizedCount: 0 };
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return { totalCount: 0, customizedCount: 0 };
      const items = parsed as CommunityMemberProfile[];
      const customizedCount = items.filter(
        (m) =>
          !m.fullName.toLowerCase().includes('placeholder') ||
          Boolean(m.photoUrl?.trim()) ||
          Boolean(m.rollNumber?.trim()) ||
          Boolean(m.phoneNumber?.trim()) ||
          Boolean(m.bio?.trim()) ||
          Boolean(m.department?.trim())
      ).length;
      return { totalCount: items.length, customizedCount };
    } catch {
      return { totalCount: 0, customizedCount: 0 };
    }
  },

  async importLocalBackupTeamToSupabase(
    overrideJson?: string
  ): Promise<ActionResult<{ updated: number; inserted: number }>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    let sourceItems: CommunityMemberProfile[];
    try {
      const raw =
        overrideJson?.trim() ||
        (typeof window !== 'undefined'
          ? window.localStorage.getItem(LEGACY_TEAM_STORAGE_KEY)
          : null);
      if (!raw) {
        return {
          ok: false,
          error: 'No saved browser backup data found for team members.',
        };
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return { ok: false, error: 'Backup team data is empty or invalid JSON.' };
      }
      sourceItems = [...(parsed as CommunityMemberProfile[])].sort(
        (a, b) => (a.designationOrder ?? 999) - (b.designationOrder ?? 999)
      );
    } catch {
      return { ok: false, error: 'Could not parse backup JSON.' };
    }

    const { data: existingRows, error: fetchErr } = await supabase
      .from('team_members')
      .select('id, position');

    if (fetchErr) return { ok: false, error: fetchErr.message };

    const existingByPos = new Map<string, string>();
    for (const row of existingRows ?? []) {
      const posKey = String(row.position ?? '').trim().toLowerCase();
      if (posKey) existingByPos.set(posKey, String(row.id));
    }

    let updated = 0;
    let inserted = 0;

    for (let idx = 0; idx < sourceItems.length; idx++) {
      const item = sourceItems[idx];
      const pos = item.position?.trim();
      if (!pos) continue;

      const uploaded = await uploadImageDataUrlIfNeeded(
        item.photoUrl,
        'team',
        pos || item.fullName
      );
      if (!uploaded.ok) return { ok: false, error: uploaded.error };

      const payload = {
        linked_member_id: isValidUuid(item.linkedMemberId)
          ? item.linkedMemberId
          : null,
        full_name: item.fullName?.trim() || 'Member Name (Placeholder)',
        photo_url: uploaded.url,
        position: pos,
        team_group:
          item.teamGroup ?? OFFICIAL_ROLE_GROUP_MAP[pos] ?? 'Core Leadership',
        department: item.department?.trim() ?? '',
        roll_number: item.rollNumber?.trim() ?? '',
        phone_number: item.phoneNumber?.trim() ?? '',
        bio: item.bio?.trim() ?? '',
        linkedin_url: item.linkedInUrl?.trim() ?? '',
        github_url: item.githubUrl?.trim() ?? '',
        portfolio_url: item.portfolioUrl?.trim() ?? '',
        designation_order: item.designationOrder ?? idx + 1,
        status:
          item.status === 'draft' || item.status === 'inactive'
            ? item.status
            : 'published',
        updated_at: new Date().toISOString(),
      };

      const existingId = existingByPos.get(pos.toLowerCase());
      if (existingId) {
        const { error: upErr } = await supabase
          .from('team_members')
          .update(payload)
          .eq('id', existingId);
        if (upErr) return { ok: false, error: upErr.message };
        updated++;
      } else {
        const { error: insErr } = await supabase
          .from('team_members')
          .insert(payload);
        if (insErr) return { ok: false, error: insErr.message };
        inserted++;
      }
    }

    if (typeof window !== 'undefined' && !overrideJson?.trim()) {
      window.localStorage.removeItem(LEGACY_TEAM_STORAGE_KEY);
    }

    publishSyncTopic('team');
    return {
      ok: true,
      data: { updated, inserted },
      message: `Synced team records to Supabase (${updated} updated, ${inserted} added).`,
    };
  },
};
