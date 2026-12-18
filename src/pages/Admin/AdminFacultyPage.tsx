import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  DatabaseZap,
  EyeOff,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { removePersonBackground } from '../../lib/personCutout';
import { readImageFileAsDataUrl } from '../../lib/storageUpload';
import { subscribeSyncTopics } from '../../lib/syncBus';
import {
  OFFICIAL_LEADERSHIP_ROLES,
  facultyService,
  type LeadershipSaveInput,
} from '../../services/facultyService';
import type { LeadershipProfile, TeamPublishStatus } from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';

const EMPTY_FACULTY_FORM: LeadershipSaveInput = {
  roleTitle: OFFICIAL_LEADERSHIP_ROLES[0],
  fullName: '',
  designation: '',
  department: 'Department of Data Science',
  phoneNumber: '',
  email: '',
  bio: '',
  photoUrl: '',
  displayOrder: 1,
  status: 'published',
};

export function AdminFacultyPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();
  const canManage = isBackendConfigured;

  const [leaders, setLeaders] = useState<LeadershipProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [autoCutout, setAutoCutout] = useState(true);
  const [rawOriginalPhotoUrl, setRawOriginalPhotoUrl] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LeadershipSaveInput>(EMPTY_FACULTY_FORM);
  const [importingLocal, setImportingLocal] = useState(false);

  const localBackupPreview = useMemo(
    () =>
      isBackendConfigured
        ? facultyService.getLocalBackupLeadershipPreview()
        : { totalCount: 0, customizedCount: 0 },
    [isBackendConfigured]
  );

  const loadData = useCallback(async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const res = await facultyService.listAllLeadershipAdmin();
    if (!res.ok) {
      setError(res.error ?? 'Failed to load faculty and HOD records.');
    } else {
      setLeaders(res.items);
    }
    setLoading(false);
  }, [canManage]);

  useEffect(() => {
    void loadData();
    return subscribeSyncTopics(
      ['leadership', 'all'],
      () => {
        void loadData();
      },
      ['leadership_faculty']
    );
  }, [loadData]);

  const startCreate = () => {
    setEditingId(null);
    const openSlot = leaders.find((l) => l.isPlaceholder);
    setForm({
      ...EMPTY_FACULTY_FORM,
      roleTitle: openSlot?.roleTitle ?? 'Faculty Coordinator',
      designation:
        openSlot?.designation ?? 'Faculty Coordinator — NDSC',
      department: openSlot?.department ?? 'Department of Data Science',
      displayOrder: openSlot?.displayOrder ?? leaders.length + 1,
    });
    setRawOriginalPhotoUrl('');
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const startEdit = (leader: LeadershipProfile) => {
    setEditingId(leader.id);
    setForm({
      id: leader.id,
      roleTitle: leader.roleTitle,
      fullName: leader.fullName,
      designation: leader.designation,
      department: leader.department,
      phoneNumber: leader.phoneNumber ?? '',
      email: leader.email ?? '',
      bio: leader.bio ?? '',
      photoUrl: leader.photoUrl ?? '',
      displayOrder: leader.displayOrder ?? 1,
      status: leader.status ?? 'published',
    });
    setRawOriginalPhotoUrl('');
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFeedback('');
    setProcessingPhoto(true);

    const origRes = await readImageFileAsDataUrl(file);
    if (origRes.ok) {
      setRawOriginalPhotoUrl(origRes.dataUrl);
    } else {
      setRawOriginalPhotoUrl('');
    }

    if (autoCutout) {
      const cutoutRes = await removePersonBackground(file);
      setProcessingPhoto(false);
      if (!cutoutRes.ok) {
        setError(cutoutRes.error);
        return;
      }
      setForm((prev) => ({ ...prev, photoUrl: cutoutRes.dataUrl }));
      setFeedback('Background removed and person cutout created cleanly.');
      return;
    }

    setProcessingPhoto(false);
    if (!origRes.ok) {
      setError(origRes.error);
      return;
    }
    setForm((prev) => ({ ...prev, photoUrl: origRes.dataUrl }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!form.fullName.trim() || !form.roleTitle.trim()) {
      setError('Full name and role title are required.');
      return;
    }

    setSaving(true);
    const res = await facultyService.saveLeadershipAdmin({
      ...form,
      id: editingId ?? undefined,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Failed to save faculty / HOD record.');
      return;
    }

    setFeedback(res.message ?? 'Faculty / HOD record updated.');
    setShowForm(false);
    setEditingId(null);
    await loadData();
  };

  const handleReorder = async (id: string, targetOrder: number) => {
    setError('');
    setFeedback('');
    const res = await facultyService.reorderLeadershipAdmin(id, targetOrder);
    if (!res.ok) {
      setError(res.error ?? 'Failed to reorder.');
      return;
    }
    setFeedback(res.message ?? 'Display order updated.');
    await loadData();
  };

  const handleStatusChange = async (id: string, nextStatus: TeamPublishStatus) => {
    setError('');
    setFeedback('');
    const res = await facultyService.setLeadershipStatusAdmin(id, nextStatus);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update status.');
      return;
    }
    setFeedback(res.message ?? 'Visibility updated.');
    await loadData();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await facultyService.deleteLeadershipAdmin(id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to delete entry.');
      return;
    }
    setFeedback(res.message ?? 'Entry removed.');
    await loadData();
  };

  const handleImportLocalBackup = async () => {
    setError('');
    setFeedback('');
    setImportingLocal(true);
    const res = await facultyService.importLocalBackupLeadershipToSupabase();
    setImportingLocal(false);
    if (!res.ok) {
      setError(res.error ?? 'Failed to import saved faculty/HOD backup records.');
      return;
    }
    setFeedback(res.message ?? 'Faculty/HOD records imported to Supabase.');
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
          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              color: 'var(--admin-text-primary)',
            }}
          >
            Faculty &amp; Coordinator Management
          </h1>
          <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem' }}>
            Edit HOD and Faculty Coordinator names, designations, departments,
            phone numbers, and portraits. Updates sync automatically to OUR TEAM.
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          icon={<Plus size={15} />}
          onClick={startCreate}
          disabled={!canManage}
        >
          Add Faculty / Coordinator
        </Button>
      </div>

      {!canManage && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {isBackendConfigured && localBackupPreview.customizedCount > 0 && (
        <Card interactive={false}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.85rem',
            }}
          >
            <div>
              <h2 className="ndsc-card__title" style={{ marginBottom: '0.2rem' }}>
                Import Saved HOD &amp; Faculty Backup
              </h2>
              <p className="ndsc-card__body" style={{ fontSize: '0.88rem' }}>
                Detected {localBackupPreview.customizedCount} customized HOD/Faculty records ready to sync into Supabase.
              </p>
            </div>
            <Button
              size="sm"
              variant="primary"
              icon={<DatabaseZap size={14} />}
              disabled={importingLocal}
              onClick={() => void handleImportLocalBackup()}
            >
              {importingLocal ? 'Syncing to Supabase...' : 'Import to Supabase'}
            </Button>
          </div>
        </Card>
      )}

      {showForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingId
              ? 'Edit HOD / Faculty Coordinator'
              : 'Add HOD / Faculty Coordinator'}
          </h2>
          <form
            onSubmit={handleSave}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}
          >
            <div className="ndsc-grid ndsc-grid--2">
              <label className="ndsc-field">
                <span className="ndsc-field__label">Role Title *</span>
                <input
                  type="text"
                  list="ndsc-faculty-roles-list"
                  className="ndsc-input"
                  value={form.roleTitle}
                  onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
                  required
                />
                <datalist id="ndsc-faculty-roles-list">
                  {OFFICIAL_LEADERSHIP_ROLES.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Full Name *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Dr. Rajeshwari Rao"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Designation *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  placeholder="Professor & Head of Department"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Department *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="Department of Data Science"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Phone Number</span>
                <input
                  type="tel"
                  className="ndsc-input"
                  value={form.phoneNumber ?? ''}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder="e.g. +91 9876543210"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Email Address (Optional)</span>
                <input
                  type="email"
                  className="ndsc-input"
                  value={form.email ?? ''}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="faculty@college.edu"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Display Order #</span>
                <input
                  type="number"
                  min={1}
                  className="ndsc-input"
                  value={form.displayOrder}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      displayOrder: Number(e.target.value) || 1,
                    })
                  }
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Publication Status</span>
                <select
                  className="ndsc-select"
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as TeamPublishStatus,
                    })
                  }
                >
                  <option value="published">Published (Visible on OUR TEAM)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="inactive">Deactivated (Hidden)</option>
                </select>
              </label>
            </div>

            <div className="ndsc-field">
              <span className="ndsc-field__label">
                Portrait Photograph (URL or Upload)
              </span>
              <input
                type="url"
                className="ndsc-input"
                value={form.photoUrl ?? ''}
                onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                placeholder="https://... or upload below"
              />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  flexWrap: 'wrap',
                  marginTop: '0.35rem',
                }}
              >
                <label
                  htmlFor="admin-faculty-photo-upload"
                  className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                  style={{ cursor: 'pointer' }}
                >
                  <Upload size={14} />
                  <span>
                    {processingPhoto ? 'Processing Cutout...' : 'Upload Photo'}
                  </span>
                </label>
                <input
                  id="admin-faculty-photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePhotoUpload(e)}
                  disabled={processingPhoto}
                  style={{ display: 'none' }}
                />
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.84rem',
                    color: 'var(--admin-text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={autoCutout}
                    onChange={(e) => setAutoCutout(e.target.checked)}
                  />
                  Auto-remove background (person cutout)
                </label>
                {rawOriginalPhotoUrl && rawOriginalPhotoUrl !== form.photoUrl && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, photoUrl: rawOriginalPhotoUrl }))
                    }
                  >
                    Use Original
                  </Button>
                )}
                {form.photoUrl && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setRawOriginalPhotoUrl('');
                      setForm((prev) => ({ ...prev, photoUrl: '' }));
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
              {form.photoUrl && (
                <div
                  style={{
                    marginTop: '0.55rem',
                    width: 140,
                    height: 150,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--admin-card-border)',
                    background: 'var(--gradient-profile-media)',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={form.photoUrl}
                    alt="Faculty portrait preview"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      objectPosition: 'bottom center',
                      paddingTop: '8px',
                    }}
                  />
                </div>
              )}
            </div>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Short Note / Biography (Optional)</span>
              <textarea
                rows={2}
                className="ndsc-textarea"
                value={form.bio ?? ''}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Optional faculty profile summary"
              />
            </label>

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save & Sync Faculty Record'
                    : 'Add & Sync Faculty Record'}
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
        <LoadingState label="Loading HOD and faculty coordinator records..." />
      ) : leaders.length === 0 ? (
        <EmptyState
          icon={<GraduationCap size={22} />}
          title="No faculty or HOD records configured"
          description="Add the Head of Department (HOD) and Faculty Coordinator entries here."
        />
      ) : (
        <div className="ndsc-admin-table-wrap">
          <table className="ndsc-admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Faculty / HOD</th>
                <th>Role Badge</th>
                <th>Designation &amp; Department</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaders.map((leader, index) => {
                const status = leader.status ?? 'published';
                const currentOrder = leader.displayOrder ?? index + 1;
                return (
                  <tr key={leader.id}>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <span style={{ fontWeight: 600, minWidth: 20 }}>
                          {currentOrder}
                        </span>
                        <Button
                          size="sm"
                          variant="secondary"
                          aria-label={`Move ${leader.roleTitle} up`}
                          disabled={index === 0}
                          icon={<ArrowUp size={12} />}
                          onClick={() =>
                            void handleReorder(leader.id, currentOrder - 1)
                          }
                        />
                        <Button
                          size="sm"
                          variant="secondary"
                          aria-label={`Move ${leader.roleTitle} down`}
                          disabled={index === leaders.length - 1}
                          icon={<ArrowDown size={12} />}
                          onClick={() =>
                            void handleReorder(leader.id, currentOrder + 1)
                          }
                        />
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        {leader.photoUrl && (
                          <img
                            src={leader.photoUrl}
                            alt=""
                            style={{
                              width: 34,
                              height: 34,
                              objectFit: 'contain',
                              objectPosition: 'bottom center',
                              borderRadius: '50%',
                              background: 'var(--gradient-profile-media)',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <div>
                          <div style={{ fontWeight: 600 }}>{leader.fullName}</div>
                          {leader.email && (
                            <div
                              style={{
                                fontSize: '0.78rem',
                                color: 'var(--admin-text-secondary)',
                              }}
                            >
                              {leader.email}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>{leader.roleTitle}</td>
                    <td>
                      <div>{leader.designation}</div>
                      <div
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--admin-text-secondary)',
                        }}
                      >
                        {leader.department}
                      </div>
                    </td>
                    <td>{leader.phoneNumber || '—'}</td>
                    <td>{status}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Pencil size={13} />}
                          onClick={() => startEdit(leader)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={
                            status === 'published' ? (
                              <EyeOff size={13} />
                            ) : (
                              <CheckCircle2 size={13} />
                            )
                          }
                          onClick={() =>
                            void handleStatusChange(
                              leader.id,
                              status === 'published' ? 'inactive' : 'published'
                            )
                          }
                        >
                          {status === 'published' ? 'Deactivate' : 'Publish'}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Trash2 size={13} />}
                          onClick={() => void handleDelete(leader.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
