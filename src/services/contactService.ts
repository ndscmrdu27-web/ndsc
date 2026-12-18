import { MISSING_BACKEND_CONFIG_MESSAGE, supabase } from '../lib/supabaseClient';
import { publishSyncTopic } from '../lib/syncBus';

export interface ContactMessageInput {
  fullName: string;
  mobile: string;
  email: string;
  message: string;
}

export interface ContactMessageRecord extends ContactMessageInput {
  id: string;
  status: 'new' | 'resolved';
  createdAt: string;
}

interface ActionResult {
  ok: boolean;
  message?: string;
  error?: string;
}

interface ListResult<T> {
  ok: boolean;
  items: T[];
  error?: string;
}

function mapRow(row: Record<string, unknown>): ContactMessageRecord {
  return {
    id: String(row.id),
    fullName: String(row.full_name ?? ''),
    mobile: String(row.mobile ?? ''),
    email: String(row.email ?? ''),
    message: String(row.message ?? ''),
    status: row.status === 'resolved' ? 'resolved' : 'new',
    createdAt: String(row.created_at ?? ''),
  };
}

export const contactService = {
  async submitContactMessage(
    input: ContactMessageInput
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const fullName = input.fullName.trim();
    const mobile = input.mobile.trim();
    const email = input.email.trim();
    const message = input.message.trim();

    if (fullName.length < 2) {
      return { ok: false, error: 'Please enter your full name.' };
    }

    const digits = mobile.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return { ok: false, error: 'Please enter a valid mobile number.' };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }

    if (message.length < 2) {
      return { ok: false, error: 'Please write your message or complaint.' };
    }

    const { error } = await supabase.from('contact_messages').insert({
      full_name: fullName,
      mobile,
      email,
      message,
      status: 'new',
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Unable to submit your message right now.',
      };
    }

    publishSyncTopic('all');
    return { ok: true };
  },

  async listContactMessages(): Promise<ListResult<ContactMessageRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('contact_messages')
      .select('id, full_name, mobile, email, message, status, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) =>
        mapRow(row as Record<string, unknown>)
      ),
    };
  },

  async toggleMessageStatus(
    id: string,
    currentStatus: 'new' | 'resolved'
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const nextStatus = currentStatus === 'new' ? 'resolved' : 'new';
    const { error } = await supabase
      .from('contact_messages')
      .update({ status: nextStatus })
      .eq('id', id);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('all');
    return { ok: true, message: `Marked as ${nextStatus}.` };
  },

  async deleteContactMessage(id: string): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase
      .from('contact_messages')
      .delete()
      .eq('id', id);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('all');
    return { ok: true, message: 'Message deleted.' };
  },
};
