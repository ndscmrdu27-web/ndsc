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
  EventInput,
  EventRecord,
  EventRegistrationRecord,
  PublishStatus,
  RegistrationFormValues,
  RegistrationState,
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

function mapEventRow(row: Record<string, unknown>): EventRecord {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    imageUrl: String(row.image_url ?? ''),
    eventDate: String(row.event_date ?? ''),
    eventTime: String(row.event_time ?? ''),
    venue: String(row.venue ?? ''),
    registrationDeadline: row.registration_deadline
      ? String(row.registration_deadline)
      : '',
    registrationFee: String(row.registration_fee ?? ''),
    paymentQrUrl: String(row.payment_qr_url ?? ''),
    description: String(row.description ?? ''),
    registrationStatus: (String(row.registration_status ?? 'open') as RegistrationState),
    status: (String(row.status ?? 'draft') as PublishStatus),
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapRegistrationRow(row: Record<string, unknown>): EventRegistrationRecord {
  const joinedEvent = row.events as { title?: unknown } | null | undefined;
  return {
    id: String(row.id),
    eventId: String(row.event_id ?? ''),
    eventTitle: joinedEvent?.title
      ? String(joinedEvent.title)
      : String(row.event_title ?? ''),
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

export const eventsService = {
  async listPublishedEvents(): Promise<ServiceListResult<EventRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('events')
      .select(
        'id, title, image_url, event_date, event_time, venue, registration_deadline, registration_fee, payment_qr_url, description, registration_status, status, deleted_at, created_at, updated_at'
      )
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('event_date', { ascending: true })
      .order('event_time', { ascending: true });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapEventRow(row as Record<string, unknown>)
      ),
    };
  },

  async listPublishedEventsForPortal(): Promise<ServiceListResult<EventRecord>> {
    return this.listPublishedEvents();
  },

  async listMemberEventRegistrations(
    memberId: string,
    memberEmail: string
  ): Promise<ServiceListResult<EventRegistrationRecord>> {
    const res = await this.listEventRegistrations();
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

  async listAllEventsAdmin(): Promise<ServiceListResult<EventRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('events')
      .select(
        'id, title, image_url, event_date, event_time, venue, registration_deadline, registration_fee, payment_qr_url, description, registration_status, status, deleted_at, created_at, updated_at'
      )
      .is('deleted_at', null)
      .order('event_date', { ascending: true });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapEventRow(row as Record<string, unknown>)
      ),
    };
  },

  async createEvent(
    input: EventInput
  ): Promise<ServiceActionResult<EventRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const [uploaded, uploadedQr] = await Promise.all([
      uploadImageDataUrlIfNeeded(input.imageUrl, 'events', input.title),
      uploadImageDataUrlIfNeeded(input.paymentQrUrl, 'events', `${input.title}-qr`),
    ]);
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }
    if (!uploadedQr.ok) {
      return { ok: false, error: uploadedQr.error };
    }

    const { data, error } = await supabase
      .from('events')
      .insert({
        title: input.title.trim(),
        image_url: uploaded.url,
        event_date: input.eventDate,
        event_time: input.eventTime.trim(),
        venue: input.venue.trim(),
        registration_deadline: input.registrationDeadline?.trim() || null,
        registration_fee: input.registrationFee.trim(),
        payment_qr_url: uploadedQr.url,
        description: input.description.trim(),
        registration_status: input.registrationStatus,
        status: input.status,
      })
      .select(
        'id, title, image_url, event_date, event_time, venue, registration_deadline, registration_fee, payment_qr_url, description, registration_status, status, deleted_at, created_at, updated_at'
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to create event.' };
    }

    publishSyncTopic('events');
    return {
      ok: true,
      data: mapEventRow(data as Record<string, unknown>),
      message: 'Event saved.',
    };
  },

  async updateEvent(
    id: string,
    input: EventInput
  ): Promise<ServiceActionResult<EventRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const [uploaded, uploadedQr] = await Promise.all([
      uploadImageDataUrlIfNeeded(input.imageUrl, 'events', input.title),
      uploadImageDataUrlIfNeeded(input.paymentQrUrl, 'events', `${input.title}-qr`),
    ]);
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }
    if (!uploadedQr.ok) {
      return { ok: false, error: uploadedQr.error };
    }

    const { data, error } = await supabase
      .from('events')
      .update({
        title: input.title.trim(),
        image_url: uploaded.url,
        event_date: input.eventDate,
        event_time: input.eventTime.trim(),
        venue: input.venue.trim(),
        registration_deadline: input.registrationDeadline?.trim() || null,
        registration_fee: input.registrationFee.trim(),
        payment_qr_url: uploadedQr.url,
        description: input.description.trim(),
        registration_status: input.registrationStatus,
        status: input.status,
      })
      .eq('id', id)
      .select(
        'id, title, image_url, event_date, event_time, venue, registration_deadline, registration_fee, payment_qr_url, description, registration_status, status, deleted_at, created_at, updated_at'
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to update event.' };
    }

    publishSyncTopic('events');
    return {
      ok: true,
      data: mapEventRow(data as Record<string, unknown>),
      message: 'Event updated.',
    };
  },

  async setEventPublishStatus(
    id: string,
    status: PublishStatus
  ): Promise<ServiceActionResult<EventRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('events')
      .update({ status })
      .eq('id', id)
      .select(
        'id, title, image_url, event_date, event_time, venue, registration_deadline, registration_fee, payment_qr_url, description, registration_status, status, deleted_at, created_at, updated_at'
      )
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to change publication status.',
      };
    }

    publishSyncTopic('events');
    return {
      ok: true,
      data: mapEventRow(data as Record<string, unknown>),
      message: `Event marked ${status}.`,
    };
  },

  async deleteEvent(id: string): Promise<ServiceActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('events')
      .update({ deleted_at: new Date().toISOString(), status: 'draft' })
      .eq('id', id);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('events');
    return { ok: true, message: 'Event deleted.' };
  },

  async registerForEvent(payload: {
    eventId: string;
    eventTitle: string;
    userId?: string;
    values: RegistrationFormValues;
  }): Promise<ServiceActionResult<EventRegistrationRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    if (!isValidUuid(payload.eventId)) {
      return {
        ok: false,
        error: 'Please select an open published event to register.',
      };
    }

    let screenshotUrl = payload.values.paymentScreenshotUrl?.trim() ?? '';
    if (payload.values.paymentScreenshotFile) {
      const uploadedShot = await uploadPaymentScreenshotToStorage(
        payload.values.paymentScreenshotFile,
        'events',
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
      .from('event_registrations')
      .insert({
        event_id: payload.eventId,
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
        error: error.message || 'Failed to submit event registration.',
      };
    }

    const mapped: EventRegistrationRecord = {
      id: '',
      eventId: payload.eventId,
      eventTitle: payload.eventTitle,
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
      message: 'Event registration confirmed.',
    };
  },

  async listEventRegistrations(
    eventId?: string
  ): Promise<ServiceListResult<EventRegistrationRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    let query = supabase
      .from('event_registrations')
      .select(
        'id, event_id, user_id, full_name, phone_number, email, institution, year_of_study, roll_number, domain, payment_amount, payment_screenshot_url, status, created_at, events(title)'
      )
      .order('created_at', { ascending: false });

    if (eventId) {
      query = query.eq('event_id', eventId);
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
      .from('event_registrations')
      .update({ status })
      .eq('id', registrationId);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('registrations');
    return { ok: true, message: 'Registration status updated.' };
  },

  async deleteRegistration(registrationId: string): Promise<ServiceActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('event_registrations')
      .delete()
      .eq('id', registrationId);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('registrations');
    return { ok: true, message: 'Registration deleted.' };
  },
};
