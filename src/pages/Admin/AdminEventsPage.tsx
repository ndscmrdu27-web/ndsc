import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { CalendarDays, CheckCircle2, EyeOff, Pencil, Plus, Trash2, Upload, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { readImageFileAsDataUrl } from '../../lib/storageUpload';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { eventsService } from '../../services/eventsService';
import type {
  EventInput,
  EventRecord,
  EventRegistrationRecord,
  PublishStatus,
  RegistrationState,
} from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import { EmptyState, ErrorState, LoadingState } from '../../components/Shared/StatusStates';

const EMPTY_EVENT_FORM: EventInput = {
  title: '',
  imageUrl: '',
  eventDate: '',
  eventTime: '',
  venue: '',
  description: '',
  registrationDeadline: '',
  registrationFee: '',
  paymentQrUrl: '',
  registrationStatus: 'open',
  status: 'draft',
};

export function AdminEventsPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();
  const canManage = isBackendConfigured;

  const [tab, setTab] = useState<'events' | 'registrations'>('events');
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistrationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<EventInput>(EMPTY_EVENT_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const regRes = await eventsService.listEventRegistrations();
    if (regRes.ok) {
      setRegistrations(regRes.items);
    }
    if (canManage) {
      const evtRes = await eventsService.listAllEventsAdmin();
      if (!evtRes.ok) {
        setError(evtRes.error ?? 'Failed to load events.');
      } else {
        setEvents(evtRes.items);
      }
    }
    setLoading(false);
  }, [canManage]);

  useEffect(() => {
    void loadData();
    return subscribeSyncTopics(['events', 'registrations', 'all'], () => {
      void loadData();
    }, ['events', 'event_registrations']);
  }, [loadData]);

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_EVENT_FORM);
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const startEdit = (event: EventRecord) => {
    setEditingId(event.id);
    setForm({
      title: event.title,
      imageUrl: event.imageUrl,
      eventDate: event.eventDate,
      eventTime: event.eventTime,
      venue: event.venue,
      description: event.description,
      registrationDeadline: event.registrationDeadline ?? '',
      registrationFee: event.registrationFee ?? '',
      paymentQrUrl: event.paymentQrUrl ?? '',
      registrationStatus: event.registrationStatus,
      status: event.status,
    });
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const res = await readImageFileAsDataUrl(file);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm((prev) => ({ ...prev, imageUrl: res.dataUrl }));
  };

  const handleQrUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const res = await readImageFileAsDataUrl(file);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm((prev) => ({ ...prev, paymentQrUrl: res.dataUrl }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!canManage) {
      setError(missingConfigMessage);
      return;
    }
    if (!form.title.trim() || !form.eventDate || !form.description.trim()) {
      setError('Event title, date, and description are required.');
      return;
    }

    setSaving(true);
    const res = editingId
      ? await eventsService.updateEvent(editingId, form)
      : await eventsService.createEvent(form);
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not save event.');
      return;
    }

    setFeedback(res.message ?? 'Event saved.');
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_EVENT_FORM);
    await loadData();
  };

  const handleTogglePublish = async (event: EventRecord) => {
    setError('');
    setFeedback('');
    const nextStatus: PublishStatus =
      event.status === 'published' ? 'draft' : 'published';
    const res = await eventsService.setEventPublishStatus(event.id, nextStatus);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update publish status.');
      return;
    }
    setFeedback(res.message ?? 'Event status updated.');
    await loadData();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await eventsService.deleteEvent(id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to delete event.');
      return;
    }
    setFeedback(res.message ?? 'Event deleted.');
    await loadData();
  };

  const handleRegistrationStatus = async (
    regId: string,
    status: 'registered' | 'cancelled'
  ) => {
    setError('');
    const res = await eventsService.updateRegistrationStatus(regId, status);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update registration status.');
      return;
    }
    await loadData();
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
            Event Management
          </h1>
          <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem' }}>
            Create, edit, publish, unpublish, delete events, and manage event
            registrations.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button
            variant={tab === 'events' ? 'primary' : 'secondary'}
            size="sm"
            icon={<CalendarDays size={15} />}
            onClick={() => setTab('events')}
          >
            Events ({events.length})
          </Button>
          <Button
            variant={tab === 'registrations' ? 'primary' : 'secondary'}
            size="sm"
            icon={<Users size={15} />}
            onClick={() => setTab('registrations')}
          >
            Event Registrations ({registrations.length})
          </Button>
          {tab === 'events' && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={startCreate}
              disabled={!canManage}
            >
              Create Event
            </Button>
          )}
        </div>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage} Event Management requires Supabase tables{' '}
          <code>events</code> and <code>event_registrations</code>.
        </div>
      )}

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {showForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingId ? 'Edit Event' : 'Create Event'}
          </h2>
          <form
            onSubmit={handleSave}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
          >
            <div className="ndsc-grid ndsc-grid--2">
              <label className="ndsc-field">
                <span className="ndsc-field__label">Event Title</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </label>

              <div className="ndsc-field">
                <span className="ndsc-field__label">Cover Image (URL or Upload)</span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... or upload below"
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                  <label
                    htmlFor="event-image-upload"
                    className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                    style={{ cursor: 'pointer' }}
                  >
                    <Upload size={14} />
                    <span>Upload Image</span>
                  </label>
                  <input
                    id="event-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleImageUpload(e)}
                    style={{ display: 'none' }}
                  />
                  {form.imageUrl && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                    >
                      Remove
                    </Button>
                  )}
                </div>
                {form.imageUrl && (
                  <img
                    src={form.imageUrl}
                    alt="Event cover preview"
                    style={{
                      marginTop: '0.45rem',
                      width: '100%',
                      maxWidth: 260,
                      height: 110,
                      objectFit: 'cover',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--admin-card-border)',
                    }}
                  />
                )}
              </div>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Date</span>
                <input
                  type="date"
                  className="ndsc-input"
                  value={form.eventDate}
                  onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Time</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.eventTime}
                  onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                  placeholder="e.g. 10:00 AM - 12:30 PM"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Venue</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder="Auditorium / Online link"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Registration Deadline (Optional)</span>
                <input
                  type="date"
                  className="ndsc-input"
                  value={form.registrationDeadline ?? ''}
                  onChange={(e) =>
                    setForm({ ...form, registrationDeadline: e.target.value })
                  }
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Registration Fee (Editable Cost)</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.registrationFee}
                  onChange={(e) =>
                    setForm({ ...form, registrationFee: e.target.value })
                  }
                  placeholder="e.g. ₹150 or Free"
                />
              </label>

              <div className="ndsc-field">
                <span className="ndsc-field__label">Payment QR Image (URL or Upload)</span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={form.paymentQrUrl}
                  onChange={(e) =>
                    setForm({ ...form, paymentQrUrl: e.target.value })
                  }
                  placeholder="https://... or upload QR image below"
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                  <label
                    htmlFor="event-qr-upload"
                    className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                    style={{ cursor: 'pointer' }}
                  >
                    <Upload size={14} />
                    <span>Upload QR</span>
                  </label>
                  <input
                    id="event-qr-upload"
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleQrUpload(e)}
                    style={{ display: 'none' }}
                  />
                  {form.paymentQrUrl && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setForm((prev) => ({ ...prev, paymentQrUrl: '' }))}
                    >
                      Remove QR
                    </Button>
                  )}
                </div>
                {form.paymentQrUrl && (
                  <img
                    src={form.paymentQrUrl}
                    alt="Event payment QR preview"
                    style={{
                      marginTop: '0.45rem',
                      width: 120,
                      height: 120,
                      objectFit: 'contain',
                      background: '#ffffff',
                      padding: 4,
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--admin-card-border)',
                    }}
                  />
                )}
              </div>

              <div className="ndsc-grid ndsc-grid--2">
                <label className="ndsc-field">
                  <span className="ndsc-field__label">Registration Status</span>
                  <select
                    className="ndsc-select"
                    value={form.registrationStatus}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        registrationStatus: e.target.value as RegistrationState,
                      })
                    }
                  >
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="full">Full</option>
                  </select>
                </label>

                <label className="ndsc-field">
                  <span className="ndsc-field__label">Visibility</span>
                  <select
                    className="ndsc-select"
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as PublishStatus,
                      })
                    }
                  >
                    <option value="draft">Draft (Hidden)</option>
                    <option value="published">Published (Public)</option>
                  </select>
                </label>
              </div>
            </div>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Description</span>
              <textarea
                rows={3}
                className="ndsc-textarea"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                required
              />
            </label>

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Event' : 'Save Event'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Loading event management data..." />
      ) : tab === 'events' ? (
        !canManage ? (
          <EmptyState
            icon={<CalendarDays size={22} />}
            title="Backend Configuration Required for Event Publishing"
            description="Configure Supabase credentials to create, publish, and manage live NDSC events."
          />
        ) : events.length === 0 ? (
          <EmptyState
            icon={<CalendarDays size={22} />}
            title="No events created yet"
            description="Create an event and publish it to display it on the public Events page."
          />
        ) : (
          <div className="ndsc-admin-table-wrap">
            <table className="ndsc-admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Date &amp; Time</th>
                  <th>Venue</th>
                  <th>Fee</th>
                  <th>Registration</th>
                  <th>Visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((evt) => (
                  <tr key={evt.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        {evt.imageUrl && (
                          <img
                            src={evt.imageUrl}
                            alt=""
                            style={{
                              width: 40,
                              height: 28,
                              objectFit: 'cover',
                              borderRadius: 4,
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <div>
                          <div>{evt.title}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {evt.eventDate} {evt.eventTime}
                    </td>
                    <td>{evt.venue || '—'}</td>
                    <td>{evt.registrationFee || 'Free'}</td>
                    <td>{evt.registrationStatus}</td>
                    <td>{evt.status}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Pencil size={13} />}
                          onClick={() => startEdit(evt)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={
                            evt.status === 'published' ? (
                              <EyeOff size={13} />
                            ) : (
                              <CheckCircle2 size={13} />
                            )
                          }
                          onClick={() => void handleTogglePublish(evt)}
                        >
                          {evt.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Trash2 size={13} />}
                          onClick={() => void handleDelete(evt.id)}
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
        )
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={<Users size={22} />}
          title="No event registrations yet"
          description="Member registrations submitted from the Events page will appear here."
        />
      ) : (
        <div className="ndsc-admin-table-wrap">
          <table className="ndsc-admin-table">
            <thead>
              <tr>
                <th>Source</th>
                <th>Event</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Institution / Year</th>
                <th>Roll Number</th>
                <th>Domain</th>
                <th>Fee &amp; Payment Proof</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {registrations.map((reg) => (
                <tr key={reg.id}>
                  <td>Live</td>
                  <td>{reg.eventTitle || reg.eventId}</td>
                  <td>{reg.fullName}</td>
                  <td>{reg.phoneNumber || '—'}</td>
                  <td>{reg.email}</td>
                  <td>
                    {reg.institution || '—'} ({reg.yearOfStudy})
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
                  <td>{reg.status}</td>
                  <td>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void handleRegistrationStatus(
                          reg.id,
                          reg.status === 'registered' ? 'cancelled' : 'registered'
                        )
                      }
                    >
                      {reg.status === 'registered' ? 'Cancel' : 'Restore'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {error && !showForm && <ErrorState description={error} />}
    </div>
  );
}
