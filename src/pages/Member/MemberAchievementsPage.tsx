import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { memberPortalService } from '../../services/memberPortalService';
import type {
  AchievementCategory,
  MemberAchievement,
} from '../../types/community';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';
import { EmptyState } from '../../components/Shared/StatusStates';

const ACHIEVEMENT_CATEGORIES: AchievementCategory[] = [
  'Award',
  'Certificate',
  'Competition',
  'Hackathon',
  'Publication',
  'Recognition',
  'Other',
];

const EMPTY_FORM = {
  title: '',
  category: 'Certificate' as AchievementCategory,
  issuingOrganization: '',
  dateReceived: '',
  description: '',
  proofUrl: '',
  proofName: '',
};

export function MemberAchievementsPage() {
  const { user, isBackendConfigured } = useAuth();

  const [items, setItems] = useState<MemberAchievement[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadItems = useCallback(async () => {
    if (!user) return;
    const rows = await memberPortalService.listAchievements(user.id);
    setItems(rows);
  }, [user]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  if (!user) return null;

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const startEdit = (item: MemberAchievement) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      category: item.category,
      issuingOrganization: item.issuingOrganization,
      dateReceived: item.dateReceived,
      description: item.description,
      proofUrl: item.proofUrl ?? '',
      proofName: item.proofName ?? '',
    });
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const res = await memberPortalService.uploadPortfolioFile(
      user.id,
      file,
      'achievements',
      {
        allowPdf: true,
        maxMb: 5,
      }
    );
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm((prev) => ({
      ...prev,
      proofUrl: res.url,
      proofName: res.fileName,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (
      !form.title.trim() ||
      !form.issuingOrganization.trim() ||
      !form.dateReceived ||
      !form.description.trim()
    ) {
      setError(
        'Title, issuing organization, date received, and description are required.'
      );
      return;
    }

    const res = await memberPortalService.saveAchievement(user.id, {
      id: editingId ?? undefined,
      ...form,
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not save achievement.');
      return;
    }

    setFeedback(res.message ?? 'Achievement saved.');
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    await loadItems();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await memberPortalService.deleteAchievement(user.id, id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to remove achievement.');
      return;
    }
    setFeedback(res.message ?? 'Achievement removed.');
    await loadItems();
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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>My Achievements</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Record your awards, competitions, hackathons, publications, and
            external certificates. Verification is managed only by authorized
            NDSC administrators.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={15} />}
          onClick={startCreate}
          disabled={!isBackendConfigured}
        >
          Add Achievement
        </Button>
      </div>

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {showForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingId ? 'Edit Achievement' : 'Add Achievement'}
          </h2>
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
          >
            <div className="ndsc-grid ndsc-grid--2">
              <label className="ndsc-field">
                <span className="ndsc-field__label">Achievement Title *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Best Data Pipeline Award"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Category *</span>
                <select
                  className="ndsc-select"
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value as AchievementCategory,
                    })
                  }
                >
                  {ACHIEVEMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Issuing Organization *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.issuingOrganization}
                  onChange={(e) =>
                    setForm({ ...form, issuingOrganization: e.target.value })
                  }
                  placeholder="Organization or competition host"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Date Received *</span>
                <input
                  type="date"
                  className="ndsc-input"
                  value={form.dateReceived}
                  onChange={(e) =>
                    setForm({ ...form, dateReceived: e.target.value })
                  }
                  required
                />
              </label>
            </div>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Description *</span>
              <textarea
                rows={3}
                className="ndsc-textarea"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe what you achieved or built"
                required
              />
            </label>

            <div className="ndsc-field">
              <span className="ndsc-field__label">
                Certificate / Proof Image or PDF (Optional)
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <label
                  htmlFor="achievement-proof-upload"
                  className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                  style={{ cursor: 'pointer' }}
                >
                  <Upload size={14} />
                  <span>Upload Proof File</span>
                </label>
                <input
                  id="achievement-proof-upload"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => void handleFileUpload(e)}
                  style={{ display: 'none' }}
                />
                {form.proofName && (
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {form.proofName}
                  </span>
                )}
                {form.proofUrl && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, proofUrl: '', proofName: '' }))
                    }
                  >
                    Remove File
                  </Button>
                )}
              </div>
              {form.proofUrl && form.proofUrl.startsWith('data:image/') && (
                <img
                  src={form.proofUrl}
                  alt="Proof preview"
                  style={{
                    marginTop: '0.5rem',
                    width: '100%',
                    maxWidth: 260,
                    height: 120,
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Button type="submit" variant="primary">
                {editingId ? 'Update Achievement' : 'Save Achievement'}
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

      {items.length === 0 ? (
        <EmptyState
          icon={<Trophy size={22} />}
          title="No achievements added yet"
          description="Click Add Achievement to document awards, competitions, hackathons, publications, or external certifications."
        />
      ) : (
        <div className="ndsc-grid ndsc-grid--2">
          {items.map((item) => (
            <Card key={item.id} interactive={false}>
              <div className="ndsc-card__meta-row">
                <span className="ndsc-badge">{item.category}</span>
                <span
                  className={`ndsc-badge ${
                    item.verified ? '' : 'ndsc-badge--neutral'
                  }`}
                >
                  {item.verified ? (
                    <>
                      <CheckCircle2 size={12} /> Verified
                    </>
                  ) : (
                    <>
                      <Clock size={12} /> Unverified (Admin Review)
                    </>
                  )}
                </span>
              </div>

              <h2 className="ndsc-card__title">{item.title}</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-accent)' }}>
                {item.issuingOrganization} &bull; {item.dateReceived}
              </p>
              <p className="ndsc-card__body">{item.description}</p>

              {item.proofUrl && (
                <div>
                  {item.proofUrl.startsWith('data:image/') ? (
                    <img
                      src={item.proofUrl}
                      alt={`${item.title} proof`}
                      style={{
                        width: '100%',
                        maxHeight: 160,
                        objectFit: 'cover',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  ) : (
                    <a
                      href={item.proofUrl}
                      download={item.proofName || 'achievement-proof.pdf'}
                      className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                    >
                      <ExternalLink size={13} /> View Attachment ({item.proofName || 'Document'})
                    </a>
                  )}
                </div>
              )}

              <div className="ndsc-card__footer">
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Pencil size={13} />}
                    onClick={() => startEdit(item)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Trash2 size={13} />}
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
