import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Bell,
  CheckCircle2,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import {
  adminService,
  type AnnouncementRecord,
} from '../../services/adminService';
import type { PublishStatus } from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';

const EMPTY_ANN_FORM = {
  title: '',
  category: 'Community Notice',
  dateLabel: new Date().toISOString().slice(0, 10),
  summary: '',
  status: 'published' as PublishStatus,
};

export function AdminContentPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();

  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showAnnForm, setShowAnnForm] = useState(false);
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annForm, setAnnForm] = useState(EMPTY_ANN_FORM);

  const loadContent = useCallback(async () => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await adminService.listAnnouncementsAdmin();
    if (!res.ok) {
      setError(res.error ?? 'Failed to load announcements.');
    } else {
      setAnnouncements(res.items);
    }
    setLoading(false);
  }, [isBackendConfigured]);

  useEffect(() => {
    void loadContent();
    return subscribeSyncTopics(
      ['announcements', 'all'],
      () => {
        void loadContent();
      },
      ['announcements']
    );
  }, [loadContent]);

  const startAnnCreate = () => {
    setEditingAnnId(null);
    setAnnForm(EMPTY_ANN_FORM);
    setShowAnnForm(true);
    setError('');
    setFeedback('');
  };

  const startAnnEdit = (item: AnnouncementRecord) => {
    setEditingAnnId(item.id);
    setAnnForm({
      title: item.title,
      category: item.category,
      dateLabel: item.dateLabel,
      summary: item.summary,
      status: item.status,
    });
    setShowAnnForm(true);
    setError('');
    setFeedback('');
  };

  const handleAnnSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!annForm.title.trim() || !annForm.summary.trim()) {
      setError('Announcement title and summary are required.');
      return;
    }

    setSaving(true);
    const res = await adminService.saveAnnouncement({
      id: editingAnnId ?? undefined,
      ...annForm,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Failed to save announcement.');
      return;
    }

    setFeedback(res.message ?? 'Announcement saved.');
    setShowAnnForm(false);
    setEditingAnnId(null);
    await loadContent();
  };

  const handleAnnToggleStatus = async (item: AnnouncementRecord) => {
    setError('');
    const res = await adminService.toggleAnnouncementStatus(item.id, item.status);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update status.');
      return;
    }
    setFeedback(res.message ?? 'Status updated.');
    await loadContent();
  };

  const handleAnnDelete = async (id: string) => {
    setError('');
    const res = await adminService.deleteAnnouncement(id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to delete announcement.');
      return;
    }
    setFeedback(res.message ?? 'Deleted.');
    await loadContent();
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
            Content &amp; Announcements
          </h1>
          <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem', maxWidth: 680 }}>
            Publish and update NDSC announcements synchronized with the Member Portal. For team records, use Team Management.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button to="/admin/contact" size="sm" variant="secondary">
            Open Contact &amp; Complaints
          </Button>
          <Button to="/admin/team" size="sm" variant="secondary">
            Open Team Management
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon={<Plus size={15} />}
            onClick={startAnnCreate}
            disabled={!isBackendConfigured}
          >
            New Announcement
          </Button>
        </div>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {showAnnForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingAnnId ? 'Edit Announcement' : 'Create Announcement'}
          </h2>
          <form onSubmit={handleAnnSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="ndsc-grid ndsc-grid--2">
              <label className="ndsc-field">
                <span className="ndsc-field__label">Title *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Category</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={annForm.category}
                  onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Date Label</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={annForm.dateLabel}
                  onChange={(e) => setAnnForm({ ...annForm, dateLabel: e.target.value })}
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Visibility</span>
                <select
                  className="ndsc-select"
                  value={annForm.status}
                  onChange={(e) =>
                    setAnnForm({ ...annForm, status: e.target.value as PublishStatus })
                  }
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </label>
            </div>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Summary *</span>
              <textarea
                rows={3}
                className="ndsc-textarea"
                value={annForm.summary}
                onChange={(e) => setAnnForm({ ...annForm, summary: e.target.value })}
                required
              />
            </label>

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingAnnId
                    ? 'Update Announcement'
                    : 'Save Announcement'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowAnnForm(false);
                  setEditingAnnId(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Loading announcements..." />
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={<Bell size={22} />}
          title="No announcements recorded"
          description="Click New Announcement to publish a community notice."
        />
      ) : (
        <div className="ndsc-admin-table-wrap">
          <table className="ndsc-admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Date</th>
                <th>Visibility</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {announcements.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.category}</td>
                  <td>{item.dateLabel}</td>
                  <td>{item.status}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Pencil size={13} />}
                        onClick={() => startAnnEdit(item)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={
                          item.status === 'published' ? (
                            <EyeOff size={13} />
                          ) : (
                            <CheckCircle2 size={13} />
                          )
                        }
                        onClick={() => void handleAnnToggleStatus(item)}
                      >
                        {item.status === 'published' ? 'Unpublish' : 'Publish'}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Trash2 size={13} />}
                        onClick={() => void handleAnnDelete(item.id)}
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
