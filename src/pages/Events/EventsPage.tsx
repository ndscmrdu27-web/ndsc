import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { eventsService } from '../../services/eventsService';
import type { EventRecord } from '../../types/community';
import { EventCard } from '../../components/Cards/EventCard';
import {
  RegistrationModal,
  type RegistrationOption,
  type RegistrationSubmitPayload,
} from '../../components/Shared/RegistrationModal';
import { ErrorState, LoadingState } from '../../components/Shared/StatusStates';
import '../Shared/ProgramListing.css';

function isPastDeadline(deadline?: string): boolean {
  if (!deadline) return false;
  const today = new Date().toISOString().slice(0, 10);
  return deadline < today;
}

export function EventsPage() {
  const { user } = useAuth();

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [initialEventId, setInitialEventId] = useState<string | undefined>(
    undefined
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const res = await eventsService.listPublishedEvents();
    if (!res.ok) {
      setLoadError(res.error ?? 'Failed to load events.');
    } else {
      setEvents(res.items);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    return subscribeSyncTopics(
      ['events', 'all'],
      () => {
        void load();
      },
      ['events']
    );
  }, [load]);

  const openEventOptions = useMemo<RegistrationOption[]>(
    () =>
      events
        .filter(
          (e) =>
            e.registrationStatus === 'open' &&
            !isPastDeadline(e.registrationDeadline)
        )
        .map((e) => ({
          id: e.id,
          title: e.title,
          dateLabel: e.eventDate,
          registrationFee: e.registrationFee,
          paymentQrUrl: e.paymentQrUrl,
        })),
    [events]
  );

  const defaultValues = useMemo(
    () =>
      user
        ? {
          fullName: user.fullName,
          phoneNumber: user.phone,
          email: user.email,
          rollNumber: user.studentId,
        }
        : undefined,
    [user]
  );

  const openRegistrationModal = (event?: EventRecord) => {
    setInitialEventId(event?.id);
    setModalOpen(true);
  };

  const handleSubmitRegistration = async (
    payload: RegistrationSubmitPayload
  ) => {
    const res = await eventsService.registerForEvent({
      eventId: payload.targetId,
      eventTitle: payload.targetTitle,
      userId: user?.id,
      values: payload.values,
    });
    return {
      ok: res.ok,
      source: res.data?.source,
      error: res.error,
    };
  };

  return (
    <div className="ndsc-program-page">
      <header className="ndsc-program-header">
        <div className="ndsc-container">
          <div className="ndsc-program-header__inner">
            <h1 className="ndsc-program-header__title">EVENTS</h1>
          </div>
        </div>
      </header>

      <div className="ndsc-program-body">
        <div className="ndsc-container">
          {loading ? (
            <LoadingState label="Loading events..." />
          ) : loadError ? (
            <ErrorState description={loadError} />
          ) : events.length === 0 ? (
            <div className="ndsc-coming-soon">
              <h2 className="ndsc-coming-soon__heading">COMING SOON !</h2>
            </div>
          ) : (
            <div className="ndsc-grid ndsc-grid--3">
              {events.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onRegisterClick={(evt) => openRegistrationModal(evt)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <RegistrationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        kind="event"
        options={openEventOptions}
        initialTargetId={initialEventId}
        defaultValues={defaultValues}
        onSubmitRegistration={handleSubmitRegistration}
      />
    </div>
  );
}
