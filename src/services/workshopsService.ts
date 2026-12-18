import {
  MISSING_BACKEND_CONFIG_MESSAGE,
  supabase,
} from '../lib/supabaseClient';
import {
  isValidUuid,
  uploadImageDataUrlIfNeeded,
  uploadPaymentScreenshotToStorage,
} from '../lib/storageUpload';
import { publishSyncTopic } from '../lib/syncBus';
import type {
  PublishStatus,
  RegistrationFormValues,
  RegistrationState,
  WorkshopInput,
  WorkshopRecord,
  WorkshopRegistrationRecord,
  YearOfStudy,
} from '../types/community';

interface ServiceListResult<T> {
  ok: boolean;
  items: T[];
  error?: string;
}

interface ServiceActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  message?: string;
}

function mapWorkshopRow(row: Record<string, unknown>): WorkshopRecord {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    coverImageUrl: String(row.cover_image_url ?? ''),
    workshopDate: String(row.workshop_date ?? ''),
    workshopTime: String(row.workshop_time ?? ''),
    venueOrMeeting: String(row.venue_or_meeting ?? ''),
    registrationDeadline: row.registration_deadline
      ? String(row.registration_deadline)
      : '',
    registrationFee: String(row.registration_fee ?? ''),
    paymentQrUrl: String(row.payment_qr_url ?? ''),
    description: String(row.description ?? ''),
    speakerInfo: String(row.speaker_info ?? ''),
    registrationStatus: (String(row.registration_status ?? 'open') as RegistrationState),
    status: (String(row.status ?? 'draft') as PublishStatus),
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapRegistrationRow(row: Record<string, unknown>): WorkshopRegistrationRecord {
  const joinedWorkshop = row.workshops as { title?: unknown } | null | undefined;
  return {
    id: String(row.id),
    workshopId: String(row.workshop_id ?? ''),
    workshopTitle: joinedWorkshop?.title
      ? String(joinedWorkshop.title)
      : String(row.workshop_title ?? ''),
    userId: row.user_id ? String(row.user_id) : undefined,
    fullName: String(row.full_name ?? ''),
    phoneNumber: String(row.phone_number ?? ''),
    email: String(row.email ?? ''),
    institution: String(row.institution ?? ''),
    yearOfStudy: (String(row.year_of_study ?? 'Other') as YearOfStudy),
    rollNumber: String(row.roll_number ?? row.student_id ?? ''),
    domain: String(row.domain ?? ''),
    paymentAmount: String(row.payment_amount ?? ''),
    paymentScreenshotUrl: String(row.payment_screenshot_url ?? ''),
    status: row.status === 'cancelled' ? 'cancelled' : 'registered',
    source: 'live',
    createdAt: String(row.created_at ?? ''),
  };
}

export const workshopsService = {
  async listPublishedWorkshops(): Promise<ServiceListResult<WorkshopRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('workshops')
      .select(
        'id, title, cover_image_url, workshop_date, workshop_time, venue_or_meeting, registration_deadline, registration_fee, payment_qr_url, description, speaker_info, registration_status, status, deleted_at, created_at, updated_at'
      )
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('workshop_date', { ascending: true })
      .order('workshop_time', { ascending: true });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapWorkshopRow(row as Record<string, unknown>)
      ),
    };
  },

  async listPublishedWorkshopsForPortal(): Promise<ServiceListResult<WorkshopRecord>> {
    return this.listPublishedWorkshops();
  },

  async listMemberWorkshopRegistrations(
    memberId: string,
    memberEmail: string
  ): Promise<ServiceListResult<WorkshopRegistrationRecord>> {
    const res = await this.listWorkshopRegistrations();
    if (!res.ok) return res;
    const cleanEmail = memberEmail.trim().toLowerCase();
    return {
      ok: true,
      items: res.items.filter(
        (r) =>
          (memberId && r.userId === memberId) ||
          (cleanEmail && r.email.trim().toLowerCase() === cleanEmail)
      ),
    };
  },

  async listAllWorkshopsAdmin(): Promise<ServiceListResult<WorkshopRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('workshops')
      .select(
        'id, title, cover_image_url, workshop_date, workshop_time, venue_or_meeting, registration_deadline, registration_fee, payment_qr_url, description, speaker_info, registration_status, status, deleted_at, created_at, updated_at'
      )
      .is('deleted_at', null)
      .order('workshop_date', { ascending: true });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapWorkshopRow(row as Record<string, unknown>)
      ),
    };
  },

  async createWorkshop(
    input: WorkshopInput
  ): Promise<ServiceActionResult<WorkshopRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const [uploaded, uploadedQr] = await Promise.all([
      uploadImageDataUrlIfNeeded(input.coverImageUrl, 'workshops', input.title),
      uploadImageDataUrlIfNeeded(input.paymentQrUrl, 'workshops', `${input.title}-qr`),
    ]);
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }
    if (!uploadedQr.ok) {
      return { ok: false, error: uploadedQr.error };
    }

    const { data, error } = await supabase
      .from('workshops')
      .insert({
        title: input.title.trim(),
        cover_image_url: uploaded.url,
        workshop_date: input.workshopDate,
        workshop_time: input.workshopTime.trim(),
        venue_or_meeting: input.venueOrMeeting.trim(),
        registration_deadline: input.registrationDeadline?.trim() || null,
        registration_fee: input.registrationFee.trim(),
        payment_qr_url: uploadedQr.url,
        description: input.description.trim(),
        speaker_info: input.speakerInfo.trim(),
        registration_status: input.registrationStatus,
        status: input.status,
      })
      .select(
        'id, title, cover_image_url, workshop_date, workshop_time, venue_or_meeting, registration_deadline, registration_fee, payment_qr_url, description, speaker_info, registration_status, status, deleted_at, created_at, updated_at'
      )
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to create workshop.',
      };
    }

    publishSyncTopic('workshops');
    return {
      ok: true,
      data: mapWorkshopRow(data as Record<string, unknown>),
      message: 'Workshop saved.',
    };
  },

  async updateWorkshop(
    id: string,
    input: WorkshopInput
  ): Promise<ServiceActionResult<WorkshopRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const [uploaded, uploadedQr] = await Promise.all([
      uploadImageDataUrlIfNeeded(input.coverImageUrl, 'workshops', input.title),
      uploadImageDataUrlIfNeeded(input.paymentQrUrl, 'workshops', `${input.title}-qr`),
    ]);
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }
    if (!uploadedQr.ok) {
      return { ok: false, error: uploadedQr.error };
    }

    const { data, error } = await supabase
      .from('workshops')
      .update({
        title: input.title.trim(),
        cover_image_url: uploaded.url,
        workshop_date: input.workshopDate,
        workshop_time: input.workshopTime.trim(),
        venue_or_meeting: input.venueOrMeeting.trim(),
        registration_deadline: input.registrationDeadline?.trim() || null,
        registration_fee: input.registrationFee.trim(),
        payment_qr_url: uploadedQr.url,
        description: input.description.trim(),
        speaker_info: input.speakerInfo.trim(),
        registration_status: input.registrationStatus,
        status: input.status,
      })
      .eq('id', id)
      .select(
        'id, title, cover_image_url, workshop_date, workshop_time, venue_or_meeting, registration_deadline, registration_fee, payment_qr_url, description, speaker_info, registration_status, status, deleted_at, created_at, updated_at'
      )
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to update workshop.',
      };
    }

    publishSyncTopic('workshops');
    return {
      ok: true,
      data: mapWorkshopRow(data as Record<string, unknown>),
      message: 'Workshop updated.',
    };
  },

  async setWorkshopPublishStatus(
    id: string,
    status: PublishStatus
  ): Promise<ServiceActionResult<WorkshopRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('workshops')
      .update({ status })
      .eq('id', id)
      .select(
        'id, title, cover_image_url, workshop_date, workshop_time, venue_or_meeting, registration_deadline, registration_fee, payment_qr_url, description, speaker_info, registration_status, status, deleted_at, created_at, updated_at'
      )
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to change publication status.',
      };
    }

    publishSyncTopic('workshops');
    return {
      ok: true,
      data: mapWorkshopRow(data as Record<string, unknown>),
      message: `Workshop marked ${status}.`,
    };
  },

  async deleteWorkshop(id: string): Promise<ServiceActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('workshops')
      .update({ deleted_at: new Date().toISOString(), status: 'draft' })
      .eq('id', id);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('workshops');
    return { ok: true, message: 'Workshop deleted.' };
  },

  async registerForWorkshop(payload: {
    workshopId: string;
    workshopTitle: string;
    userId?: string;
    values: RegistrationFormValues;
  }): Promise<ServiceActionResult<WorkshopRegistrationRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    if (!isValidUuid(payload.workshopId)) {
      return {
        ok: false,
        error: 'Please select an open published workshop to register.',
      };
    }

    let screenshotUrl = payload.values.paymentScreenshotUrl?.trim() ?? '';
    if (payload.values.paymentScreenshotFile) {
      const uploadedShot = await uploadPaymentScreenshotToStorage(
        payload.values.paymentScreenshotFile,
        'workshops',
        payload.values.rollNumber || payload.values.fullName
      );
      if (!uploadedShot.ok) {
        return { ok: false, error: uploadedShot.error };
      }
      screenshotUrl = uploadedShot.url;
    }

    const cleanFullName = payload.values.fullName.trim();
    const cleanPhone = payload.values.phoneNumber.trim();
    const cleanEmail = payload.values.email.trim();
    const cleanInstitution = payload.values.institution.trim();
    const cleanRoll = payload.values.rollNumber.trim();
    const cleanDomain = payload.values.domain.trim();
    const cleanAmount = (payload.values.paymentAmount ?? '').trim();

    const { error } = await supabase
      .from('workshop_registrations')
      .insert({
        workshop_id: payload.workshopId,
        user_id: payload.userId ?? null,
        full_name: cleanFullName,
        phone_number: cleanPhone,
        email: cleanEmail,
        institution: cleanInstitution,
        year_of_study: payload.values.yearOfStudy,
        roll_number: cleanRoll,
        domain: cleanDomain,
        payment_amount: cleanAmount,
        payment_screenshot_url: screenshotUrl,
        status: 'registered',
      });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Failed to submit workshop registration.',
      };
    }

    const mapped: WorkshopRegistrationRecord = {
      id: '',
      workshopId: payload.workshopId,
      workshopTitle: payload.workshopTitle,
      userId: payload.userId,
      fullName: cleanFullName,
      phoneNumber: cleanPhone,
      email: cleanEmail,
      institution: cleanInstitution,
      yearOfStudy: payload.values.yearOfStudy,
      rollNumber: cleanRoll,
      domain: cleanDomain,
      paymentAmount: cleanAmount,
      paymentScreenshotUrl: screenshotUrl,
      status: 'registered',
      source: 'live',
      createdAt: new Date().toISOString(),
    };

    publishSyncTopic('registrations');
    return {
      ok: true,
      data: mapped,
      message: 'Workshop registration confirmed.',
    };
  },

  async listWorkshopRegistrations(
    workshopId?: string
  ): Promise<ServiceListResult<WorkshopRegistrationRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    let query = supabase
      .from('workshop_registrations')
      .select(
        'id, workshop_id, user_id, full_name, phone_number, email, institution, year_of_study, roll_number, domain, payment_amount, payment_screenshot_url, status, created_at, workshops(title)'
      )
      .order('created_at', { ascending: false });

    if (workshopId) {
      query = query.eq('workshop_id', workshopId);
    }

    const { data, error } = await query;
    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapRegistrationRow(row as Record<string, unknown>)
      ),
    };
  },

  async updateRegistrationStatus(
    registrationId: string,
    status: 'registered' | 'cancelled'
  ): Promise<ServiceActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('workshop_registrations')
      .update({ status })
      .eq('id', registrationId);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('registrations');
    return { ok: true, message: 'Workshop registration status updated.' };
  },

  async deleteRegistration(registrationId: string): Promise<ServiceActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('workshop_registrations')
      .delete()
      .eq('id', registrationId);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('registrations');
    return { ok: true, message: 'Workshop registration deleted.' };
  },
};
