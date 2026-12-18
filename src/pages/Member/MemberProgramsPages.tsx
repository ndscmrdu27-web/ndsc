import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { eventsService } from '../../services/eventsService';
import { workshopsService } from '../../services/workshopsService';
import { memberPortalService } from '../../services/memberPortalService';
import type { EventRecord, WorkshopRecord } from '../../types/community';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';
import {
  RegistrationModal,
  type RegistrationOption,
  type RegistrationSubmitPayload,
} from '../../components/Shared/RegistrationModal';

function isPastDate(dateStr: string): boolean {
  if (!dateStr) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dateStr < today;
}

export function MemberEventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [registeredIds, setRegisteredIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>(undefined);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [evtRes, regRes] = await Promise.all([
      eventsService.listPublishedEventsForPortal(),
      eventsService.listMemberEventRegistrations(user.id, user.email),
    ]);
    if (evtRes.ok) setEvents(evtRes.items);
    if (regRes.ok) {
      setRegisteredIds(
        new Set(
          regRes.items
            .filter((r) => r.status === 'registered')
            .map((r) => r.eventId)
        )
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadData();
    return subscribeSyncTopics(
      ['events', 'registrations', 'all'],
      () => {
        void loadData();
      },
      ['events', 'event_registrations']
    );
  }, [loadData]);

  const openOptions = useMemo<RegistrationOption[]>(
    () =>
      events
        .filter(
          (e) =>
            e.registrationStatus === 'open' &&
            !isPastDate(e.eventDate) &&
            !isPastDate(e.registrationDeadline ?? '') &&
            !registeredIds.has(e.id)
        )
        .map((e) => ({
          id: e.id,
          title: e.title,
          dateLabel: e.eventDate,
          registrationFee: e.registrationFee,
          paymentQrUrl: e.paymentQrUrl,
        })),
    [events, registeredIds]
  );

  const defaultValues = useMemo(
    () =>
      user
        ? {
            fullName: user.fullName,
            phoneNumber: user.phone,
            email: user.email,
            institution: user.institution ?? '',
            rollNumber: user.studentId,
          }
        : undefined,
    [user]
  );

  if (!user) return null;

  const handleSubmitRegistration = async (payload: RegistrationSubmitPayload) => {
    const res = await eventsService.registerForEvent({
      eventId: payload.targetId,
      eventTitle: payload.targetTitle,
      userId: user.id,
      values: payload.values,
    });
    if (res.ok) {
      await memberPortalService.recordMemberActivity(
        user.id,
        'registration',
        'Registered for event',
        payload.targetTitle
      );
      await loadData();
    }
    return {
      ok: res.ok,
      source: res.data?.source,
      error: res.error,
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Upcoming Events</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Published Nova DataScience Community events connected directly from the
          event schedule.
        </p>
      </div>

      {loading ? (
        <LoadingState label="Loading published events..." />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<CalendarDays size={22} />}
          title="No Upcoming Events"
          description="Published NDSC events will appear here automatically once scheduled."
        />
      ) : (
        <div className="ndsc-grid ndsc-grid--2">
          {events.map((evt) => {
            const alreadyRegistered = registeredIds.has(evt.id);
            const expired =
              isPastDate(evt.eventDate) ||
              isPastDate(evt.registrationDeadline ?? '');
            const closed = evt.registrationStatus !== 'open' || expired;

            return (
              <Card key={evt.id} interactive={false}>
                {evt.imageUrl && (
                  <img
                    src={evt.imageUrl}
                    alt={evt.title}
                    style={{
                      width: 'calc(100% + 3rem)',
                      margin: '-1.5rem -1.5rem 0.25rem',
                      height: 165,
                      objectFit: 'cover',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  />
                )}

                <div className="ndsc-card__meta-row">
                  <span className="ndsc-badge">
                    <CalendarDays size={12} /> {evt.eventDate}
                  </span>
                  {alreadyRegistered ? (
                    <span className="ndsc-badge">
                      <CheckCircle2 size={12} /> Registered
                    </span>
                  ) : (
                    <span className="ndsc-badge ndsc-badge--neutral">
                      {expired ? 'Expired' : evt.registrationStatus}
                    </span>
                  )}
                </div>

                <h2 className="ndsc-card__title">{evt.title}</h2>
                <p className="ndsc-card__body">{evt.description}</p>

                <div
                  style={{
                    fontSize: '0.86rem',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.3rem',
                  }}
                >
                  {evt.eventTime && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Clock size={13} /> {evt.eventTime}
                    </span>
                  )}
                  {evt.venue && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <MapPin size={13} /> {evt.venue}
                    </span>
                  )}
                  {evt.registrationDeadline && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <CalendarDays size={13} /> Deadline: {evt.registrationDeadline}
                    </span>
                  )}
                </div>

                <div className="ndsc-card__footer">
                  {alreadyRegistered ? (
                    <Button to="/member/registrations" variant="secondary" size="sm">
                      View Registration
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={closed}
                      onClick={() => {
                        setSelectedEventId(evt.id);
                        setModalOpen(true);
                      }}
                    >
                      {expired
                        ? 'Registration Expired'
                        : evt.registrationStatus !== 'open'
                          ? 'Registration Closed'
                          : 'Register'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

          <RegistrationModal
            open={modalOpen}
            kind="event"
            options={openOptions}
            initialTargetId={selectedEventId}
            defaultValues={defaultValues}
            onClose={() => setModalOpen(false)}
            onSubmitRegistration={handleSubmitRegistration}
          />
    </div>
  );
}

export function MemberWorkshopsPage() {
  const { user } = useAuth();
  const [workshops, setWorkshops] = useState<WorkshopRecord[]>([]);
  const [registeredIds, setRegisteredIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string | undefined>(
    undefined
  );

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [wsRes, regRes] = await Promise.all([
      workshopsService.listPublishedWorkshopsForPortal(),
      workshopsService.listMemberWorkshopRegistrations(user.id, user.email),
    ]);
    if (wsRes.ok) setWorkshops(wsRes.items);
    if (regRes.ok) {
      setRegisteredIds(
        new Set(
          regRes.items
            .filter((r) => r.status === 'registered')
            .map((r) => r.workshopId)
        )
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadData();
    return subscribeSyncTopics(
      ['workshops', 'registrations', 'all'],
      () => {
        void loadData();
      },
      ['workshops', 'workshop_registrations']
    );
  }, [loadData]);

  const openOptions = useMemo<RegistrationOption[]>(
    () =>
      workshops
        .filter(
          (w) =>
            w.registrationStatus === 'open' &&
            !isPastDate(w.workshopDate) &&
            !isPastDate(w.registrationDeadline ?? '') &&
            !registeredIds.has(w.id)
        )
        .map((w) => ({
          id: w.id,
          title: w.title,
          dateLabel: w.workshopDate,
          registrationFee: w.registrationFee,
          paymentQrUrl: w.paymentQrUrl,
        })),
    [workshops, registeredIds]
  );

  const defaultValues = useMemo(
    () =>
      user
        ? {
            fullName: user.fullName,
            phoneNumber: user.phone,
            email: user.email,
            institution: user.institution ?? '',
            rollNumber: user.studentId,
          }
        : undefined,
    [user]
  );

  if (!user) return null;

  const handleSubmitRegistration = async (payload: RegistrationSubmitPayload) => {
    const res = await workshopsService.registerForWorkshop({
      workshopId: payload.targetId,
      workshopTitle: payload.targetTitle,
      userId: user.id,
      values: payload.values,
    });
    if (res.ok) {
      await memberPortalService.recordMemberActivity(
        user.id,
        'registration',
        'Registered for workshop',
        payload.targetTitle
      );
      await loadData();
    }
    return {
      ok: res.ok,
      source: res.data?.source,
      error: res.error,
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Upcoming Workshops</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Published hands-on workshops connected directly from the community schedule.
        </p>
      </div>

      {loading ? (
        <LoadingState label="Loading published workshops..." />
      ) : workshops.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={22} />}
          title="No Upcoming Workshops"
          description="Published NDSC workshops will appear here automatically once scheduled."
        />
      ) : (
        <div className="ndsc-grid ndsc-grid--2">
          {workshops.map((ws) => {
            const alreadyRegistered = registeredIds.has(ws.id);
            const expired =
              isPastDate(ws.workshopDate) ||
              isPastDate(ws.registrationDeadline ?? '');
            const closed = ws.registrationStatus !== 'open' || expired;

            return (
              <Card key={ws.id} interactive={false}>
                {ws.coverImageUrl && (
                  <img
                    src={ws.coverImageUrl}
                    alt={ws.title}
                    style={{
                      width: 'calc(100% + 3rem)',
                      margin: '-1.5rem -1.5rem 0.25rem',
                      height: 165,
                      objectFit: 'cover',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  />
                )}

                <div className="ndsc-card__meta-row">
                  <span className="ndsc-badge">
                    <CalendarDays size={12} /> {ws.workshopDate}
                  </span>
                  {alreadyRegistered ? (
                    <span className="ndsc-badge">
                      <CheckCircle2 size={12} /> Registered
                    </span>
                  ) : (
                    <span className="ndsc-badge ndsc-badge--neutral">
                      {expired ? 'Expired' : ws.registrationStatus}
                    </span>
                  )}
                </div>

                <h2 className="ndsc-card__title">{ws.title}</h2>
                <p className="ndsc-card__body">{ws.description}</p>

                <div
                  style={{
                    fontSize: '0.86rem',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.3rem',
                  }}
                >
                  {ws.workshopTime && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Clock size={13} /> {ws.workshopTime}
                    </span>
                  )}
                  {ws.venueOrMeeting && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <MapPin size={13} /> {ws.venueOrMeeting}
                    </span>
                  )}
                  {ws.speakerInfo && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <UserCheck size={13} /> {ws.speakerInfo}
                    </span>
                  )}
                  {ws.registrationDeadline && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <CalendarDays size={13} /> Deadline: {ws.registrationDeadline}
                    </span>
                  )}
                </div>

                <div className="ndsc-card__footer">
                  {alreadyRegistered ? (
                    <Button to="/member/registrations" variant="secondary" size="sm">
                      View Registration
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={closed}
                      onClick={() => {
                        setSelectedWorkshopId(ws.id);
                        setModalOpen(true);
                      }}
                    >
                      {expired
                        ? 'Registration Expired'
                        : ws.registrationStatus !== 'open'
                          ? 'Registration Closed'
                          : 'Register'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <RegistrationModal
        open={modalOpen}
        kind="workshop"
        options={openOptions}
        initialTargetId={selectedWorkshopId}
        defaultValues={defaultValues}
        onClose={() => setModalOpen(false)}
        onSubmitRegistration={handleSubmitRegistration}
      />
    </div>
  );
}
