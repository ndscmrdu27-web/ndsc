import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { BookOpen, CheckCircle2, EyeOff, Pencil, Plus, Trash2, Upload, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { readImageFileAsDataUrl } from '../../lib/storageUpload';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { workshopsService } from '../../services/workshopsService';
import type {
  PublishStatus,
  RegistrationState,
  WorkshopInput,
  WorkshopRecord,
  WorkshopRegistrationRecord,
} from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import { EmptyState, ErrorState, LoadingState } from '../../components/Shared/StatusStates';

const EMPTY_WORKSHOP_FORM: WorkshopInput = {
  title: '',
  coverImageUrl: '',
  workshopDate: '',
  workshopTime: '',
  venueOrMeeting: '',
  description: '',
  speakerInfo: '',
  registrationDeadline: '',
  registrationFee: '',
  paymentQrUrl: '',
  registrationStatus: 'open',
  status: 'draft',
};

export function AdminWorkshopsPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();
  const canManage = isBackendConfigured;

  const [tab, setTab] = useState<'workshops' | 'registrations'>('workshops');
  const [workshops, setWorkshops] = useState<WorkshopRecord[]>([]);
  const [registrations, setRegistrations] = useState<WorkshopRegistrationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<WorkshopInput>(EMPTY_WORKSHOP_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const regRes = await workshopsService.listWorkshopRegistrations();
    if (regRes.ok) {
      setRegistrations(regRes.items);
    }
    if (canManage) {
      const wsRes = await workshopsService.listAllWorkshopsAdmin();
      if (!wsRes.ok) {
        setError(wsRes.error ?? 'Failed to load workshops.');
      } else {
        setWorkshops(wsRes.items);
      }
    }
    setLoading(false);
  }, [canManage]);

  useEffect(() => {
    void loadData();
    return subscribeSyncTopics(['workshops', 'registrations', 'all'], () => {
      void loadData();
    }, ['workshops', 'workshop_registrations']);
  }, [loadData]);

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_WORKSHOP_FORM);
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const startEdit = (ws: WorkshopRecord) => {
    setEditingId(ws.id);
    setForm({
      title: ws.title,
      coverImageUrl: ws.coverImageUrl,
      workshopDate: ws.workshopDate,
      workshopTime: ws.workshopTime,
      venueOrMeeting: ws.venueOrMeeting,
      description: ws.description,
      speakerInfo: ws.speakerInfo,
      registrationDeadline: ws.registrationDeadline ?? '',
      registrationFee: ws.registrationFee ?? '',
      paymentQrUrl: ws.paymentQrUrl ?? '',
      registrationStatus: ws.registrationStatus,
      status: ws.status,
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
    setForm((prev) => ({ ...prev, coverImageUrl: res.dataUrl }));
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
    if (!form.title.trim() || !form.workshopDate || !form.description.trim()) {
      setError('Workshop title, date, and description are required.');
      return;
    }

    setSaving(true);
    const res = editingId
      ? await workshopsService.updateWorkshop(editingId, form)
      : await workshopsService.createWorkshop(form);
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not save workshop.');
      return;
    }

    setFeedback(res.message ?? 'Workshop saved.');
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_WORKSHOP_FORM);
    await loadData();
  };

  const handleTogglePublish = async (ws: WorkshopRecord) => {
    setError('');
    setFeedback('');
    const nextStatus: PublishStatus =
      ws.status === 'published' ? 'draft' : 'published';
    const res = await workshopsService.setWorkshopPublishStatus(ws.id, nextStatus);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update workshop visibility.');
      return;
    }
    setFeedback(res.message ?? 'Workshop status updated.');
    await loadData();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await workshopsService.deleteWorkshop(id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to delete workshop.');
      return;
    }
    setFeedback(res.message ?? 'Workshop deleted.');
    await loadData();
  };

  const handleRegistrationStatus = async (
    regId: string,
    status: 'registered' | 'cancelled'
  ) => {
    setError('');
    const res = await workshopsService.updateRegistrationStatus(regId, status);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update workshop registration status.');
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
            Workshop Management
          </h1>
          <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem' }}>
            Create, edit, publish, unpublish, delete workshops, and manage
            workshop registrations independently from events.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button
            variant={tab === 'workshops' ? 'primary' : 'secondary'}
            size="sm"
            icon={<BookOpen size={15} />}
            onClick={() => setTab('workshops')}
          >
            Workshops ({workshops.length})
          </Button>
          <Button
            variant={tab === 'registrations' ? 'primary' : 'secondary'}
            size="sm"
            icon={<Users size={15} />}
            onClick={() => setTab('registrations')}
          >
            Workshop Registrations ({registrations.length})
          </Button>
          {tab === 'workshops' && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={startCreate}
              disabled={!canManage}
            >
              Create Workshop
            </Button>
          )}
        </div>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage} Workshop Management requires Supabase tables{' '}
          <code>workshops</code> and <code>workshop_registrations</code>.
        </div>
      )}

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {showForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingId ? 'Edit Workshop' : 'Create Workshop'}
          </h2>
          <form
            onSubmit={handleSave}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
          >
            <div className="ndsc-grid ndsc-grid--2">
              <label className="ndsc-field">
                <span className="ndsc-field__label">Workshop Title</span>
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
                  value={form.coverImageUrl}
                  onChange={(e) =>
                    setForm({ ...form, coverImageUrl: e.target.value })
                  }
                  placeholder="https://... or upload below"
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                  <label
                    htmlFor="workshop-image-upload"
                    className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                    style={{ cursor: 'pointer' }}
                  >
                    <Upload size={14} />
                    <span>Upload Image</span>
                  </label>
                  <input
                    id="workshop-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleImageUpload(e)}
                    style={{ display: 'none' }}
                  />
                  {form.coverImageUrl && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, coverImageUrl: '' }))
                      }
                    >
                      Remove
                    </Button>
                  )}
                </div>
                {form.coverImageUrl && (
                  <img
                    src={form.coverImageUrl}
                    alt="Workshop cover preview"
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
                  value={form.workshopDate}
                  onChange={(e) =>
                    setForm({ ...form, workshopDate: e.target.value })
                  }
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Time</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.workshopTime}
                  onChange={(e) =>
                    setForm({ ...form, workshopTime: e.target.value })
                  }
                  placeholder="e.g. 2:00 PM - 4:30 PM"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">
                  Venue or Online Meeting Details
                </span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.venueOrMeeting}
                  onChange={(e) =>
                    setForm({ ...form, venueOrMeeting: e.target.value })
                  }
                  placeholder="Lab 204 or Google Meet link"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">
                  Instructor / Speaker Info (Optional)
                </span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.speakerInfo}
                  onChange={(e) =>
                    setForm({ ...form, speakerInfo: e.target.value })
                  }
                  placeholder="Speaker name & affiliation"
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
                    htmlFor="workshop-qr-upload"
                    className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                    style={{ cursor: 'pointer' }}
                  >
                    <Upload size={14} />
                    <span>Upload QR</span>
                  </label>
                  <input
                    id="workshop-qr-upload"
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleQrUpload(e)}
                    style={{ display: 'none' }}
                  />
                  {form.paymentQrUrl && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, paymentQrUrl: '' }))
                      }
                    >
                      Remove QR
                    </Button>
                  )}
                </div>
                {form.paymentQrUrl && (
                  <img
                    src={form.paymentQrUrl}
                    alt="Workshop payment QR preview"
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

            <label className="ndsc-field">
              <span className="ndsc-field__label">Short Description</span>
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
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Workshop'
                    : 'Save Workshop'}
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
        <LoadingState label="Loading workshop management data..." />
      ) : tab === 'workshops' ? (
        !canManage ? (
          <EmptyState
            icon={<BookOpen size={22} />}
            title="Backend Configuration Required for Workshop Publishing"
            description="Configure Supabase credentials to create, publish, and manage live NDSC workshops."
          />
        ) : workshops.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={22} />}
            title="No workshops created yet"
            description="Create a workshop and publish it to display it on the public Workshops page."
          />
        ) : (
          <div className="ndsc-admin-table-wrap">
            <table className="ndsc-admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Date &amp; Time</th>
                  <th>Venue / Meeting</th>
                  <th>Speaker</th>
                  <th>Fee</th>
                  <th>Registration</th>
                  <th>Visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {workshops.map((ws) => (
                  <tr key={ws.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        {ws.coverImageUrl && (
                          <img
                            src={ws.coverImageUrl}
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
                          <div>{ws.title}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {ws.workshopDate} {ws.workshopTime}
                    </td>
                    <td>{ws.venueOrMeeting || '—'}</td>
                    <td>{ws.speakerInfo || '—'}</td>
                    <td>{ws.registrationFee || 'Free'}</td>
                    <td>{ws.registrationStatus}</td>
                    <td>{ws.status}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Pencil size={13} />}
                          onClick={() => startEdit(ws)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={
                            ws.status === 'published' ? (
                              <EyeOff size={13} />
                            ) : (
                              <CheckCircle2 size={13} />
                            )
                          }
                          onClick={() => void handleTogglePublish(ws)}
                        >
                          {ws.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Trash2 size={13} />}
                          onClick={() => void handleDelete(ws.id)}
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
          title="No workshop registrations yet"
          description="Member registrations submitted from the Workshops page will appear here."
        />
      ) : (
        <div className="ndsc-admin-table-wrap">
          <table className="ndsc-admin-table">
            <thead>
              <tr>
                <th>Source</th>
                <th>Workshop</th>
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
                  <td>{reg.workshopTitle || reg.workshopId}</td>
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
