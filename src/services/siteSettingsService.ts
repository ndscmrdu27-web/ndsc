import { MISSING_BACKEND_CONFIG_MESSAGE, supabase } from '../lib/supabaseClient';
import { publishSyncTopic } from '../lib/syncBus';

export interface SocialLinksSettings {
  linkedInUrl: string;
  instagramUrl: string;
  locationUrl: string;
  locationLabel: string;
  updatedAt?: string;
}

const DEFAULT_SETTINGS: SocialLinksSettings = {
  linkedInUrl: '',
  instagramUrl: '',
  locationUrl: '',
  locationLabel: '',
};

export function normalizeExternalUrl(
  raw: string
): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, url: '' };

  const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        ok: false,
        error: 'Only http:// or https:// links are allowed.',
      };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return {
      ok: false,
      error: `Invalid URL: "${trimmed}"`,
    };
  }
}

function mapRow(row: Record<string, unknown> | null): SocialLinksSettings {
  if (!row) return DEFAULT_SETTINGS;
  return {
    linkedInUrl: String(row.linkedin_url ?? ''),
    instagramUrl: String(row.instagram_url ?? ''),
    locationUrl: String(row.location_url ?? ''),
    locationLabel: String(row.location_label ?? ''),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export const siteSettingsService = {
  async getSocialLinks(): Promise<{
    ok: boolean;
    data: SocialLinksSettings;
    error?: string;
  }> {
    if (!supabase) {
      return {
        ok: false,
        data: DEFAULT_SETTINGS,
        error: MISSING_BACKEND_CONFIG_MESSAGE,
      };
    }

    const { data, error } = await supabase
      .from('site_settings')
      .select('id, linkedin_url, instagram_url, location_url, location_label, updated_at')
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      return { ok: false, data: DEFAULT_SETTINGS, error: error.message };
    }

    return {
      ok: true,
      data: mapRow((data as Record<string, unknown> | null) ?? null),
    };
  },

  async saveSocialLinks(input: SocialLinksSettings): Promise<{
    ok: boolean;
    data?: SocialLinksSettings;
    error?: string;
    message?: string;
  }> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const linkedIn = normalizeExternalUrl(input.linkedInUrl);
    if (!linkedIn.ok) {
      return { ok: false, error: `LinkedIn URL — ${linkedIn.error}` };
    }

    const instagram = normalizeExternalUrl(input.instagramUrl);
    if (!instagram.ok) {
      return { ok: false, error: `Instagram URL — ${instagram.error}` };
    }

    const location = normalizeExternalUrl(input.locationUrl);
    if (!location.ok) {
      return { ok: false, error: `Location URL — ${location.error}` };
    }

    const { data, error } = await supabase
      .from('site_settings')
      .upsert(
        {
          id: 'default',
          linkedin_url: linkedIn.url,
          instagram_url: instagram.url,
          location_url: location.url,
          location_label: input.locationLabel.trim(),
        },
        { onConflict: 'id' }
      )
      .select('id, linkedin_url, instagram_url, location_url, location_label, updated_at')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to save social and location links.',
      };
    }

    publishSyncTopic('settings');
    return {
      ok: true,
      data: mapRow(data as Record<string, unknown>),
      message: 'Social & location links saved and live on the About page.',
    };
  },
};
