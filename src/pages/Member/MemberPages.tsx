import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ExternalLink,
  Pencil,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { adminService, type AnnouncementRecord } from '../../services/adminService';
import { memberPortalService } from '../../services/memberPortalService';
import { eventsService } from '../../services/eventsService';
import { workshopsService } from '../../services/workshopsService';
import type {
  EventRegistrationRecord,
  IssuedCertificateRecord,
  WorkshopRegistrationRecord,
} from '../../types/community';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';

export { MemberDashboardPage } from './MemberDashboardPage';
export { MemberAchievementsPage } from './MemberAchievementsPage';
export { MemberProjectsPage } from './MemberProjectsPage';
export { MemberSkillsPage } from './MemberSkillsPage';
export { MemberEventsPage, MemberWorkshopsPage } from './MemberProgramsPages';
export { MemberTeamProfilePage } from './MemberTeamProfilePage';

export function MemberProfilePage() {
  const { user } = useAuth();

  if (!user) return null;

  const personalFields = [
    { label: 'Full Name', value: user.fullName || 'Not provided' },
    { label: 'Email Address', value: user.email || 'Not provided' },
    { label: 'Phone Number', value: user.phone || 'Not provided' },
    { label: 'Date of Birth', value: user.dateOfBirth || 'Not provided' },
    { label: 'Location', value: user.location || 'Not provided' },
  ];

  const academicFields = [
    { label: 'Institution / College', value: user.institution || 'Not provided' },
    { label: 'Department', value: user.department || 'Not provided' },
    { label: 'Degree / Course', value: user.degreeCourse || 'Not provided' },
    { label: 'Current Year of Study', value: user.academicYear || 'Not provided' },
    { label: 'Graduation Year', value: user.graduationYear || 'Not provided' },
    { label: 'Roll Number', value: user.studentId || 'Not provided' },
    { label: 'Section', value: user.section || 'Not provided' },
  ];

  const linkItems = [
    { label: 'LinkedIn Profile', url: user.linkedInUrl },
    { label: 'GitHub Profile', url: user.githubUrl },
    { label: 'Portfolio Website', url: user.portfolioUrl },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>My Profile</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Personal, academic, and professional NDSC member profile.
          </p>
        </div>

        <Button
          to="/member/profile/edit"
          variant="primary"
          icon={<Pencil size={15} />}
        >
          Edit Profile
        </Button>
      </div>

      {!user.studentId.trim() && (
        <div
          className="ndsc-alert ndsc-alert--warning"
          role="status"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <span>
            Add your <strong>Roll Number</strong> in Edit Profile to link your member details, achievements, projects, and skills to your Our Team card.
          </span>
          <Button to="/member/profile/edit" size="sm" variant="primary">
            Add Roll Number
          </Button>
        </div>
      )}

      {/* Header Summary */}
      <Card interactive={false}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '1.25rem',
            paddingBottom: '1rem',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: '50%',
              overflow: 'hidden',
              background: 'var(--surface-badge-strong)',
              border: '1px solid var(--border-default)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName || 'Member photograph'}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
              />
            ) : (
              <User size={30} color="var(--text-accent)" />
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>
              {user.fullName || 'Member'}
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              {user.institution || 'Institution not set'} &bull;{' '}
              {user.department || 'Department not set'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              <span className="ndsc-badge">Role: {user.role} (Read-Only)</span>
              <span className="ndsc-badge ndsc-badge--neutral">
                {user.membershipStatus || 'Active Member'}
              </span>
            </div>
          </div>
        </div>

        <h3 className="ndsc-card__title" style={{ marginTop: '0.5rem' }}>
          Personal Information
        </h3>
        <div className="ndsc-grid ndsc-grid--2">
          {personalFields.map((item) => (
            <div key={item.label}>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                {item.label}
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        <h3
          className="ndsc-card__title"
          style={{
            marginTop: '0.75rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          Academic Information
        </h3>
        <div className="ndsc-grid ndsc-grid--2">
          {academicFields.map((item) => (
            <div key={item.label}>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                {item.label}
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        <h3
          className="ndsc-card__title"
          style={{
            marginTop: '0.75rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          Professional Information
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>
              About Me / Short Bio
            </div>
            <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              {user.bio || 'No introduction added yet.'}
            </p>
          </div>

          <div className="ndsc-grid ndsc-grid--2">
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                Career Interests
              </div>
              <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {user.careerInterests || 'Not provided'}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                Areas of Interest
              </div>
              <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {user.areasOfInterest || 'Not provided'}
              </div>
            </div>
          </div>

          <div className="ndsc-grid ndsc-grid--3">
            {linkItems.map((link) => (
              <div key={link.label}>
                <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                  {link.label}
                </div>
                <div style={{ fontSize: '0.92rem', marginTop: '0.2rem' }}>
                  {link.url ? (
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--text-accent)', textDecoration: 'underline' }}
                    >
                      {link.url}
                    </a>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>Not provided</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

export function MemberRegistrationsPage() {
  const { user } = useAuth();
  const [eventRegs, setEventRegs] = useState<EventRegistrationRecord[]>([]);
  const [workshopRegs, setWorkshopRegs] = useState<WorkshopRegistrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadRegistrations = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    const [evtRes, wsRes] = await Promise.all([
      eventsService.listMemberEventRegistrations(user.id, user.email),
      workshopsService.listMemberWorkshopRegistrations(user.id, user.email),
    ]);
    if (evtRes.ok) setEventRegs(evtRes.items);
    else setError(evtRes.error ?? 'Failed to load event registrations.');
    if (wsRes.ok) setWorkshopRegs(wsRes.items);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadRegistrations();
  }, [loadRegistrations]);

  if (!user) return null;

  const handleToggleEventReg = async (reg: EventRegistrationRecord) => {
    setError('');
    setFeedback('');
    const nextStatus = reg.status === 'registered' ? 'cancelled' : 'registered';
    const res = await eventsService.updateRegistrationStatus(reg.id, nextStatus);
    if (!res.ok) {
      setError(res.error ?? 'Unable to update registration status.');
      return;
    }
    setFeedback(res.message ?? 'Registration updated.');
    await loadRegistrations();
  };

  const handleToggleWorkshopReg = async (reg: WorkshopRegistrationRecord) => {
    setError('');
    setFeedback('');
    const nextStatus = reg.status === 'registered' ? 'cancelled' : 'registered';
    const res = await workshopsService.updateRegistrationStatus(reg.id, nextStatus);
    if (!res.ok) {
      setError(res.error ?? 'Unable to update workshop registration status.');
      return;
    }
    setFeedback(res.message ?? 'Workshop registration updated.');
    await loadRegistrations();
  };

  const hasAny = eventRegs.length > 0 || workshopRegs.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>My Registrations</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Your registered NDSC events and workshops are listed separately below.
        </p>
      </div>

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {loading ? (
        <LoadingState label="Loading your registrations..." />
      ) : !hasAny ? (
        <EmptyState
          icon={<CalendarCheck size={22} />}
          title="No active registrations"
          description="Events and workshops you register for will appear here."
          action={
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Button to="/member/events" variant="primary" size="sm">
                Browse Events
              </Button>
              <Button to="/member/workshops" variant="secondary" size="sm">
                Browse Workshops
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <CalendarDays size={18} style={{ color: 'var(--text-accent)' }} /> Event Registrations ({eventRegs.length})
            </h2>
            {eventRegs.length === 0 ? (
              <Card interactive={false}>
                <p className="ndsc-card__body">You have not registered for any events yet.</p>
              </Card>
            ) : (
              <div className="ndsc-grid ndsc-grid--2">
                {eventRegs.map((reg) => (
                  <Card key={reg.id} interactive={false}>
                    <div className="ndsc-card__meta-row">
                      <span className="ndsc-badge">Confirmed</span>
                      <span className="ndsc-badge ndsc-badge--neutral">{reg.status}</span>
                    </div>
                    <h3 className="ndsc-card__title">{reg.eventTitle || reg.eventId}</h3>
                    <p className="ndsc-card__body">
                      Registered on {new Date(reg.createdAt).toLocaleDateString()} &bull; {reg.institution} ({reg.yearOfStudy})
                      {reg.domain ? ` • Domain: ${reg.domain}` : ''}
                    </p>
                    <div className="ndsc-card__footer">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleToggleEventReg(reg)}
                      >
                        {reg.status === 'registered' ? 'Cancel Registration' : 'Restore'}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <BookOpen size={18} style={{ color: 'var(--text-accent)' }} /> Workshop Registrations ({workshopRegs.length})
            </h2>
            {workshopRegs.length === 0 ? (
              <Card interactive={false}>
                <p className="ndsc-card__body">You have not registered for any workshops yet.</p>
              </Card>
            ) : (
              <div className="ndsc-grid ndsc-grid--2">
                {workshopRegs.map((reg) => (
                  <Card key={reg.id} interactive={false}>
                    <div className="ndsc-card__meta-row">
                      <span className="ndsc-badge">Confirmed</span>
                      <span className="ndsc-badge ndsc-badge--neutral">{reg.status}</span>
                    </div>
                    <h3 className="ndsc-card__title">{reg.workshopTitle || reg.workshopId}</h3>
                    <p className="ndsc-card__body">
                      Registered on {new Date(reg.createdAt).toLocaleDateString()} &bull; {reg.institution} ({reg.yearOfStudy})
                      {reg.domain ? ` • Domain: ${reg.domain}` : ''}
                    </p>
                    <div className="ndsc-card__footer">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleToggleWorkshopReg(reg)}
                      >
                        {reg.status === 'registered' ? 'Cancel Registration' : 'Restore'}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function MemberCertificatesPage() {
  const { user } = useAuth();
  const [certificates, setCertificates] = useState<IssuedCertificateRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    void memberPortalService
      .listIssuedCertificates(user.id, user.email)
      .then(setCertificates);
  }, [user]);

  if (!user) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>My Certificates</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Official NDSC certificates issued through authorized event and workshop
          completion records. Personal uploaded proofs live separately under My
          Achievements.
        </p>
      </div>

      {certificates.length === 0 ? (
        <EmptyState
          icon={<Award size={22} />}
          title="No official NDSC certificates issued yet"
          description="Certificates issued to you by NDSC administrators for completed workshops or events will appear here."
        />
      ) : (
        <div className="ndsc-grid ndsc-grid--2">
          {certificates.map((cert) => (
            <Card key={cert.id} interactive={false}>
              <div className="ndsc-card__meta-row">
                <span className="ndsc-badge">Official NDSC Certificate</span>
                <span className="ndsc-badge ndsc-badge--neutral">{cert.issueDate}</span>
              </div>
              <h2 className="ndsc-card__title">{cert.title}</h2>
              <p className="ndsc-card__body">Program: {cert.programTitle}</p>
              {cert.fileUrl && (
                <div className="ndsc-card__footer">
                  <a
                    href={cert.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="ndsc-btn ndsc-btn--primary ndsc-btn--sm"
                  >
                    <ExternalLink size={13} /> View / Download Certificate
                  </a>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function MemberAnnouncementsPage() {
  const { isBackendConfigured } = useAuth();
  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sync = async () => {
      if (!isBackendConfigured) {
        setLoading(false);
        return;
      }
      const res = await adminService.listPublishedAnnouncements();
      if (res.ok) {
        setItems(res.items);
      }
      setLoading(false);
    };
    void sync();
    return subscribeSyncTopics(
      ['announcements', 'all'],
      () => {
        void sync();
      },
      ['announcements']
    );
  }, [isBackendConfigured]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Announcements</h1>
      {loading ? (
        <LoadingState label="Loading announcements..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell size={22} />}
          title="No Published Announcements"
          description="Published NDSC community notices will appear here automatically."
        />
      ) : (
        <div className="ndsc-grid ndsc-grid--2">
          {items.map((item) => (
            <Card key={item.id} interactive={false}>
              <div className="ndsc-card__meta-row">
                <span className="ndsc-badge">
                  <Bell size={13} />
                  {item.category}
                </span>
                <span className="ndsc-badge ndsc-badge--neutral">
                  {item.dateLabel}
                </span>
              </div>
              <h2 className="ndsc-card__title">{item.title}</h2>
              <p className="ndsc-card__body">{item.summary}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
