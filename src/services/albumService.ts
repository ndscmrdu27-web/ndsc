import { MISSING_BACKEND_CONFIG_MESSAGE, supabase } from '../lib/supabaseClient';
import {
  uploadImageDataUrlIfNeeded,
  uploadImageFileToStorage,
} from '../lib/storageUpload';
import { publishSyncTopic } from '../lib/syncBus';
import type { PublishStatus } from '../types/community';

export interface AlbumPhotoRecord {
  id: string;
  imageUrl: string;
  caption: string;
  eventTag: string;
  status: PublishStatus;
  displayOrder: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AlbumPhotoInput {
  imageUrl: string;
  file?: File;
  caption: string;
  eventTag: string;
  status: PublishStatus;
  displayOrder?: number;
}

export interface AlbumEventCollection {
  eventName: string;
  slug: string;
  coverUrl: string;
  photoCount: number;
  photos: AlbumPhotoRecord[];
}

interface ListResult<T> {
  ok: boolean;
  items: T[];
  error?: string;
}

interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export function slugifyAlbumEvent(eventName: string): string {
  return (
    eventName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'event'
  );
}

export function groupAlbumPhotosByEvent(
  photos: AlbumPhotoRecord[]
): AlbumEventCollection[] {
  const bySlug = new Map<string, AlbumEventCollection>();

  for (const photo of photos) {
    const cleanName = photo.eventTag.trim();
    if (!cleanName) continue;
    const slug = slugifyAlbumEvent(cleanName);
    const existing = bySlug.get(slug);
    if (existing) {
      existing.photos.push(photo);
      existing.photoCount += 1;
    } else {
      bySlug.set(slug, {
        eventName: cleanName,
        slug,
        coverUrl: photo.imageUrl,
        photoCount: 1,
        photos: [photo],
      });
    }
  }

  return Array.from(bySlug.values());
}

function mapRow(row: Record<string, unknown>): AlbumPhotoRecord {
  return {
    id: String(row.id),
    imageUrl: String(row.image_url ?? ''),
    caption: String(row.caption ?? ''),
    eventTag: String(row.event_tag ?? ''),
    status: row.status === 'draft' ? 'draft' : 'published',
    displayOrder: Number(row.display_order ?? 0),
    createdAt: String(row.created_at ?? ''),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

async function resolveAlbumImageUpload(
  input: Pick<AlbumPhotoInput, 'imageUrl' | 'file'>,
  slugHint: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (input.file) {
    return uploadImageFileToStorage(input.file, 'album', slugHint);
  }
  return uploadImageDataUrlIfNeeded(input.imageUrl.trim(), 'album', slugHint);
}

export const albumService = {
  async listPublishedPhotos(): Promise<ListResult<AlbumPhotoRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('album_photos')
      .select('id, image_url, caption, event_tag, status, display_order, created_at, updated_at')
      .eq('status', 'published')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) => mapRow(row as Record<string, unknown>)),
    };
  },

  async listAllPhotosAdmin(): Promise<ListResult<AlbumPhotoRecord>> {
    if (!supabase) {
      return { ok: false, items: [], error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { data, error } = await supabase
      .from('album_photos')
      .select('id, image_url, caption, event_tag, status, display_order, created_at, updated_at')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, items: [], error: error.message };
    }

    return {
      ok: true,
      items: (data ?? []).map((row) => mapRow(row as Record<string, unknown>)),
    };
  },

  async createPhoto(input: AlbumPhotoInput): Promise<ActionResult<AlbumPhotoRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const cleanUrl = input.imageUrl.trim();
    if (!cleanUrl && !input.file) {
      return { ok: false, error: 'Please select or provide a photo.' };
    }

    const uploaded = await resolveAlbumImageUpload(
      input,
      input.eventTag || input.caption || 'album-photo'
    );
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }

    const { data, error } = await supabase
      .from('album_photos')
      .insert({
        image_url: uploaded.url,
        caption: input.caption.trim(),
        event_tag: input.eventTag.trim(),
        status: input.status,
        display_order: Number.isFinite(input.displayOrder)
          ? Number(input.displayOrder)
          : 0,
      })
      .select('id, image_url, caption, event_tag, status, display_order, created_at, updated_at')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to upload album photo.' };
    }

    publishSyncTopic('album');
    return {
      ok: true,
      data: mapRow(data as Record<string, unknown>),
      message: 'Photo added to album.',
    };
  },

  async createPhotosBatch(
    items: AlbumPhotoInput[]
  ): Promise<ActionResult<{ count: number }>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }
    if (items.length === 0) {
      return { ok: false, error: 'Please select at least one photo.' };
    }

    const rowsToInsert: Array<{
      image_url: string;
      caption: string;
      event_tag: string;
      status: PublishStatus;
      display_order: number;
    }> = [];

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const uploaded = await resolveAlbumImageUpload(
        item,
        `${item.eventTag || item.caption || 'album'}-${i + 1}`
      );
      if (!uploaded.ok) {
        return { ok: false, error: uploaded.error };
      }
      rowsToInsert.push({
        image_url: uploaded.url,
        caption: item.caption.trim(),
        event_tag: item.eventTag.trim(),
        status: item.status,
        display_order: Number.isFinite(item.displayOrder)
          ? Number(item.displayOrder)
          : 0,
      });
    }

    const { error } = await supabase.from('album_photos').insert(rowsToInsert);
    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('album');
    return {
      ok: true,
      data: { count: rowsToInsert.length },
      message:
        rowsToInsert.length === 1
          ? 'Photo added to album.'
          : `${rowsToInsert.length} photos added to album.`,
    };
  },

  async updatePhoto(
    id: string,
    input: AlbumPhotoInput
  ): Promise<ActionResult<AlbumPhotoRecord>> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const cleanUrl = input.imageUrl.trim();
    if (!cleanUrl && !input.file) {
      return { ok: false, error: 'Photo URL or uploaded image is required.' };
    }

    const uploaded = await resolveAlbumImageUpload(
      input,
      input.eventTag || input.caption || 'album-photo'
    );
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }

    const { data, error } = await supabase
      .from('album_photos')
      .update({
        image_url: uploaded.url,
        caption: input.caption.trim(),
        event_tag: input.eventTag.trim(),
        status: input.status,
        display_order: Number.isFinite(input.displayOrder)
          ? Number(input.displayOrder)
          : 0,
      })
      .eq('id', id)
      .select('id, image_url, caption, event_tag, status, display_order, created_at, updated_at')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Failed to update photo.' };
    }

    publishSyncTopic('album');
    return {
      ok: true,
      data: mapRow(data as Record<string, unknown>),
      message: 'Album photo updated.',
    };
  },

  async togglePhotoStatus(
    id: string,
    currentStatus: PublishStatus
  ): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const nextStatus: PublishStatus =
      currentStatus === 'published' ? 'draft' : 'published';
    const { error } = await supabase
      .from('album_photos')
      .update({ status: nextStatus })
      .eq('id', id);

    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('album');
    return { ok: true, message: `Photo marked ${nextStatus}.` };
  },

  async deletePhoto(id: string): Promise<ActionResult> {
    if (!supabase) {
      return { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE };
    }

    const { error } = await supabase.from('album_photos').delete().eq('id', id);
    if (error) {
      return { ok: false, error: error.message };
    }

    publishSyncTopic('album');
    return { ok: true, message: 'Photo deleted from album.' };
  },
};
