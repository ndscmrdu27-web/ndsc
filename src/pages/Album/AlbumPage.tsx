import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, FolderOpen, Images } from 'lucide-react';
import { subscribeSyncTopics } from '../../lib/syncBus';
import {
  albumService,
  groupAlbumPhotosByEvent,
  type AlbumEventCollection,
  type AlbumPhotoRecord,
} from '../../services/albumService';
import { Button } from '../../components/Buttons/Button';
import { Modal } from '../../components/Shared/Modal';
import { PageHeader } from '../../components/Shared/PageHeader';
import { SectionContainer } from '../../components/Shared/SectionContainer';
import { EmptyState, ErrorState, LoadingState } from '../../components/Shared/StatusStates';
import './AlbumPage.css';

function chunkIntoSlides<T>(items: T[], perSlide = 3): T[][] {
  const slides: T[][] = [];
  for (let i = 0; i < items.length; i += perSlide) {
    slides.push(items.slice(i, i + perSlide));
  }
  return slides;
}

interface CarouselShellProps<T> {
  title: string;
  subtitle: string;
  tinted?: boolean;
  items: T[];
  renderItem: (item: T, absoluteIndex: number, guardClick: () => boolean) => ReactNode;
  ariaPrefix: string;
}

function AlbumCarouselSection<T>({
  title,
  subtitle,
  tinted = false,
  items,
  renderItem,
  ariaPrefix,
}: CarouselShellProps<T>) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startX: 0, startScrollLeft: 0, moved: false });

  const slides = useMemo(() => chunkIntoSlides(items, 3), [items]);

  useEffect(() => {
    if (activeSlide >= slides.length && slides.length > 0) {
      setActiveSlide(0);
    }
  }, [activeSlide, slides.length]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const bounded = Math.max(0, Math.min(slides.length - 1, idx));
    setActiveSlide(bounded);
  };

  const goToSlide = (index: number) => {
    const bounded = Math.max(0, Math.min(slides.length - 1, index));
    setActiveSlide(bounded);
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ left: bounded * el.clientWidth, behavior: 'smooth' });
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    dragState.current = {
      startX: e.clientX,
      startScrollLeft: el?.scrollLeft ?? 0,
      moved: false,
    };
    if (!el || e.pointerType === 'touch') return;
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 6) {
      dragState.current.moved = true;
    }
    if (!isDragging || !scrollRef.current) return;
    scrollRef.current.scrollLeft = dragState.current.startScrollLeft - dx;
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const consumeMovedGuard = () => {
    if (dragState.current.moved) {
      dragState.current.moved = false;
      return true;
    }
    return false;
  };

  return (
    <SectionContainer
      title={title}
      subtitle={subtitle}
      tinted={tinted}
      action={
        slides.length > 0 ? (
          <div className="ndsc-album-scroll-controls">
            <span className="ndsc-album-scroll-counter">
              {activeSlide + 1} / {slides.length}
            </span>
            <button
              type="button"
              className="ndsc-album-scroll-btn"
              onClick={() => goToSlide(activeSlide - 1)}
              disabled={activeSlide <= 0}
              aria-label={`Scroll ${ariaPrefix} left`}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="ndsc-album-scroll-btn"
              onClick={() => goToSlide(activeSlide + 1)}
              disabled={activeSlide >= slides.length - 1}
              aria-label={`Scroll ${ariaPrefix} right`}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        ) : undefined
      }
    >
      <div
        ref={scrollRef}
        className={`ndsc-album-scroll ${
          isDragging ? 'ndsc-album-scroll--dragging' : ''
        }`}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {slides.map((slideItems, slideIdx) => {
          const gridClass =
            slideItems.length === 3
              ? 'ndsc-album-slide__grid--3'
              : 'ndsc-album-slide__grid--partial';

          return (
            <div key={slideIdx} className="ndsc-album-slide">
              <div className={gridClass}>
                {slideItems.map((item, itemIdx) =>
                  renderItem(item, slideIdx * 3 + itemIdx, consumeMovedGuard)
                )}
              </div>
            </div>
          );
        })}
      </div>
    </SectionContainer>
  );
}

