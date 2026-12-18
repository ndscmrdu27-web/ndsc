import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { albumService, type AlbumPhotoRecord } from '../../services/albumService';
import { Button } from '../../components/Buttons/Button';
import { Modal } from '../../components/Shared/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/Shared/StatusStates';
import '../Shared/ProgramListing.css';
import './AlbumPage.css';

export function AlbumPage() {
  const [photos, setPhotos] = useState<AlbumPhotoRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const res = await albumService.listPublishedPhotos();
    if (!res.ok) {
      setLoadError(res.error ?? 'Failed to load album photos.');
    } else {
      setPhotos(res.items);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    return subscribeSyncTopics(
      ['album', 'all'],
      () => {
        void load();
      },
      ['album_photos']
    );
  }, [load]);

  const tags = useMemo(() => {
    const unique = Array.from(
      new Set(photos.map((p) => p.eventTag.trim()).filter(Boolean))
    );
    return unique.length > 0 ? ['All', ...unique] : [];
  }, [photos]);

  const visiblePhotos = useMemo(() => {
    if (selectedTag === 'All') return photos;
    return photos.filter((p) => p.eventTag.trim() === selectedTag);
  }, [photos, selectedTag]);

  const activePhoto =
    activeIndex !== null && visiblePhotos[activeIndex]
      ? visiblePhotos[activeIndex]
      : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % visiblePhotos.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, visiblePhotos.length]);

  return (
    <div className="ndsc-program-page">
      <header className="ndsc-program-header">
        <div className="ndsc-container">
          <div className="ndsc-program-header__inner">
            <h1 className="ndsc-program-header__title">ALBUM</h1>
          </div>
        </div>
      </header>

      <div className="ndsc-program-body">
        <div className="ndsc-container">
          {loading ? (
            <LoadingState label="Loading album photos..." />
          ) : loadError ? (
            <ErrorState description={loadError} />
          ) : photos.length === 0 ? (
            <EmptyState
              icon={<Images size={24} />}
              title="No Photos Yet"
              description="Event, workshop, and community memories uploaded by NDSC admins will appear here."
            />
          ) : (
            <>
              {tags.length > 0 && (
                <div className="ndsc-album-filters" role="tablist" aria-label="Filter photos by event">
                  {tags.map((tag) => (
                    <Button
                      key={tag}
                      size="sm"
                      variant={selectedTag === tag ? 'white' : 'outline-light'}
                      onClick={() => {
                        setSelectedTag(tag);
                        setActiveIndex(null);
                      }}
                    >
                      {tag}
                    </Button>
                  ))}
                </div>
              )}

              <div className="ndsc-album-grid">
                {visiblePhotos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    className="ndsc-album-card"
                    onClick={() => setActiveIndex(index)}
                  >
                    <div className="ndsc-album-card__media">
                      <img
                        src={photo.imageUrl}
                        alt={photo.caption || photo.eventTag || 'NDSC Album Photo'}
                        className="ndsc-album-card__img"
                        loading="lazy"
                      />
                    </div>
                    {(photo.eventTag || photo.caption) && (
                      <div className="ndsc-album-card__body">
                        {photo.eventTag && (
                          <span className="ndsc-badge" style={{ alignSelf: 'flex-start' }}>
                            {photo.eventTag}
                          </span>
                        )}
                        {photo.caption && (
                          <p className="ndsc-album-card__caption">{photo.caption}</p>
                        )}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(activePhoto)}
        onClose={() => setActiveIndex(null)}
        title={activePhoto?.eventTag || 'Album Photo'}
      >
        {activePhoto && (
          <div className="ndsc-album-lightbox">
            <div className="ndsc-album-lightbox__stage">
              <img
                src={activePhoto.imageUrl}
                alt={activePhoto.caption || activePhoto.eventTag || 'NDSC Album Photo'}
                className="ndsc-album-lightbox__img"
              />
            </div>

            {activePhoto.caption && (
              <p style={{ color: 'var(--text-primary)', lineHeight: 1.55, fontSize: '1rem' }}>
                {activePhoto.caption}
              </p>
            )}

            <div className="ndsc-album-lightbox__nav">
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {(activeIndex ?? 0) + 1} of {visiblePhotos.length}
              </span>
              {visiblePhotos.length > 1 && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<ChevronLeft size={15} />}
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev === null
                          ? null
                          : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
                      )
                    }
                  >
                    Prev
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    iconRight={<ChevronRight size={15} />}
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev === null ? null : (prev + 1) % visiblePhotos.length
                      )
                    }
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
