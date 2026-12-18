import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CalendarDays, ClipboardList, Trash2 } from 'lucide-react';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { eventsService } from '../../services/eventsService';
import { workshopsService } from '../../services/workshopsService';
import type {
  EventRegistrationRecord,
  WorkshopRegistrationRecord,
} from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';

export function AdminRegistrationsPage() {
  const [activeKind, setActiveKind] = useState<'event' | 'workshop'>('event');
  const [eventRegs, setEventRegs] = useState<EventRegistrationRecord[]>([]);
  const [workshopRegs, setWorkshopRegs] = useState<WorkshopRegistrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError('');
    const [evtRes, wsRes] = await Promise.all([
      eventsService.listEventRegistrations(),
      workshopsService.listWorkshopRegistrations(),
    ]);
    if (evtRes.ok) setEventRegs(evtRes.items);
    else if (evtRes.error) setError(evtRes.error);
    if (wsRes.ok) setWorkshopRegs(wsRes.items);
    else if (wsRes.error) setError((prev) => prev || wsRes.error || '');
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRegistrations();
    return subscribeSyncTopics(
      ['registrations', 'all'],
      () => {
        void loadRegistrations();
      },
      ['event_registrations', 'workshop_registrations']
    );
  }, [loadRegistrations]);

  const handleToggleStatus = async (
    kind: 'event' | 'workshop',
    id: string,
    currentStatus: 'registered' | 'cancelled'
  ) => {
    setError('');
    setFeedback('');
    const nextStatus = currentStatus === 'registered' ? 'cancelled' : 'registered';
    const res =
      kind === 'event'
        ? await eventsService.updateRegistrationStatus(id, nextStatus)
        : await workshopsService.updateRegistrationStatus(id, nextStatus);
    if (!res.ok) {
      setError(res.error ?? 'Unable to update registration status.');
      return;
    }
    setFeedback(res.message ?? 'Registration updated.');
    await loadRegistrations();
  };

  const handleDelete = async (kind: 'event' | 'workshop', id: string) => {
    setError('');
    setFeedback('');
    const res =
      kind === 'event'
        ? await eventsService.deleteRegistration(id)
        : await workshopsService.deleteRegistration(id);
    if (!res.ok) {
      setError(res.error ?? 'Unable to delete registration.');
      return;
    }
    setFeedback(res.message ?? 'Registration deleted.');
    await loadRegistrations();
  };

  const activeRows = activeKind === 'event' ? eventRegs : workshopRegs;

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
            Registration Management
          </h1>
          <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem' }}>
            Inspect and manage Event Registrations and Workshop Registrations separately.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button
            size="sm"
            variant={activeKind === 'event' ? 'primary' : 'secondary'}
            icon={<CalendarDays size={15} />}
            onClick={() => setActiveKind('event')}
          >
            Event Registrations ({eventRegs.length})
          </Button>
          <Button
            size="sm"
            variant={activeKind === 'workshop' ? 'primary' : 'secondary'}
            icon={<BookOpen size={15} />}
            onClick={() => setActiveKind('workshop')}
          >
            Workshop Registrations ({workshopRegs.length})
          </Button>
        </div>
      </div>

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {loading ? (
        <LoadingState label="Loading registrations..." />
      ) : activeRows.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={22} />}
          title={
            activeKind === 'event'
              ? 'No event registrations recorded'
              : 'No workshop registrations recorded'
          }
          description={`Submitted ${activeKind} registrations will appear in this isolated view.`}
        />
      ) : (
        <div className="ndsc-admin-table-wrap">
          <table className="ndsc-admin-table">
            <thead>
              <tr>
                <th>{activeKind === 'event' ? 'Event' : 'Workshop'}</th>
                <th>Full Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Institution / Year</th>
                <th>Roll Number</th>
                <th>Domain</th>
                <th>Fee &amp; Payment Proof</th>
                <th>Registered On</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {activeKind === 'event'
                ? eventRegs.map((reg) => (
                    <tr key={reg.id}>
                      <td>{reg.eventTitle || reg.eventId}</td>
                      <td>{reg.fullName}</td>
                      <td>{reg.phoneNumber}</td>
                      <td>{reg.email}</td>
                      <td>
                        {reg.institution} ({reg.yearOfStudy})
                      </td>
                      <td>{reg.rollNumber}</td>
                      <td>{reg.domain || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <span>{reg.paymentAmount || 'Free'}</span>
                          {reg.paymentScreenshotUrl && (
                            <a
                              href={reg.paymentScreenshotUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'var(--admin-accent)', textDecoration: 'underline', fontSize: '0.82rem' }}
                            >
                              View Screenshot
                            </a>
                          )}
                        </div>
                      </td>
                      <td>{new Date(reg.createdAt).toLocaleDateString()}</td>
                      <td>{reg.status}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              void handleToggleStatus('event', reg.id, reg.status)
                            }
                          >
                            {reg.status === 'registered' ? 'Cancel' : 'Restore'}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<Trash2 size={13} />}
                            onClick={() => void handleDelete('event', reg.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                : workshopRegs.map((reg) => (
                    <tr key={reg.id}>
                      <td>{reg.workshopTitle || reg.workshopId}</td>
                      <td>{reg.fullName}</td>
                      <td>{reg.phoneNumber}</td>
                      <td>{reg.email}</td>
                      <td>
                        {reg.institution} ({reg.yearOfStudy})
                      </td>
                      <td>{reg.rollNumber}</td>
                      <td>{reg.domain || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <span>{reg.paymentAmount || 'Free'}</span>
                          {reg.paymentScreenshotUrl && (
                            <a
                              href={reg.paymentScreenshotUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'var(--admin-accent)', textDecoration: 'underline', fontSize: '0.82rem' }}
                            >
                              View Screenshot
                            </a>
                          )}
                        </div>
                      </td>
                      <td>{new Date(reg.createdAt).toLocaleDateString()}</td>
                      <td>{reg.status}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              void handleToggleStatus('workshop', reg.id, reg.status)
                            }
                          >
                            {reg.status === 'registered' ? 'Cancel' : 'Restore'}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<Trash2 size={13} />}
                            onClick={() => void handleDelete('workshop', reg.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
