import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Crop,
  DatabaseZap,
  EyeOff,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { removePersonBackground } from '../../lib/personCutout';
import { readImageFileAsDataUrl } from '../../lib/storageUpload';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { adminService, type AdminMemberRecord } from '../../services/adminService';
import {
  OFFICIAL_ROLE_GROUP_MAP,
  OFFICIAL_TEAM_GROUPS,
  teamService,
  type TeamMemberSaveInput,
} from '../../services/teamService';
import type {
  CommunityMemberProfile,
  TeamChangeRequest,
  TeamGroupName,
  TeamPublishStatus,
} from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import { ProfileCard } from '../../components/Cards/ProfileCard';
import { TeamPhotoEditorModal } from '../../components/Admin/TeamPhotoEditorModal';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';

const OFFICIAL_ROLES = Object.keys(OFFICIAL_ROLE_GROUP_MAP);

const EMPTY_TEAM_FORM: TeamMemberSaveInput = {
  linkedMemberId: '',
  fullName: '',
  photoUrl: '',
  position: OFFICIAL_ROLES[0],
  teamGroup: 'Core Leadership',
  department: '',
  rollNumber: '',
  phoneNumber: '',
  bio: '',
  linkedInUrl: '',
  githubUrl: '',
  portfolioUrl: '',
  designationOrder: 1,
  status: 'published',
};

