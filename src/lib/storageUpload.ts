import { supabase } from './supabaseClient';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value?: string | null): value is string {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

export async function readImageFileAsDataUrl(
  file: File
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!file.type.startsWith('image/')) {
    return {
      ok: false,
      error: 'Please select a valid image file (PNG, JPG, WebP).',
    };
  }
  if (file.size > 5 * 1024 * 1024) {
    return {
      ok: false,
      error: 'Image exceeds 5 MB limit. Please select a smaller image.',
    };
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve({ ok: true, dataUrl: reader.result });
      } else {
        resolve({ ok: false, error: 'Could not read selected image.' });
      }
    };
    reader.onerror = () => {
      resolve({ ok: false, error: 'Failed to read selected image file.' });
    };
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;

  const mime = match[1].toLowerCase();
  const base64 = match[2];
  const ext =
    mime === 'image/webp'
      ? 'webp'
      : mime === 'image/png'
        ? 'png'
        : mime === 'image/jpeg' || mime === 'image/jpg'
          ? 'jpg'
          : 'png';

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mime }), ext };
}

/**
 * When Supabase is configured and url is a local data:image/* image,
 * uploads it to the public `avatars` Storage bucket and returns its public URL.
 */
export async function uploadImageDataUrlIfNeeded(
  url: string | undefined,
  folder: 'team' | 'faculty' | 'events' | 'workshops' | 'album',
  slugHint: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const clean = url?.trim() ?? '';
  if (!clean || !supabase || !clean.startsWith('data:image/')) {
    return { ok: true, url: clean };
  }

  const converted = dataUrlToBlob(clean);
  if (!converted) {
    return { ok: true, url: clean };
  }

  const safeSlug =
    slugHint
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'asset';
  const filePath = `${folder}/${safeSlug}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)}.${converted.ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('avatars')
    .upload(filePath, converted.blob, {
      contentType: converted.blob.type,
      upsert: true,
    });

  if (uploadErr) {
    return {
      ok: false,
      error: `Failed to upload image to Supabase Storage: ${uploadErr.message}`,
    };
  }

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  return { ok: true, url: data.publicUrl };
}

/**
 * Uploads a File (image or PDF) to the `member-files` Storage bucket inside `{memberId}/...`.
 */
export async function uploadMemberFileToStorage(
  memberId: string,
  file: File,
  folder: 'achievements' | 'projects' | 'certificates',
  options: { allowPdf?: boolean; maxMb?: number } = {}
): Promise<{ ok: true; url: string; fileName: string } | { ok: false; error: string }> {
  const { allowPdf = false, maxMb = 5 } = options;
  const isImage = file.type.startsWith('image/');
  const isPdf = allowPdf && file.type === 'application/pdf';

  if (!isImage && !isPdf) {
    return {
      ok: false,
      error: allowPdf
        ? 'Please upload an image (PNG, JPG, WebP) or PDF file.'
        : 'Please select a valid image file (PNG, JPG, WebP).',
    };
  }

  if (file.size > maxMb * 1024 * 1024) {
    return { ok: false, error: `File exceeds ${maxMb} MB upload limit.` };
  }

  if (!supabase) {
    return {
      ok: false,
      error: 'Supabase Storage is not configured.',
    };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || (isPdf ? 'pdf' : 'png');
  const filePath = `${memberId}/${folder}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('member-files')
    .upload(filePath, file, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadErr) {
    return {
      ok: false,
      error: `File upload failed: ${uploadErr.message}`,
    };
  }

  const { data } = supabase.storage.from('member-files').getPublicUrl(filePath);
  return { ok: true, url: data.publicUrl, fileName: file.name };
}

/**
 * Uploads a registration payment screenshot image to the `payment-proofs` bucket.
 */
export async function uploadPaymentScreenshotToStorage(
  file: File,
  folder: 'events' | 'workshops',
  slugHint: string
): Promise<{ ok: true; url: string; fileName: string } | { ok: false; error: string }> {
  if (!file.type.startsWith('image/')) {
    return {
      ok: false,
      error: 'Please upload a valid screenshot image (PNG, JPG, WebP).',
    };
  }
  if (file.size > 5 * 1024 * 1024) {
    return {
      ok: false,
      error: 'Screenshot exceeds 5 MB upload limit.',
    };
  }
  if (!supabase) {
    return {
      ok: false,
      error: 'Supabase Storage is not configured.',
    };
  }

  const safeSlug =
    slugHint
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'payment';
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const filePath = `${folder}/${safeSlug}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('payment-proofs')
    .upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return {
      ok: false,
      error: `Payment screenshot upload failed: ${uploadErr.message}`,
    };
  }

  const { data } = supabase.storage.from('payment-proofs').getPublicUrl(filePath);
  return { ok: true, url: data.publicUrl, fileName: file.name };
}
