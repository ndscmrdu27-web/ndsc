import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { subscribeSyncTopics } from '../../lib/syncBus';
import {
  albumService,
  groupAlbumPhotosByEvent,
  type AlbumPhotoRecord,
} from '../../services/albumService';
import { Button } from '../../components/Buttons/Button';
import { Modal } from '../../components/Shared/Modal';
import { PageHeader } from '../../components/Shared/PageHeader';
import { SectionContainer } from '../../components/Shared/SectionContainer';
import { EmptyState, ErrorState, LoadingState } from '../../components/Shared/StatusStates';
import './AlbumPage.css';

const PHOTOS_PER_PAGE = 25; // 5x5 matrix grid per page

export function AlbumEventPage() {
  const { eventSlug = '' } = useParams<{ eventSlug: string }>();
  const [photos, setPhotos] = useState<AlbumPhotoRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [page, setPage] = useState(1);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const res = await albumService.listPublishedPhotos();
    if (!res.ok) {
      setLoadError(res.error ?? 'Failed to load event photos.');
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

  const collection = useMemo(() => {
    const grouped = groupAlbumPhotosByEvent(photos);
    const decodedSlug = decodeURIComponent(eventSlug).toLowerCase();
    return (
      grouped.find(
        (c) =>
          c.slug === decodedSlug ||
          c.eventName.trim().toLowerCase() === decodedSlug
      ) ?? null
    );
  }, [photos, eventSlug]);

  const eventPhotos = collection?.photos ?? [];
  const totalPages = Math.max(1, Math.ceil(eventPhotos.length / PHOTOS_PER_PAGE));

  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [page, totalPages]);

  const pagedPhotos = useMemo(() => {
    const start = (page - 1) * PHOTOS_PER_PAGE;
    return eventPhotos.slice(start, start + PHOTOS_PER_PAGE);
  }, [eventPhotos, page]);

  const activePhoto =
    activeIndex !== null && eventPhotos[activeIndex]
      ? eventPhotos[activeIndex]
      : null;

  useEffect(() => {
    if (activeIndex === null || eventPhotos.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % eventPhotos.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + eventPhotos.length) % eventPhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, eventPhotos.length]);

  return (
    <>
      <PageHeader
        title={collection?.eventName || 'Event Album'}
        description={
          collection
            ? `${collection.photoCount} ${collection.photoCount === 1 ? 'photo' : 'photos'} captured from ${collection.eventName}.`
            : undefined
        }
        actions={
          <Button to="/album" variant="outline-light" icon={<ArrowLeft size={15} />}>
            Back to Album
          </Button>
        }
      />

      <SectionContainer
        title={collection ? `${collection.eventName} Gallery` : 'Event Gallery'}
        subtitle="Click any photo to view full size."
        action={
          totalPages > 1 ? (
            <div className="ndsc-album-scroll-controls">
              <span className="ndsc-album-scroll-counter">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                className="ndsc-album-scroll-btn"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                aria-label="Previous 5x5 photo page"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="ndsc-album-scroll-btn"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                aria-label="Next 5x5 photo page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          ) : undefined
        }
      >
        {loading ? (
          <LoadingState label="Loading event photos..." />
        ) : loadError ? (
          <ErrorState description={loadError} />
        ) : !collection || eventPhotos.length === 0 ? (
          <EmptyState
            icon={<Images size={24} />}
            title="Event Album Not Found"
            description="This event gallery has no published photos yet."
            action={
              <Button to="/album" variant="primary" size="sm">
                Return to Album
              </Button>
            }
          />
        ) : (
          <div className="ndsc-album-5x5-grid">
            {pagedPhotos.map((photo, localIdx) => {
              const globalIdx = (page - 1) * PHOTOS_PER_PAGE + localIdx;
              return (
                <button
                  key={photo.id}
                  type="button"
                  className="ndsc-album-5x5-tile"
                  onClick={() => setActiveIndex(globalIdx)}
                  aria-label={
                    photo.caption ||
                    `${collection.eventName} photo ${globalIdx + 1}`
                  }
                >
                  <img
                    src={photo.imageUrl}
                    alt={
                      photo.caption ||
                      `${collection.eventName} photo ${globalIdx + 1}`
                    }
                    className="ndsc-album-5x5-tile__img"
                    loading="lazy"
                  />
                  {photo.caption && (
                    <span className="ndsc-album-5x5-tile__caption">
                      {photo.caption}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </SectionContainer>

      <Modal
        open={Boolean(activePhoto)}
        onClose={() => setActiveIndex(null)}
        title={collection?.eventName || 'Event Photo'}
      >
        {activePhoto && (
          <div className="ndsc-album-lightbox">
            <div className="ndsc-album-lightbox__stage">
              <img
                src={activePhoto.imageUrl}
                alt={activePhoto.caption || collection?.eventName || 'Event Photo'}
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
                {(activeIndex ?? 0) + 1} of {eventPhotos.length}
              </span>
              {eventPhotos.length > 1 && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<ChevronLeft size={15} />}
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev === null
                          ? null
                          : (prev - 1 + eventPhotos.length) % eventPhotos.length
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
                        prev === null ? null : (prev + 1) % eventPhotos.length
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
    </>
  );
}
