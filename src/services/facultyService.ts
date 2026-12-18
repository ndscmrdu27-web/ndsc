import {
  MISSING_BACKEND_CONFIG_MESSAGE,
  supabase,
} from '../lib/supabaseClient';
import { uploadImageDataUrlIfNeeded } from '../lib/storageUpload';
import { publishSyncTopic } from '../lib/syncBus';
import type { LeadershipProfile, TeamPublishStatus } from '../types/community';

const LEGACY_FACULTY_STORAGE_KEY = 'ndsc_demo_admin_faculty';

export const OFFICIAL_LEADERSHIP_ROLES = [
  'Head of Department (HOD)',
  'Faculty Coordinator',
] as const;

export interface LeadershipSaveInput {
  id?: string;
  roleTitle: string;
  fullName: string;
  designation: string;
  department: string;
  phoneNumber?: string;
  email?: string;
  bio?: string;
  photoUrl?: string;
  displayOrder: number;
  status: TeamPublishStatus;
}

interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  message?: string;
}

function mapLeadershipRow(row: Record<string, unknown>): LeadershipProfile {
  const fullName = String(row.full_name ?? '');
  return {
    id: String(row.id),
    roleTitle: String(row.role_title ?? 'Faculty Coordinator'),
    fullName,
    designation: String(row.designation ?? ''),
    department: String(row.department ?? ''),
    phoneNumber: row.phone_number ? String(row.phone_number) : '',
    email: row.email ? String(row.email) : '',
    bio: row.bio ? String(row.bio) : '',
    photoUrl: row.photo_url ? String(row.photo_url) : '',
    displayOrder: typeof row.display_order === 'number' ? row.display_order : 99,
    status:
      row.status === 'draft' || row.status === 'inactive'
        ? row.status
        : 'published',
    isPlaceholder: fullName.toLowerCase().includes('placeholder'),
    source: 'live',
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export const facultyService = {
  async listPublishedLeadership(): Promise<{
    ok: boolean;
    items: LeadershipProfile[];
    error?: string;
  }> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('leadership_faculty')
      .select(
        'id, role_title, full_name, designation, department, phone_number, email, bio, photo_url, display_order, status, updated_at'
      )
      .eq('status', 'published')
      .order('display_order', { ascending: true });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapLeadershipRow(row as Record<string, unknown>)
      ),
    };
  },

  async listAllLeadershipAdmin(): Promise<{
    ok: boolean;
    items: LeadershipProfile[];
    error?: string;
  }> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('leadership_faculty')
      .select(
        'id, role_title, full_name, designation, department, phone_number, email, bio, photo_url, display_order, status, updated_at'
      )
      .order('display_order', { ascending: true });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapLeadershipRow(row as Record<string, unknown>)
      ),
    };
  },

  async saveLeadershipAdmin(
    input: LeadershipSaveInput
  ): Promise<ActionResult<LeadershipProfile>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    if (!input.fullName.trim() || !input.roleTitle.trim()) {
      return {
        ok: false,
        error: 'Role title and full name are required.',
      };
    }

    const uploadedPhoto = await uploadImageDataUrlIfNeeded(
      input.photoUrl,
      'faculty',
      input.roleTitle || input.fullName
    );
    if (!uploadedPhoto.ok) {
      return { ok: false, error: uploadedPhoto.error };
    }

    const payload = {
      role_title: input.roleTitle.trim(),
      full_name: input.fullName.trim(),
      designation: input.designation.trim(),
      department: input.department.trim(),
      phone_number: input.phoneNumber?.trim() ?? '',
      email: input.email?.trim() ?? '',
      bio: input.bio?.trim() ?? '',
      photo_url: uploadedPhoto.url,
      display_order: Math.max(1, Math.round(input.displayOrder)),
      status: input.status,
      updated_at: new Date().toISOString(),
    };

    const query = input.id
      ? supabase.from('leadership_faculty').update(payload).eq('id', input.id)
      : supabase.from('leadership_faculty').insert(payload);

    const { data, error } = await query
      .select(
        'id, role_title, full_name, designation, department, phone_number, email, bio, photo_url, display_order, status, updated_at'
      )
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to save faculty / coordinator record.',
      };
    }

    publishSyncTopic('leadership');
    return {
      ok: true,
      data: mapLeadershipRow(data as Record<string, unknown>),
      message: input.id
        ? 'Faculty / HOD record updated.'
        : 'Faculty / Coordinator added.',
    };
  },

  async reorderLeadershipAdmin(
    id: string,
    targetOrder: number
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const listRes = await this.listAllLeadershipAdmin();
    if (!listRes.ok) {
      return { ok: false, error: listRes.error ?? 'Failed to load leadership list.' };
    }

    const target = listRes.items.find((l) => l.id === id);
    if (!target) {
      return { ok: false, error: 'Record not found.' };
    }

    const others = listRes.items.filter((l) => l.id !== id);
    const clampedIdx = Math.max(
      0,
      Math.min(others.length, Math.round(targetOrder) - 1)
    );
    others.splice(clampedIdx, 0, target);

    for (let idx = 0; idx < others.length; idx++) {
      const { error } = await supabase
        .from('leadership_faculty')
        .update({ display_order: idx + 1, updated_at: new Date().toISOString() })
        .eq('id', others[idx].id);
      if (error) return { ok: false, error: error.message };
    }

    publishSyncTopic('leadership');
    return { ok: true, message: 'Leadership display order updated.' };
  },

  async setLeadershipStatusAdmin(
    id: string,
    status: TeamPublishStatus
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('leadership_faculty')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) return { ok: false, error: error.message };
    publishSyncTopic('leadership');
    return { ok: true, message: `Leadership visibility set to ${status}.` };
  },

  async deleteLeadershipAdmin(id: string): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('leadership_faculty')
      .delete()
      .eq('id', id);

    if (error) return { ok: false, error: error.message };
    publishSyncTopic('leadership');
    return { ok: true, message: 'Faculty / Coordinator entry removed.' };
  },

  getLocalBackupLeadershipPreview(): {
    totalCount: number;
    customizedCount: number;
  } {
    if (typeof window === 'undefined') {
      return { totalCount: 0, customizedCount: 0 };
    }
    try {
      const raw = window.localStorage.getItem(LEGACY_FACULTY_STORAGE_KEY);
      if (!raw) return { totalCount: 0, customizedCount: 0 };
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return { totalCount: 0, customizedCount: 0 };
      const items = parsed as LeadershipProfile[];
      const customizedCount = items.filter(
        (l) =>
          !l.fullName.toLowerCase().includes('placeholder') ||
          Boolean(l.photoUrl?.trim()) ||
          Boolean(l.phoneNumber?.trim()) ||
          Boolean(l.email?.trim()) ||
          Boolean(l.bio?.trim())
      ).length;
      return { totalCount: items.length, customizedCount };
    } catch {
      return { totalCount: 0, customizedCount: 0 };
    }
  },

  async importLocalBackupLeadershipToSupabase(
    overrideJson?: string
  ): Promise<ActionResult<{ updated: number; inserted: number }>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    let sourceItems: LeadershipProfile[];
    try {
      const raw =
        overrideJson?.trim() ||
        (typeof window !== 'undefined'
          ? window.localStorage.getItem(LEGACY_FACULTY_STORAGE_KEY)
          : null);
      if (!raw) {
        return {
          ok: false,
          error: 'No saved browser backup data found for faculty/HOD.',
        };
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return { ok: false, error: 'Backup faculty data is empty or invalid JSON.' };
      }
      sourceItems = [...(parsed as LeadershipProfile[])].sort(
        (a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99)
      );
    } catch {
      return { ok: false, error: 'Could not parse backup JSON.' };
    }

    const { data: existingRows, error: fetchErr } = await supabase
      .from('leadership_faculty')
      .select('id, role_title');

    if (fetchErr) return { ok: false, error: fetchErr.message };

    const availableIdsByRole = new Map<string, string[]>();
    for (const row of existingRows ?? []) {
      const key = String(row.role_title ?? '').trim().toLowerCase();
      if (!key) continue;
      const arr = availableIdsByRole.get(key) ?? [];
      arr.push(String(row.id));
      availableIdsByRole.set(key, arr);
    }

    let updated = 0;
    let inserted = 0;

    for (let idx = 0; idx < sourceItems.length; idx++) {
      const item = sourceItems[idx];
      const roleTitle = item.roleTitle?.trim() || 'Faculty Coordinator';
      const uploaded = await uploadImageDataUrlIfNeeded(
        item.photoUrl,
        'faculty',
        roleTitle || item.fullName
      );
      if (!uploaded.ok) return { ok: false, error: uploaded.error };

      const payload = {
        role_title: roleTitle,
        full_name: item.fullName?.trim() || 'Faculty Name (Placeholder)',
        designation: item.designation?.trim() || roleTitle,
        department: item.department?.trim() || 'Department of Data Science',
        phone_number: item.phoneNumber?.trim() ?? '',
        email: item.email?.trim() ?? '',
        bio: item.bio?.trim() ?? '',
        photo_url: uploaded.url,
        display_order: item.displayOrder ?? idx + 1,
        status:
          item.status === 'draft' || item.status === 'inactive'
            ? item.status
            : 'published',
        updated_at: new Date().toISOString(),
      };

      const targetId = availableIdsByRole.get(roleTitle.toLowerCase())?.shift();
      if (targetId) {
        const { error: upErr } = await supabase
          .from('leadership_faculty')
          .update(payload)
          .eq('id', targetId);
        if (upErr) return { ok: false, error: upErr.message };
        updated++;
      } else {
        const { error: insErr } = await supabase
          .from('leadership_faculty')
          .insert(payload);
        if (insErr) return { ok: false, error: insErr.message };
        inserted++;
      }
    }

    if (typeof window !== 'undefined' && !overrideJson?.trim()) {
      window.localStorage.removeItem(LEGACY_FACULTY_STORAGE_KEY);
    }

    publishSyncTopic('leadership');
    return {
      ok: true,
      data: { updated, inserted },
      message: `Synced faculty & HOD data to Supabase (${updated} updated, ${inserted} added).`,
    };
  },
};
