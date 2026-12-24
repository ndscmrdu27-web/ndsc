import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  CheckCircle2,
  EyeOff,
  FolderPlus,
  Images,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import {
  albumService,
  type AlbumPhotoRecord,
} from '../../services/albumService';
import { eventsService } from '../../services/eventsService';
import type { PublishStatus } from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';

interface DraftUploadItem {
  previewUrl: string;
  file: File;
  fileName: string;
  caption: string;
}

type UploadTargetMode = 'event' | 'general';

export function AdminAlbumPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();

  const [photos, setPhotos] = useState<AlbumPhotoRecord[]>([]);
  const [knownEventNames, setKnownEventNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Event Album option vs general photo upload
  const [uploadMode, setUploadMode] = useState<UploadTargetMode>('event');
  const [eventTag, setEventTag] = useState('');
  const [status, setStatus] = useState<PublishStatus>('published');
  const [displayOrder, setDisplayOrder] = useState(0);

  // Single edit / URL mode
  const [singleUrl, setSingleUrl] = useState('');
  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [singleCaption, setSingleCaption] = useState('');

  // Multi-file dump queue (when adding new photos)
  const [queuedFiles, setQueuedFiles] = useState<DraftUploadItem[]>([]);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const revokeUrl = (url: string) => {
    if (url.startsWith('blob:') && objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  };

  const revokeAllObjectUrls = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current.clear();
  }, []);

  useEffect(() => revokeAllObjectUrls, [revokeAllObjectUrls]);

  const loadPhotos = useCallback(async () => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const [albumRes, eventsRes] = await Promise.all([
      albumService.listAllPhotosAdmin(),
      eventsService.listAllEventsAdmin(),
    ]);
    if (!albumRes.ok) {
      setError(albumRes.error ?? 'Failed to load album photos.');
    } else {
      setPhotos(albumRes.items);
    }
    const eventTitles = eventsRes.ok
      ? eventsRes.items.map((ev) => ev.title.trim()).filter(Boolean)
      : [];
    const albumEventTags = albumRes.ok
      ? albumRes.items.map((p) => p.eventTag.trim()).filter(Boolean)
      : [];
    setKnownEventNames(Array.from(new Set([...albumEventTags, ...eventTitles])));
    setLoading(false);
  }, [isBackendConfigured]);

  useEffect(() => {
    void loadPhotos();
    return subscribeSyncTopics(
      ['album', 'events', 'all'],
      () => {
        void loadPhotos();
      },
      ['album_photos', 'events']
    );
  }, [loadPhotos]);

  const existingAlbumEvents = useMemo(
    () =>
      Array.from(
        new Set(photos.map((p) => p.eventTag.trim()).filter(Boolean))
      ),
    [photos]
  );

  const resetForm = () => {
    revokeAllObjectUrls();
    setEditingId(null);
    setUploadMode('event');
    setEventTag('');
    setStatus('published');
    setDisplayOrder(0);
    setSingleUrl('');
    setSingleFile(null);
    setSingleCaption('');
    setQueuedFiles([]);
  };

  const startCreate = (presetEventName?: string) => {
    resetForm();
    if (presetEventName) {
      setUploadMode('event');
      setEventTag(presetEventName);
    }
    setDisplayOrder(photos.length + 1);
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const startEdit = (photo: AlbumPhotoRecord) => {
    revokeAllObjectUrls();
    setEditingId(photo.id);
    const hasEvent = Boolean(photo.eventTag.trim());
    setUploadMode(hasEvent ? 'event' : 'general');
    setEventTag(photo.eventTag);
    setStatus(photo.status);
    setDisplayOrder(photo.displayOrder);
    setSingleUrl(photo.imageUrl);
    setSingleFile(null);
    setSingleCaption(photo.caption);
    setQueuedFiles([]);
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError('');

    const invalid = files.find((f) => !f.type.startsWith('image/'));
    if (invalid) {
      setError(`"${invalid.name}" is not a valid image file (PNG, JPG, WebP).`);
      e.target.value = '';
      return;
    }

    if (editingId) {
      const file = files[0];
      revokeUrl(singleUrl);
      const previewUrl = URL.createObjectURL(file);
      objectUrlsRef.current.add(previewUrl);
      setSingleFile(file);
      setSingleUrl(previewUrl);
      e.target.value = '';
      return;
    }

    const loaded: DraftUploadItem[] = files.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      objectUrlsRef.current.add(previewUrl);
      return {
        previewUrl,
        file,
        fileName: file.name,
        caption: singleCaption,
      };
    });
    setQueuedFiles((prev) => [...prev, ...loaded]);
    e.target.value = '';
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!isBackendConfigured) {
      setError(missingConfigMessage);
      return;
    }

    const resolvedEventTag = uploadMode === 'event' ? eventTag.trim() : '';
    if (uploadMode === 'event' && !resolvedEventTag) {
      setError('Please enter or choose an Event Name for this Event Album card.');
      return;
    }

    setSaving(true);
    if (editingId) {
      const res = await albumService.updatePhoto(editingId, {
        imageUrl: singleFile ? '' : singleUrl,
        file: singleFile ?? undefined,
        caption: singleCaption,
        eventTag: resolvedEventTag,
        status,
        displayOrder,
      });
      setSaving(false);
      if (!res.ok) {
        setError(res.error ?? 'Failed to update album photo.');
        return;
      }
      setFeedback(res.message ?? 'Album photo updated.');
    } else if (queuedFiles.length > 0) {
      const batch = queuedFiles.map((q, idx) => ({
        imageUrl: '',
        file: q.file,
        caption: q.caption.trim() || singleCaption.trim(),
        eventTag: resolvedEventTag,
        status,
        displayOrder: displayOrder + idx,
      }));
      const res = await albumService.createPhotosBatch(batch);
      setSaving(false);
      if (!res.ok) {
        setError(res.error ?? 'Failed to upload photos.');
        return;
      }
      setFeedback(
        resolvedEventTag
          ? `${res.message ?? 'Photos uploaded.'} Separate Event Album card "${resolvedEventTag}" updated on the Album page.`
          : res.message ?? 'Photos uploaded.'
      );
    } else {
      if (!singleUrl.trim() && !singleFile) {
        setSaving(false);
        setError('Please upload one or more images or enter an image URL.');
        return;
      }
      const res = await albumService.createPhoto({
        imageUrl: singleFile ? '' : singleUrl,
        file: singleFile ?? undefined,
        caption: singleCaption,
        eventTag: resolvedEventTag,
        status,
        displayOrder,
      });
      setSaving(false);
      if (!res.ok) {
        setError(res.error ?? 'Failed to save photo.');
        return;
      }
      setFeedback(
        resolvedEventTag
          ? `${res.message ?? 'Photo added.'} Event Album card "${resolvedEventTag}" updated on the Album page.`
          : res.message ?? 'Photo added to album.'
      );
    }

    setShowForm(false);
    resetForm();
    await loadPhotos();
  };

  const handleToggleStatus = async (photo: AlbumPhotoRecord) => {
    setError('');
    setFeedback('');
    const res = await albumService.togglePhotoStatus(photo.id, photo.status);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update visibility.');
      return;
    }
    setFeedback(res.message ?? 'Visibility updated.');
    await loadPhotos();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await albumService.deletePhoto(id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to delete photo.');
      return;
    }
    setFeedback(res.message ?? 'Photo deleted.');
    await loadPhotos();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>
            Album Management
          </h1>
          <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem', maxWidth: 720 }}>
            Upload unlimited-size photos to the scrollable Album carousel or create a dedicated Event Album card that opens all photos of that event in a 5×5 grid.
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          icon={<Plus size={15} />}
          onClick={() => startCreate()}
          disabled={!isBackendConfigured}
        >
          Upload Photo(s)
        </Button>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {existingAlbumEvents.length > 0 && !showForm && (
        <Card interactive={false}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <h2 className="ndsc-card__title" style={{ marginBottom: '0.15rem' }}>
                Active Event Album Cards ({existingAlbumEvents.length})
              </h2>
              <p className="ndsc-card__body" style={{ fontSize: '0.88rem' }}>
                Click an event below to upload more photos directly into its 5×5 event gallery.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {existingAlbumEvents.map((evName) => (
                <Button
                  key={evName}
                  size="sm"
                  variant="secondary"
                  icon={<FolderPlus size={14} />}
                  onClick={() => startCreate(evName)}
                >
                  + {evName}
                </Button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {showForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingId ? 'Edit Album Photo' : 'Upload Album Photo(s)'}
          </h2>
          <form
            onSubmit={handleSave}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}
          >
            {/* Destination Mode Option: Event Card vs General Gallery */}
            <div className="ndsc-field">
              <span className="ndsc-field__label">Album Destination</span>
              <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                <Button
                  type="button"
                  size="sm"
                  variant={uploadMode === 'event' ? 'primary' : 'secondary'}
                  icon={<FolderPlus size={14} />}
                  onClick={() => setUploadMode('event')}
                >
                  Create / Add to Event Card (5×5 Gallery)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={uploadMode === 'general' ? 'primary' : 'secondary'}
                  icon={<Images size={14} />}
                  onClick={() => setUploadMode('general')}
                >
                  General Album Carousel Only
                </Button>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--admin-text-secondary)' }}>
                {uploadMode === 'event'
                  ? 'Creates a separate Event Card with the Event Name on the Album page. Clicking that card opens its photos in 5×5 format.'
                  : 'Adds photos directly to the scrollable Album carousel without a separate event card.'}
              </span>
            </div>

            <div className="ndsc-grid ndsc-grid--2">
              {uploadMode === 'event' && (
                <label className="ndsc-field">
                  <span className="ndsc-field__label">
                    Event Name (Creates Separate Event Card) *
                  </span>
                  <input
                    type="text"
                    list="ndsc-album-event-names"
                    className="ndsc-input"
                    value={eventTag}
                    onChange={(e) => setEventTag(e.target.value)}
                    placeholder="e.g. Data Science Summit 2026"
                    required
                  />
                  <datalist id="ndsc-album-event-names">
                    {knownEventNames.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </label>
              )}

              <div className="ndsc-grid ndsc-grid--2">
                <label className="ndsc-field">
                  <span className="ndsc-field__label">Visibility</span>
                  <select
                    className="ndsc-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PublishStatus)}
                  >
                    <option value="published">Published (Public)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </label>

                <label className="ndsc-field">
                  <span className="ndsc-field__label">Display Order</span>
                  <input
                    type="number"
                    className="ndsc-input"
                    value={displayOrder}
                    onChange={(e) =>
                      setDisplayOrder(Number(e.target.value) || 0)
                    }
                  />
                </label>
              </div>
            </div>

            <div className="ndsc-field">
              <span className="ndsc-field__label">
                {editingId
                  ? 'Replace Photo (Any File Size or URL)'
                  : 'Select Photos to Upload (Single or Multiple, Any File Size) or Paste URL'}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <label
                  htmlFor="album-photo-upload"
                  className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                  style={{ cursor: 'pointer' }}
                >
                  <Upload size={14} />
                  <span>{editingId ? 'Choose Photo' : 'Select Photo(s)'}</span>
                </label>
                <input
                  id="album-photo-upload"
                  type="file"
                  accept="image/*"
                  multiple={!editingId}
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                {queuedFiles.length > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      revokeAllObjectUrls();
                      setQueuedFiles([]);
                    }}
                  >
                    Clear Selected ({queuedFiles.length})
                  </Button>
                )}
              </div>

              {(editingId || queuedFiles.length === 0) && (
                <input
                  type="url"
                  className="ndsc-input"
                  value={singleFile ? '' : singleUrl}
                  onChange={(e) => {
                    setSingleFile(null);
                    setSingleUrl(e.target.value);
                  }}
                  placeholder="https://... (optional if uploading files above)"
                  style={{ marginTop: '0.45rem' }}
                />
              )}
            </div>

            {queuedFiles.length > 0 ? (
              <div className="ndsc-grid ndsc-grid--3">
                {queuedFiles.map((item, idx) => (
                  <div
                    key={`${item.fileName}-${idx}`}
                    style={{
                      border: '1px solid var(--admin-card-border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.65rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                    }}
                  >
                    <img
                      src={item.previewUrl}
                      alt={item.fileName}
                      style={{
                        width: '100%',
                        height: 120,
                        objectFit: 'cover',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    />
                    <input
                      type="text"
                      className="ndsc-input"
                      value={item.caption}
                      onChange={(e) =>
                        setQueuedFiles((prev) =>
                          prev.map((p, i) =>
                            i === idx ? { ...p, caption: e.target.value } : p
                          )
                        )
                      }
                      placeholder="Caption for this photo"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Trash2 size={13} />}
                      onClick={() => {
                        revokeUrl(item.previewUrl);
                        setQueuedFiles((prev) =>
                          prev.filter((_, i) => i !== idx)
                        );
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {singleUrl && (
                  <img
                    src={singleUrl}
                    alt="Album preview"
                    style={{
                      width: '100%',
                      maxWidth: 280,
                      height: 160,
                      objectFit: 'cover',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--admin-card-border)',
                    }}
                  />
                )}

                <label className="ndsc-field">
                  <span className="ndsc-field__label">Caption (Optional)</span>
                  <textarea
                    rows={2}
                    className="ndsc-textarea"
                    value={singleCaption}
                    onChange={(e) => setSingleCaption(e.target.value)}
                    placeholder="Write a caption describing this moment..."
                  />
                </label>
              </>
            )}

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving
                  ? 'Uploading...'
                  : editingId
                    ? 'Update Photo'
                    : queuedFiles.length > 1
                      ? `Upload ${queuedFiles.length} Photos`
                      : 'Save Photo'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Loading album photos..." />
      ) : photos.length === 0 ? (
        <EmptyState
          icon={<Images size={22} />}
          title="No album photos yet"
          description="Click Upload Photo(s) above to create Event Album cards and add community photos."
        />
      ) : (
        <div className="ndsc-grid ndsc-grid--3">
          {photos.map((photo) => (
            <Card key={photo.id} interactive={false}>
              <img
                src={photo.imageUrl}
                alt={photo.caption || 'Album photo'}
                style={{
                  width: 'calc(100% + 3rem)',
                  margin: '-1.5rem -1.5rem 0.25rem',
                  height: 175,
                  objectFit: 'cover',
                  borderBottom: '1px solid var(--admin-card-border)',
                }}
              />
              <div className="ndsc-card__meta-row">
                <span className="ndsc-badge">
                  {photo.eventTag || 'General'}
                </span>
                <span className="ndsc-badge ndsc-badge--neutral">
                  {photo.status} &bull; #{photo.displayOrder}
                </span>
              </div>
              <p className="ndsc-card__body" style={{ minHeight: 42 }}>
                {photo.caption || 'No caption added.'}
              </p>
              <div className="ndsc-card__footer">
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Pencil size={13} />}
                    onClick={() => startEdit(photo)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={
                      photo.status === 'published' ? (
                        <EyeOff size={13} />
                      ) : (
                        <CheckCircle2 size={13} />
                      )
                    }
                    onClick={() => void handleToggleStatus(photo)}
                  >
                    {photo.status === 'published' ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Trash2 size={13} />}
                    onClick={() => void handleDelete(photo.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