export function AlbumPage() {
  const navigate = useNavigate();
  const [photos, setPhotos] = useState<AlbumPhotoRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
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

  const eventCollections = useMemo<AlbumEventCollection[]>(
    () => groupAlbumPhotosByEvent(photos),
    [photos]
  );

  const activePhoto =
    activeIndex !== null && photos[activeIndex] ? photos[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null || photos.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % photos.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, photos.length]);

  return (
    <>
      <PageHeader title="ALBUM" centered />

      {loading ? (
        <SectionContainer title="Community Album">
          <LoadingState label="Loading album photos..." />
        </SectionContainer>
      ) : loadError ? (
        <SectionContainer title="Community Album">
          <ErrorState description={loadError} />
        </SectionContainer>
      ) : photos.length === 0 ? (
        <SectionContainer title="Community Album">
          <EmptyState
            icon={<Images size={24} />}
            title="No Photos Yet"
            description="Event, workshop, and community memories uploaded by NDSC admins will appear here."
          />
        </SectionContainer>
      ) : (
        <>
          {eventCollections.length > 0 && (
            <AlbumCarouselSection
              title="Event Albums"
              subtitle="Click any event card to explore all photos from that event in a 5×5 gallery."
              items={eventCollections}
              ariaPrefix="event albums"
              renderItem={(collection, _, guardClick) => (
                <article
                  key={collection.slug}
                  className="ndsc-album-card ndsc-album-card--event"
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${collection.eventName} event gallery (${collection.photoCount} photos)`}
                  onClick={() => {
                    if (guardClick()) return;
                    navigate(`/album/${collection.slug}`);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/album/${collection.slug}`);
                    }
                  }}
                >
                  <div className="ndsc-album-card__media">
                    <img
                      src={collection.coverUrl}
                      alt={collection.eventName}
                      className="ndsc-album-card__img"
                      loading="lazy"
                    />
                  </div>
                  <div className="ndsc-album-card__body">
                    <div className="ndsc-album-card__meta">
                      <span className="ndsc-badge">
                        <FolderOpen size={12} aria-hidden="true" />
                        <span>
                          {collection.photoCount}{' '}
                          {collection.photoCount === 1 ? 'Photo' : 'Photos'}
                        </span>
                      </span>
                    </div>
                    <h3 className="ndsc-album-card__title">{collection.eventName}</h3>
                    <span className="ndsc-album-card__cta">
                      <span>View 5×5 Event Gallery</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </article>
              )}
            />
          )}

          <AlbumCarouselSection
            title="Community Photos"
            subtitle="Moments captured across NDSC workshops, technical sessions, and community gatherings."
            tinted={eventCollections.length > 0}
            items={photos}
            ariaPrefix="community photos"
            renderItem={(photo, absIdx, guardClick) => (
              <article
                key={photo.id}
                className="ndsc-album-card"
                role="button"
                tabIndex={0}
                aria-label={photo.caption || photo.eventTag || 'View full-size album photo'}
                onClick={() => {
                  if (guardClick()) return;
                  setActiveIndex(absIdx);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIndex(absIdx);
                  }
                }}
              >
                <div className="ndsc-album-card__media">
                  <img
                    src={photo.imageUrl}
                    alt={photo.caption || photo.eventTag || 'NDSC Album Photo'}
                    className="ndsc-album-card__img"
                    loading="lazy"
                  />
                </div>
                <div className="ndsc-album-card__body">
                  {photo.eventTag && (
                    <span className="ndsc-badge" style={{ alignSelf: 'flex-start' }}>
                      {photo.eventTag}
                    </span>
                  )}
                  <p className="ndsc-album-card__caption">
                    {photo.caption || 'NDSC Community Moment'}
                  </p>
                </div>
              </article>
            )}
          />
        </>
      )}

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
                {(activeIndex ?? 0) + 1} of {photos.length}
              </span>
              {photos.length > 1 && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<ChevronLeft size={15} />}
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev === null
                          ? null
                          : (prev - 1 + photos.length) % photos.length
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
                        prev === null ? null : (prev + 1) % photos.length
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
