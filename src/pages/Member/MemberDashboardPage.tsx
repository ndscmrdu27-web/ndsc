import { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  CalendarDays,
  Code2,
  FolderGit2,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { memberPortalService } from '../../services/memberPortalService';
import { eventsService } from '../../services/eventsService';
import { workshopsService } from '../../services/workshopsService';
import type { MemberActivityItem } from '../../types/community';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return 'M';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function MemberDashboardPage() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({
    achievements: 0,
    projects: 0,
    skills: 0,
    upcomingEvents: 0,
    upcomingWorkshops: 0,
  });
  const [activities, setActivities] = useState<MemberActivityItem[]>([]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadDashboard = async () => {
      const [achs, prjs, skls, acts, evtRes, wsRes] = await Promise.all([
        memberPortalService.listAchievements(user.id),
        memberPortalService.listProjects(user.id),
        memberPortalService.listSkills(user.id),
        memberPortalService.listActivities(user.id),
        eventsService.listPublishedEventsForPortal(),
        workshopsService.listPublishedWorkshopsForPortal(),
      ]);

      if (!active) return;

      setCounts({
        achievements: achs.length,
        projects: prjs.length,
        skills: skls.length,
        upcomingEvents: evtRes.ok ? evtRes.items.length : 0,
        upcomingWorkshops: wsRes.ok ? wsRes.items.length : 0,
      });
      setActivities(acts.slice(0, 8));
    };

    void loadDashboard();
    const unsub = subscribeSyncTopics(
      ['events', 'workshops', 'announcements', 'team', 'all'],
      () => {
        void loadDashboard();
      },
      ['events', 'workshops', 'member_achievements', 'member_projects', 'member_skills']
    );
    return () => {
      active = false;
      unsub();
    };
  }, [user]);

  if (!user) return null;

  const displayName = user.fullName || user.email || 'Member';
  const totalPrograms = counts.upcomingEvents + counts.upcomingWorkshops;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Personalized Member Header Card */}
      <Card interactive={false}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.1rem' }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                overflow: 'hidden',
                background: 'var(--surface-badge-strong)',
                border: '1px solid var(--border-default)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-display)',
                fontSize: '1.25rem',
                fontWeight: 700,
                color: 'var(--text-accent)',
                flexShrink: 0,
              }}
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={displayName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                />
              ) : (
                <span>{getInitials(user.fullName, user.email)}</span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <h1 style={{ fontSize: 'clamp(1.3rem, 2.4vw, 1.7rem)', fontWeight: 700 }}>
                Welcome back, {displayName}
              </h1>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                <span className="ndsc-badge">
                  {user.communityRole || 'Member'}
                </span>
                <span className="ndsc-badge ndsc-badge--neutral">
                  {user.membershipStatus || 'Active Member'}
                </span>
                <span className="ndsc-badge ndsc-badge--neutral">
                  Roll No: {user.studentId || 'Not set'}
                </span>
              </div>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                {user.institution || 'Institution not set'} &bull;{' '}
                {user.academicYear || 'Year of study not set'}
                {user.department ? ` • ${user.department}` : ''}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            <Button to="/member/profile" variant="secondary" size="sm" icon={<User size={14} />}>
              Profile
            </Button>
            <Button to="/member/achievements" variant="secondary" size="sm" icon={<Trophy size={14} />}>
              Achievements
            </Button>
            <Button to="/member/projects" variant="secondary" size="sm" icon={<FolderGit2 size={14} />}>
              Projects
            </Button>
            <Button to="/member/skills" variant="secondary" size="sm" icon={<Code2 size={14} />}>
              Skills
            </Button>
          </div>
        </div>
      </Card>

      {/* Dashboard Overview Cards (Actual Member Counts Only) */}
      <div className="ndsc-grid ndsc-grid--4">
        <Card>
          <div style={{ color: 'var(--text-accent)' }} aria-hidden="true">
            <Award size={20} />
          </div>
          <h2 className="ndsc-card__title" style={{ fontSize: '1.6rem' }}>
            {counts.achievements}
          </h2>
          <p className="ndsc-card__body">Total Achievements</p>
          <div className="ndsc-card__footer">
            <Button to="/member/achievements" variant="secondary" size="sm">
              Manage
            </Button>
          </div>
        </Card>

        <Card>
          <div style={{ color: 'var(--text-accent)' }} aria-hidden="true">
            <FolderGit2 size={20} />
          </div>
          <h2 className="ndsc-card__title" style={{ fontSize: '1.6rem' }}>
            {counts.projects}
          </h2>
          <p className="ndsc-card__body">Total Projects</p>
          <div className="ndsc-card__footer">
            <Button to="/member/projects" variant="secondary" size="sm">
              Manage
            </Button>
          </div>
        </Card>

        <Card>
          <div style={{ color: 'var(--text-accent)' }} aria-hidden="true">
            <Code2 size={20} />
          </div>
          <h2 className="ndsc-card__title" style={{ fontSize: '1.6rem' }}>
            {counts.skills}
          </h2>
          <p className="ndsc-card__body">Skills Added</p>
          <div className="ndsc-card__footer">
            <Button to="/member/skills" variant="secondary" size="sm">
              Manage
            </Button>
          </div>
        </Card>

        <Card>
          <div style={{ color: 'var(--text-accent)' }} aria-hidden="true">
            <CalendarDays size={20} />
          </div>
          <h2 className="ndsc-card__title" style={{ fontSize: '1.6rem' }}>
            {totalPrograms}
          </h2>
          <p className="ndsc-card__body">
            Upcoming Events / Workshops ({counts.upcomingEvents} &bull; {counts.upcomingWorkshops})
          </p>
          <div className="ndsc-card__footer">
            <Button to="/member/events" variant="secondary" size="sm">
              Explore
            </Button>
          </div>
        </Card>
      </div>

      {/* Recent Activity (Recorded Updates Only) */}
      <Card interactive={false}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <Activity size={18} style={{ color: 'var(--text-accent)' }} />
          <h2 className="ndsc-card__title">Recent Activity</h2>
        </div>

        {activities.length === 0 ? (
          <p className="ndsc-card__body">
            No activity recorded yet. Updates when you edit your profile or add
            achievements, projects, skills, or registrations will appear here.
          </p>
        ) : (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.35rem' }}>
            {activities.map((item) => (
              <li
                key={item.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  paddingBottom: '0.55rem',
                  borderBottom: '1px solid var(--border-subtle)',
                  fontSize: '0.92rem',
                }}
              >
                <div>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {item.actionLabel}:
                  </strong>{' '}
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {item.detail}
                  </span>
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