export function AdminTeamPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();
  const canManage = isBackendConfigured;

  const [activeTab, setActiveTab] = useState<'members' | 'requests'>('members');
  const [members, setMembers] = useState<CommunityMemberProfile[]>([]);
  const [registeredAccounts, setRegisteredAccounts] = useState<AdminMemberRecord[]>([]);
  const [requests, setRequests] = useState<TeamChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [autoCutout, setAutoCutout] = useState(true);
  const [rawOriginalPhotoUrl, setRawOriginalPhotoUrl] = useState('');
  const [cutoutPhotoUrl, setCutoutPhotoUrl] = useState('');
  const [showPhotoEditor, setShowPhotoEditor] = useState(false);
  const [editorUsingCutout, setEditorUsingCutout] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TeamMemberSaveInput>(EMPTY_TEAM_FORM);
  const [remarksById, setRemarksById] = useState<Record<string, string>>({});
  const [importingLocal, setImportingLocal] = useState(false);
  const [showPasteImport, setShowPasteImport] = useState(false);
  const [pastedBackupJson, setPastedBackupJson] = useState('');

  const localBackupPreview = useMemo(
    () =>
      isBackendConfigured
        ? teamService.getLocalBackupTeamPreview()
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
    const [teamRes, reqRes, accRes] = await Promise.all([
      teamService.listAllTeamAdmin(),
      teamService.listAllRequestsAdmin(),
      adminService.listMembers(),
    ]);
    if (!teamRes.ok) {
      setError(teamRes.error ?? 'Failed to load team records.');
    } else {
      setMembers(teamRes.items);
    }
    if (reqRes.ok) {
      setRequests(reqRes.items);
    }
    if (accRes.ok) {
      setRegisteredAccounts(accRes.items);
    }
    setLoading(false);
  }, [canManage]);

  useEffect(() => {
    void loadData();
    return subscribeSyncTopics(
      ['team', 'requests'],
      () => {
        void loadData();
      },
      ['team_members', 'team_change_requests']
    );
  }, [loadData]);

  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === 'pending'),
    [requests]
  );
  const reviewedRequests = useMemo(
    () => requests.filter((r) => r.status !== 'pending'),
    [requests]
  );

  const startCreate = () => {
    setEditingId(null);
    const openPlaceholder = members.find(
      (m) => m.isPlaceholder && !m.linkedMemberId
    );
    setForm({
      ...EMPTY_TEAM_FORM,
      position: openPlaceholder?.position ?? '',
      teamGroup:
        openPlaceholder?.teamGroup ??
        (openPlaceholder?.position
          ? OFFICIAL_ROLE_GROUP_MAP[openPlaceholder.position] ?? 'Core Leadership'
          : 'Operations & Tech'),
      designationOrder:
        openPlaceholder?.designationOrder ?? members.length + 1,
    });
    setRawOriginalPhotoUrl('');
    setCutoutPhotoUrl('');
    setShowPhotoEditor(false);
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const startEdit = (member: CommunityMemberProfile) => {
    setEditingId(member.id);
    setForm({
      id: member.id,
      linkedMemberId: member.linkedMemberId ?? '',
      fullName: member.fullName,
      photoUrl: member.photoUrl ?? '',
      position: member.position,
      teamGroup:
        member.teamGroup ??
        OFFICIAL_ROLE_GROUP_MAP[member.position] ??
        'Core Leadership',
      department: member.department ?? '',
      rollNumber: member.rollNumber ?? '',
      phoneNumber: member.phoneNumber ?? '',
      bio: member.bio ?? '',
      linkedInUrl: member.linkedInUrl ?? '',
      githubUrl: member.githubUrl ?? '',
      portfolioUrl: member.portfolioUrl ?? '',
      designationOrder: member.designationOrder ?? 1,
      status: member.status ?? 'published',
    });
    setRawOriginalPhotoUrl('');
    setCutoutPhotoUrl('');
    setShowPhotoEditor(false);
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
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
      setCutoutPhotoUrl(cutoutRes.dataUrl);
      setForm((prev) => ({ ...prev, photoUrl: cutoutRes.dataUrl }));
      setEditorUsingCutout(true);
      setShowPhotoEditor(true);
      setFeedback('Background removed. Crop or adjust your cutout and check the public card preview.');
      return;
    }

    setProcessingPhoto(false);
    if (!origRes.ok) {
      setError(origRes.error);
      return;
    }
    setCutoutPhotoUrl('');
    setForm((prev) => ({ ...prev, photoUrl: origRes.dataUrl }));
    setEditorUsingCutout(false);
    setShowPhotoEditor(true);
    setFeedback('Photo loaded. Crop, adjust, and preview how it looks on the public card.');
  };

  const handlePositionChange = (nextPos: string) => {
    const mappedGroup = OFFICIAL_ROLE_GROUP_MAP[nextPos];
    setForm((prev) => ({
      ...prev,
      position: nextPos,
      teamGroup: mappedGroup ?? prev.teamGroup,
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!form.fullName.trim() || !form.position.trim()) {
      setError('Full name and official designation are required.');
      return;
    }

    setSaving(true);
    const res = await teamService.saveTeamMemberAdmin({
      ...form,
      id: editingId ?? undefined,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Failed to save team record.');
      return;
    }

    setFeedback(res.message ?? 'Team member updated.');
    setShowForm(false);
    setEditingId(null);
    await loadData();
  };

  const handleStatusChange = async (id: string, nextStatus: TeamPublishStatus) => {
    setError('');
    setFeedback('');
    const res = await teamService.setTeamStatusAdmin(id, nextStatus);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update team member status.');
      return;
    }
    setFeedback(res.message ?? 'Status updated.');
    await loadData();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await teamService.deleteTeamMemberAdmin(id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to delete team member.');
      return;
    }
    setFeedback(res.message ?? 'Team member removed.');
    await loadData();
  };

  const handleReorder = async (id: string, targetOrder: number) => {
    setError('');
    setFeedback('');
    const res = await teamService.reorderTeamMemberAdmin(id, targetOrder);
    if (!res.ok) {
      setError(res.error ?? 'Failed to reorder team member.');
      return;
    }
    setFeedback(res.message ?? 'Carousel order updated.');
    await loadData();
  };

  const handleReviewRequest = async (
    reqId: string,
    decision: 'approved' | 'rejected'
  ) => {
    setError('');
    setFeedback('');
    const res = await teamService.reviewRequestAdmin(
      reqId,
      decision,
      remarksById[reqId]
    );
    if (!res.ok) {
      setError(res.error ?? 'Failed to process request.');
      return;
    }
    setFeedback(res.message ?? `Request ${decision}.`);
    await loadData();
  };

  const handleImportLocalBackup = async (overrideJson?: string) => {
    setError('');
    setFeedback('');
    setImportingLocal(true);
    const res = await teamService.importLocalBackupTeamToSupabase(overrideJson);
    setImportingLocal(false);
    if (!res.ok) {
      setError(res.error ?? 'Failed to import saved team backup data.');
      return;
    }
    setFeedback(res.message ?? 'Saved team backup data imported to Supabase.');
    setShowPasteImport(false);
    setPastedBackupJson('');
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
            Team Management
          </h1>
          <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem' }}>
            Single source of truth for NDSC leadership &amp; team members,
            account linking, and member role-change approvals. Changes sync
            automatically to OUR TEAM.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button
            size="sm"
            variant={activeTab === 'members' ? 'primary' : 'secondary'}
            icon={<UserCheck size={15} />}
            onClick={() => setActiveTab('members')}
          >
            Team Members ({members.length})
          </Button>
          <Button
            size="sm"
            variant={activeTab === 'requests' ? 'primary' : 'secondary'}
            icon={<ClipboardCheck size={15} />}
            onClick={() => {
              setActiveTab('requests');
              setShowForm(false);
            }}
          >
            Pending Requests ({pendingRequests.length})
          </Button>
          {activeTab === 'members' && (
            <Button
              size="sm"
              variant="primary"
              icon={<Plus size={15} />}
              onClick={startCreate}
              disabled={!canManage}
            >
              Add Team Member
            </Button>
          )}
        </div>
      </div>

      {!canManage && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {isBackendConfigured &&
        activeTab === 'members' &&
        (localBackupPreview.customizedCount > 0 || showPasteImport) && (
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
                Import Saved Browser Team Backup
              </h2>
              <p className="ndsc-card__body" style={{ fontSize: '0.88rem' }}>
                {localBackupPreview.customizedCount > 0
                  ? `Detected ${localBackupPreview.customizedCount} customized local team records ready to sync into Supabase.`
                  : 'Paste exported localStorage JSON below to restore team records into Supabase.'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {localBackupPreview.customizedCount > 0 && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<DatabaseZap size={14} />}
                  disabled={importingLocal}
                  onClick={() => void handleImportLocalBackup()}
                >
                  {importingLocal ? 'Syncing to Supabase...' : 'Import to Supabase'}
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setShowPasteImport((prev) => !prev)}
              >
                {showPasteImport ? 'Hide JSON Paste' : 'Paste Backup JSON'}
              </Button>
            </div>
          </div>

          {showPasteImport && (
            <div
              style={{
                marginTop: '0.9rem',
                paddingTop: '0.9rem',
                borderTop: '1px solid var(--admin-card-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
              }}
            >
              <textarea
                rows={4}
                className="ndsc-textarea"
                value={pastedBackupJson}
                onChange={(e) => setPastedBackupJson(e.target.value)}
                placeholder='[{"fullName":"...","position":"President",...}]'
              />
              <div>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={importingLocal || !pastedBackupJson.trim()}
                  onClick={() => void handleImportLocalBackup(pastedBackupJson)}
                >
                  {importingLocal ? 'Importing...' : 'Import Pasted JSON'}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'members' && showForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingId ? 'Edit Official Team Member' : 'Add Official Team Member'}
          </h2>
          <form
            onSubmit={handleSave}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}
          >
            <div className="ndsc-grid ndsc-grid--2">
              <label className="ndsc-field">
                <span className="ndsc-field__label">Full Name *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Official Designation *</span>
                <input
                  type="text"
                  list="ndsc-team-roles-list"
                  className="ndsc-input"
                  value={form.position}
                  onChange={(e) => handlePositionChange(e.target.value)}
                  required
                />
                <datalist id="ndsc-team-roles-list">
                  {OFFICIAL_ROLES.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Team Group *</span>
                <select
                  className="ndsc-select"
                  value={form.teamGroup}
                  onChange={(e) =>
                    setForm({ ...form, teamGroup: e.target.value as TeamGroupName })
                  }
                >
                  {OFFICIAL_TEAM_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Department / Responsibility</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.department ?? ''}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g. CSE - Data Science / Technical Sessions"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Roll Number</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.rollNumber ?? ''}
                  onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                  placeholder="e.g. 24BTDS001"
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
                <span className="ndsc-field__label">Position Number (Carousel Order #)</span>
                <input
                  type="number"
                  min={1}
                  className="ndsc-input"
                  value={form.designationOrder}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      designationOrder: Number(e.target.value) || 1,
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

              <div className="ndsc-field">
                <span className="ndsc-field__label">
                  Linked Member Account ID (Optional)
                </span>
                {registeredAccounts.length > 0 ? (
                  <select
                    className="ndsc-select"
                    value={form.linkedMemberId ?? ''}
                    onChange={(e) => {
                      const chosenId = e.target.value;
                      const acc = registeredAccounts.find((a) => a.id === chosenId);
                      setForm((prev) => ({
                        ...prev,
                        linkedMemberId: chosenId,
                        fullName:
                          acc &&
                          (!prev.fullName ||
                            prev.fullName.toLowerCase().includes('placeholder'))
                            ? acc.fullName
                            : prev.fullName,
                        department:
                          acc && !prev.department ? acc.department : prev.department,
                        rollNumber:
                          acc && !prev.rollNumber ? acc.studentId : prev.rollNumber,
                        phoneNumber:
                          acc && !prev.phoneNumber ? acc.phone : prev.phoneNumber,
                      }));
                    }}
                  >
                    <option value="">-- Not Linked to Member Account --</option>
                    {registeredAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.fullName} ({acc.email}) [{acc.id}]
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className="ndsc-input"
                    value={form.linkedMemberId ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, linkedMemberId: e.target.value })
                    }
                    placeholder="Member Account UUID"
                  />
                )}
              </div>

              <label className="ndsc-field">
                <span className="ndsc-field__label">LinkedIn URL</span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={form.linkedInUrl ?? ''}
                  onChange={(e) => setForm({ ...form, linkedInUrl: e.target.value })}
                  placeholder="https://www.linkedin.com/in/..."
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">GitHub URL</span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={form.githubUrl ?? ''}
                  onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                  placeholder="https://github.com/..."
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Portfolio URL</span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={form.portfolioUrl ?? ''}
                  onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                  placeholder="https://..."
                />
              </label>
            </div>

            <div className="ndsc-field">
              <span className="ndsc-field__label">
                Profile Photograph (URL or Upload)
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
                  htmlFor="admin-team-photo-upload"
                  className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                  style={{ cursor: 'pointer' }}
                >
                  <Upload size={14} />
                  <span>
                    {processingPhoto ? 'Processing Cutout...' : 'Upload Photo'}
                  </span>
                </label>
                <input
                  id="admin-team-photo-upload"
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
                {form.photoUrl && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Crop size={14} />}
                    onClick={() => {
                      const isCurrentlyCutout =
                        form.photoUrl?.startsWith('data:image/webp') ||
                        form.photoUrl?.startsWith('data:image/png') ||
                        /\.webp($|\?|#)|\.png($|\?|#)|#cutout/i.test(form.photoUrl ?? '');
                      setEditorUsingCutout(Boolean(isCurrentlyCutout));
                      setShowPhotoEditor(true);
                    }}
                  >
                    Crop &amp; Adjust Photo
                  </Button>
                )}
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
                      setCutoutPhotoUrl('');
                      setShowPhotoEditor(false);
                      setForm((prev) => ({ ...prev, photoUrl: '' }));
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>

              {/* Live Public OUR TEAM Card Demo */}
              <div
                style={{
                  marginTop: '0.75rem',
                  padding: '0.9rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--admin-card-border)',
                  background: 'var(--gradient-hero-ambient)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  <span className="ndsc-badge">Public Website Card Demo (OUR TEAM)</span>
                  {form.photoUrl && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Crop size={14} />}
                      onClick={() => {
                        const isCurrentlyCutout =
                          form.photoUrl?.startsWith('data:image/webp') ||
                          form.photoUrl?.startsWith('data:image/png') ||
                          /\.webp($|\?|#)|\.png($|\?|#)|#cutout/i.test(form.photoUrl ?? '');
                        setEditorUsingCutout(Boolean(isCurrentlyCutout));
                        setShowPhotoEditor(true);
                      }}
                    >
                      Adjust Framing
                    </Button>
                  )}
                </div>
                <div style={{ width: 'min(100%, 300px)' }}>
                  <ProfileCard
                    fullName={form.fullName.trim() || 'Member Name'}
                    position={form.position.trim() || 'Official Designation'}
                    department={form.department}
                    phoneNumber={form.phoneNumber}
                    rollNumber={form.rollNumber}
                    bio={form.bio}
                    photoUrl={form.photoUrl}
                    showRollNumberSlot
                  />
                </div>
              </div>
            </div>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Short Biography</span>
              <textarea
                rows={3}
                className="ndsc-textarea"
                value={form.bio ?? ''}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Brief biography displayed on public profile when provided"
              />
            </label>

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save & Sync Team Record'
                    : 'Add & Sync Team Member'}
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
        <LoadingState label="Loading team management data..." />
      ) : activeTab === 'members' ? (
        members.length === 0 ? (
          <EmptyState
            icon={<UserCheck size={22} />}
            title="No team members configured"
            description="Add NDSC official team roles and members."
          />
        ) : (
          <div className="ndsc-admin-table-wrap">
            <table className="ndsc-admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Member</th>
                  <th>Designation</th>
                  <th>Group</th>
                  <th>Account Link</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member, index) => {
                  const status = member.status ?? 'published';
                  const currentOrder = member.designationOrder ?? index + 1;
                  return (
                    <tr key={member.id}>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span style={{ fontWeight: 600, minWidth: 20 }}>
                            {currentOrder}
                          </span>
                          <Button
                            size="sm"
                            variant="secondary"
                            aria-label={`Move ${member.position} up`}
                            disabled={index === 0}
                            icon={<ArrowUp size={12} />}
                            onClick={() =>
                              void handleReorder(member.id, currentOrder - 1)
                            }
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            aria-label={`Move ${member.position} down`}
                            disabled={index === members.length - 1}
                            icon={<ArrowDown size={12} />}
                            onClick={() =>
                              void handleReorder(member.id, currentOrder + 1)
                            }
                          />
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                          {member.photoUrl && (
                            <img
                              src={member.photoUrl}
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
                            <div style={{ fontWeight: 600 }}>{member.fullName}</div>
                            {(member.rollNumber || member.phoneNumber) && (
                              <div
                                style={{
                                  fontSize: '0.78rem',
                                  color: 'var(--admin-text-accent)',
                                  fontWeight: 500,
                                }}
                              >
                                {[
                                  member.rollNumber ? `Roll No: ${member.rollNumber}` : null,
                                  member.phoneNumber ? `Ph: ${member.phoneNumber}` : null,
                                ]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </div>
                            )}
                            {member.bio && (
                              <div
                                style={{
                                  fontSize: '0.78rem',
                                  color: 'var(--admin-text-secondary)',
                                  maxWidth: 220,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {member.bio}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{member.position}</td>
                      <td>{member.teamGroup || '—'}</td>
                      <td>
                        {member.linkedMemberId ? (
                          <span className="ndsc-badge" title={member.linkedMemberId}>
                            <Link2 size={11} /> Linked
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.82rem', color: 'var(--admin-text-secondary)' }}>
                            Unlinked
                          </span>
                        )}
                      </td>
                      <td>{status}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<Pencil size={13} />}
                            onClick={() => startEdit(member)}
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
                                member.id,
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
                            onClick={() => void handleDelete(member.id)}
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
        )
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', color: 'var(--admin-text-primary)' }}>
            Pending Role &amp; Profile Change Requests ({pendingRequests.length})
          </h2>

          {pendingRequests.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck size={22} />}
              title="No pending role or profile requests"
              description="Member-submitted designation or team profile requests awaiting review will appear here."
            />
          ) : (
            <div className="ndsc-grid ndsc-grid--2">
              {pendingRequests.map((req) => (
                <Card key={req.id} interactive={false}>
                  <div className="ndsc-card__meta-row">
                    <span className="ndsc-badge">
                      {req.requestType === 'role_change'
                        ? 'Role Change Request'
                        : 'Profile Update Request'}
                    </span>
                    <span className="ndsc-badge ndsc-badge--neutral">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="ndsc-card__title">
                    Submitted By: {req.submittedByName} ({req.submittedByEmail})
                  </h3>
                  <div style={{ fontSize: '0.88rem', color: 'var(--admin-text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <div>
                      <strong>Current:</strong>{' '}
                      {req.currentInfo.position || 'Not assigned'}
                      {req.currentInfo.teamGroup ? ` · ${req.currentInfo.teamGroup}` : ''}
                    </div>
                    <div>
                      <strong>Requested:</strong>{' '}
                      {req.requestedInfo.position || req.requestedInfo.fullName || '—'}
                      {req.requestedInfo.teamGroup ? ` · ${req.requestedInfo.teamGroup}` : ''}
                    </div>
                    {req.requestedInfo.reason && (
                      <div>
                        <strong>Reason:</strong> {req.requestedInfo.reason}
                      </div>
                    )}
                  </div>

                  <label className="ndsc-field">
                    <span className="ndsc-field__label">
                      Optional Admin Remarks
                    </span>
                    <input
                      type="text"
                      className="ndsc-input"
                      value={remarksById[req.id] ?? ''}
                      onChange={(e) =>
                        setRemarksById((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                      placeholder="Notes shown to member"
                    />
                  </label>

                  <div className="ndsc-card__footer">
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <Button
                        size="sm"
                        variant="primary"
                        icon={<Check size={14} />}
                        onClick={() => void handleReviewRequest(req.id, 'approved')}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<X size={14} />}
                        onClick={() => void handleReviewRequest(req.id, 'rejected')}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {reviewedRequests.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--admin-text-secondary)' }}>
                Reviewed History ({reviewedRequests.length})
              </h3>
              <div className="ndsc-admin-table-wrap">
                <table className="ndsc-admin-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Submitted By</th>
                      <th>Requested</th>
                      <th>Status</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviewedRequests.map((r) => (
                      <tr key={r.id}>
                        <td>{r.requestType === 'role_change' ? 'Role Change' : 'Profile Update'}</td>
                        <td>{r.submittedByName}</td>
                        <td>{r.requestedInfo.position || r.requestedInfo.fullName || '—'}</td>
                        <td>{r.status}</td>
                        <td>{r.adminRemarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      <TeamPhotoEditorModal
        open={showPhotoEditor}
        sourceUrl={
          (editorUsingCutout
            ? cutoutPhotoUrl || form.photoUrl
            : rawOriginalPhotoUrl || form.photoUrl) ?? ''
        }
        originalUrl={rawOriginalPhotoUrl || undefined}
        isCutout={editorUsingCutout}
        cardMeta={{
          fullName: form.fullName,
          position: form.position,
          department: form.department,
          phoneNumber: form.phoneNumber,
          rollNumber: form.rollNumber,
          bio: form.bio,
        }}
        onClose={() => setShowPhotoEditor(false)}
        onToggleSourceCutout={
          cutoutPhotoUrl && rawOriginalPhotoUrl
            ? (useCutout) => setEditorUsingCutout(useCutout)
            : undefined
        }
        onApply={(editedDataUrl, usedCutout) => {
          setForm((prev) => ({ ...prev, photoUrl: editedDataUrl }));
          setEditorUsingCutout(usedCutout);
          setShowPhotoEditor(false);
          setFeedback('Photo crop and adjustments applied. Review the demo card and click Save & Sync Team Record.');
        }}
      />
    </div>
  );
}
