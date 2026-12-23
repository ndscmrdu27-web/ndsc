import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { facultyService } from '../../services/facultyService';
import { teamService } from '../../services/teamService';
import type {
  CommunityMemberProfile,
  LeadershipProfile,
} from '../../types/community';
import { PageHeader } from '../../components/Shared/PageHeader';
import { SectionContainer } from '../../components/Shared/SectionContainer';
import { ProfileCard } from '../../components/Cards/ProfileCard';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/Shared/StatusStates';
import './TeamPage.css';

export function TeamPage() {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startX: 0, startScrollLeft: 0, moved: false });

  const [leaders, setLeaders] = useState<LeadershipProfile[]>([]);
  const [members, setMembers] = useState<CommunityMemberProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadTeam = useCallback(async () => {
    setLoadError('');
    const [leadRes, teamRes] = await Promise.all([
      facultyService.listPublishedLeadership(),
      teamService.listPublishedTeamMembers(),
    ]);
    if (!leadRes.ok) {
      setLoadError(leadRes.error ?? 'Failed to load faculty and HOD profiles.');
    } else {
      setLeaders(leadRes.items);
    }
    if (!teamRes.ok) {
      setLoadError(teamRes.error ?? 'Failed to load NDSC community team.');
    } else {
      setMembers(teamRes.items);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadTeam();
    return subscribeSyncTopics(
      ['team', 'leadership', 'all'],
      () => {
        void loadTeam();
      },
      ['team_members', 'leadership_faculty']
    );
  }, [loadTeam]);

  const { hodLeaders, coordinatorLeaders } = useMemo(() => {
    const isHod = (leader: LeadershipProfile) =>
      /\bhod\b|head of (?:the )?department/i.test(
        `${leader.roleTitle} ${leader.designation}`
      );
    return {
      hodLeaders: leaders.filter(isHod),
      coordinatorLeaders: leaders.filter((leader) => !isHod(leader)),
    };
  }, [leaders]);

  // Members arrive strictly sorted by designationOrder (position # 1..N).
  // Slide 1 renders positions 1–2 (default: President & Vice President); subsequent slides render 3 per slide.
  const memberSlides = useMemo<CommunityMemberProfile[][]>(() => {
    const slides: CommunityMemberProfile[][] = [];
    if (members.length === 0) return slides;

    slides.push(members.slice(0, 2));
    for (let i = 2; i < members.length; i += 3) {
      slides.push(members.slice(i, i + 3));
    }
    return slides;
  }, [members]);

  useEffect(() => {
    if (activeSlide >= memberSlides.length && memberSlides.length > 0) {
      setActiveSlide(0);
    }
  }, [activeSlide, memberSlides.length]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const bounded = Math.max(0, Math.min(memberSlides.length - 1, idx));
    setActiveSlide(bounded);
  };

  const goToSlide = (index: number) => {
    const bounded = Math.max(0, Math.min(memberSlides.length - 1, index));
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

  const handleMemberCardClick = (memberId: string) => {
    if (dragState.current.moved) {
      dragState.current.moved = false;
      return;
    }
    navigate(`/team/${memberId}`);
  };

  const renderLeaderCard = (leader: LeadershipProfile) => (
    <ProfileCard
      key={leader.id}
      roleBadge={leader.roleTitle}
      fullName={leader.fullName}
      position={leader.designation}
      department={leader.department}
      phoneNumber={leader.phoneNumber}
      bio={leader.bio}
      photoUrl={leader.photoUrl}
    />
  );

  return (
    <>
      <PageHeader title="OUR TEAM" centered />

      <SectionContainer
        title="Leadership and Faculty"
        subtitle="The supportive mentors guiding us ."
      >
        {leaders.length === 0 && !loading ? (
          <EmptyState
            icon={<Users size={22} />}
            title="No published faculty or HOD profiles"
            description="Published HOD and Faculty Coordinator profiles will appear here automatically."
          />
        ) : (
          <div className="ndsc-leadership-stack">
            {hodLeaders.length > 0 && (
              <div className="ndsc-leadership-row ndsc-leadership-row--hod">
                {hodLeaders.map(renderLeaderCard)}
              </div>
            )}
            {coordinatorLeaders.length > 0 && (
              <div className="ndsc-leadership-row ndsc-leadership-row--coordinators">
                {coordinatorLeaders.map(renderLeaderCard)}
              </div>
            )}
          </div>
        )}
      </SectionContainer>

      <SectionContainer
        title="Community Members"
        subtitle="Core student positions supporting workshops, events, and community operations."
        tinted
        action={
          memberSlides.length > 0 ? (
            <div className="ndsc-members-scroll-controls">
              <span className="ndsc-members-scroll-counter">
                {activeSlide + 1} / {memberSlides.length}
              </span>
              <button
                type="button"
                className="ndsc-members-scroll-btn"
                onClick={() => goToSlide(activeSlide - 1)}
                disabled={activeSlide <= 0}
                aria-label="Scroll community members left"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="ndsc-members-scroll-btn"
                onClick={() => goToSlide(activeSlide + 1)}
                disabled={activeSlide >= memberSlides.length - 1}
                aria-label="Scroll community members right"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          ) : undefined
        }
      >
        {loading ? (
          <LoadingState label="Loading NDSC community team..." />
        ) : loadError ? (
          <ErrorState description={loadError} />
        ) : memberSlides.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="No published community roles"
            description="Published NDSC team profiles will appear here automatically once approved."
          />
        ) : (
          <div
            ref={scrollRef}
            className={`ndsc-members-scroll ${isDragging ? 'ndsc-members-scroll--dragging' : ''
              }`}
            onScroll={handleScroll}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            {memberSlides.map((slideMembers, slideIndex) => {
              const gridClass =
                slideIndex === 0 && slideMembers.length <= 2
                  ? 'ndsc-members-slide__grid--2'
                  : slideMembers.length === 3
                    ? 'ndsc-members-slide__grid--3'
                    : 'ndsc-members-slide__grid--partial';

              return (
                <div key={slideIndex} className="ndsc-members-slide">
                  <div className={gridClass}>
                    {slideMembers.map((member) => (
                      <ProfileCard
                        key={member.id}
                        fullName={member.fullName}
                        position={member.position}
                        department={member.department}
                        phoneNumber={member.phoneNumber}
                        rollNumber={member.rollNumber}
                        bio={member.bio}
                        photoUrl={member.photoUrl}
                        showRollNumberSlot
                        onClick={() => handleMemberCardClick(member.id)}
                        ariaLabel={`View ${member.fullName} (${member.position}) portfolio in view-only mode`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionContainer>
    </>
  );
}
