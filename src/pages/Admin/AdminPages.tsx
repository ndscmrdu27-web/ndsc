import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  Images,
  Instagram,
  Linkedin,
  MapPin,
  MessageSquare,
  Pencil,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import {
  adminService,
  type AdminMemberRecord,
  type AdminSummary,
} from '../../services/adminService';
import { siteSettingsService } from '../../services/siteSettingsService';
import type { UserRole } from '../../types/auth';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';

const adminModules = [
  {
    title: 'Member Management',
    to: '/admin/members',
    desc: 'View and manage community member and admin accounts.',
    icon: Users,
  },
  {
    title: 'Team Management',
    to: '/admin/team',
    desc: 'Manage official NDSC team roles, linked member accounts, and change requests.',
    icon: UserCheck,
  },
  {
    title: 'Faculty & Coordinator',
    to: '/admin/faculty',
    desc: 'Edit HOD and Faculty Coordinator names, designations, phone numbers, and photos.',
    icon: GraduationCap,
  },
  {
    title: 'Event Management',
    to: '/admin/events',
    desc: 'Create, publish, and manage NDSC community events.',
    icon: CalendarDays,
  },
  {
    title: 'Workshop Management',
    to: '/admin/workshops',
    desc: 'Manage workshop schedules, covers, and instructors.',
    icon: BookOpen,
  },
  {
    title: 'Album Management',
    to: '/admin/album',
    desc: 'Upload event photos with captions for the public Album gallery.',
    icon: Images,
  },
  {
    title: 'Content & Announcements',
    to: '/admin/content',
    desc: 'Publish and manage NDSC member announcements and notices.',
    icon: FileText,
  },
  {
    title: 'Registration Management',
    to: '/admin/registrations',
    desc: 'Monitor event and workshop registrations.',
    icon: ClipboardList,
  },
  {
    title: 'Contact & Complaints',
    to: '/admin/contact',
    desc: 'Review student messages and complaints sent from the Contact page.',
    icon: MessageSquare,
  },
  {
    title: 'Reports & Analytics',
    to: '/admin/reports',
    desc: 'View live Supabase summary metrics and participation counts.',
    icon: BarChart3,
  },
  {
    title: 'Roles & Permissions',
    to: '/admin/roles',
    desc: 'Audit strict role separation between public, members, and admins.',
    icon: ShieldCheck,
  },
  {
    title: 'Settings',
    to: '/admin/settings',
    desc: 'Configure LinkedIn, Instagram, Location links and inspect backend connection status.',
    icon: Settings,
  },
];

export function AdminOverviewPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();
  const [summary, setSummary] = useState<AdminSummary | null>(null);

  const loadSummary = useCallback(async () => {
    if (!isBackendConfigured) return;
    const res = await adminService.getSummary();
    if (res.ok && res.data) {
      setSummary(res.data);
    }
  }, [isBackendConfigured]);

  useEffect(() => {
    void loadSummary();
    return subscribeSyncTopics(
      ['all', 'team', 'leadership', 'events', 'workshops', 'album', 'announcements', 'registrations'],
      () => {
        void loadSummary();
      },
      [
        'events',
        'workshops',
        'team_members',
        'leadership_faculty',
        'album_photos',
        'announcements',
        'member_profiles',
        'event_registrations',
        'workshop_registrations',
      ]
    );
  }, [loadSummary]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>
          Admin Overview
        </h1>
        <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem', maxWidth: 680 }}>
          Restricted NDSC administration workspace. Navigation and layout are
          isolated from the public site and member portal.
        </p>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {summary && (
        <div className="ndsc-grid ndsc-grid--4">
          <Card interactive={false}>
            <span className="ndsc-badge">Events</span>
            <h2 className="ndsc-card__title">{summary.eventsCount} Events</h2>
            <p className="ndsc-card__body">
              {summary.publishedEventsCount} published &bull; {summary.eventRegistrationsCount} registrations
            </p>
          </Card>
          <Card interactive={false}>
            <span className="ndsc-badge">Workshops</span>
            <h2 className="ndsc-card__title">{summary.workshopsCount} Workshops</h2>
            <p className="ndsc-card__body">
              {summary.publishedWorkshopsCount} published &bull; {summary.workshopRegistrationsCount} registrations
            </p>
          </Card>
          <Card interactive={false}>
            <span className="ndsc-badge">Team &amp; Faculty</span>
            <h2 className="ndsc-card__title">{summary.teamCount} Team Roles</h2>
            <p className="ndsc-card__body">
              {summary.publishedTeamCount} published &bull; {summary.leadershipCount} HOD / Faculty
            </p>
          </Card>
          <Card interactive={false}>
            <span className="ndsc-badge">Community &amp; Album</span>
            <h2 className="ndsc-card__title">{summary.membersCount} Members</h2>
            <p className="ndsc-card__body">
              {summary.publishedAnnouncementsCount} announcements &bull; {summary.publishedAlbumCount} published album photos
            </p>
          </Card>
        </div>
      )}

      <div className="ndsc-grid ndsc-grid--4">
        {adminModules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Card key={mod.to}>
              <div style={{ color: 'var(--admin-accent)' }} aria-hidden="true">
                <Icon size={20} />
              </div>
              <h2 className="ndsc-card__title">{mod.title}</h2>
              <p className="ndsc-card__body">{mod.desc}</p>
              <div className="ndsc-card__footer">
                <Button to={mod.to} variant="secondary" size="sm">
                  Open
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export { AdminEventsPage } from './AdminEventsPage';
export { AdminWorkshopsPage } from './AdminWorkshopsPage';
export { AdminRegistrationsPage } from './AdminRegistrationsPage';
export { AdminContentPage } from './AdminContentPage';
export { AdminTeamPage } from './AdminTeamPage';
export { AdminFacultyPage } from './AdminFacultyPage';
export { AdminContactPage } from './AdminContactPage';
export { AdminAlbumPage } from './AdminAlbumPage';

const EMPTY_EDIT_FORM = {
  fullName: '',
  studentId: '',
  department: '',
  academicYear: '2nd Year',
  role: 'member' as UserRole,
};

export function AdminMembersPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();
  const [members, setMembers] = useState<AdminMemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingMember, setEditingMember] = useState<AdminMemberRecord | null>(null);
  const [form, setForm] = useState(EMPTY_EDIT_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadMembers = useCallback(async () => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await adminService.listMembers();
    if (!res.ok) {
      setError(res.error ?? 'Failed to load community members.');
    } else {
      setMembers(res.items);
    }
    setLoading(false);
  }, [isBackendConfigured]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const startEdit = (m: AdminMemberRecord) => {
    setEditingMember(m);
    setForm({
      fullName: m.fullName,
      studentId: m.studentId,
      department: m.department,
      academicYear: m.academicYear || '2nd Year',
      role: m.role,
    });
    setError('');
    setFeedback('');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setError('');
    setFeedback('');

    if (!form.fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    setSaving(true);
    const res = await adminService.updateMemberAdmin(editingMember.id, form);
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not update member account.');
      return;
    }

    setFeedback(res.message ?? 'Member updated.');
    setEditingMember(null);
    await loadMembers();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>
          Member Management
        </h1>
        <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem' }}>
          Manage registered NDSC community members and assign Member or Admin roles.
        </p>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {editingMember && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            Edit Member Account ({editingMember.email})
          </h2>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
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
                <span className="ndsc-field__label">Roll Number / Student ID</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Department</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Academic Year</span>
                <select
                  className="ndsc-select"
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Account Role</span>
                <select
                  className="ndsc-select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Update Account'}
              </Button>
              <Button variant="secondary" onClick={() => setEditingMember(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Loading registered members..." />
      ) : members.length === 0 ? (
        <EmptyState
          icon={<Users size={22} />}
          title="No registered members yet"
          description="Accounts created via Member Registration will appear here automatically."
        />
      ) : (
        <div className="ndsc-admin-table-wrap">
          <table className="ndsc-admin-table">
            <thead>
              <tr>
                <th>Full Name</th>
                <th>Email</th>
                <th>Roll Number</th>
                <th>Department / Year</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>{m.fullName || '—'}</td>
                  <td>{m.email}</td>
                  <td>{m.studentId || '—'}</td>
                  <td>
                    {m.department || '—'} {m.academicYear ? `(${m.academicYear})` : ''}
                  </td>
                  <td>
                    <span className="ndsc-badge">
                      {m.role === 'admin' ? 'Admin' : 'Member'}
                    </span>
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Pencil size={13} />}
                      onClick={() => startEdit(m)}
                    >
                      Edit
                    </Button>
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

export function AdminReportsPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();
  const [summary, setSummary] = useState<AdminSummary | null>(null);

  const loadSummary = useCallback(async () => {
    if (!isBackendConfigured) return;
    const res = await adminService.getSummary();
    if (res.ok && res.data) {
      setSummary(res.data);
    }
  }, [isBackendConfigured]);

  useEffect(() => {
    void loadSummary();
    return subscribeSyncTopics(
      ['all', 'team', 'leadership', 'events', 'workshops', 'announcements', 'registrations'],
      () => {
        void loadSummary();
      }
    );
  }, [loadSummary]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>
          Reports &amp; Analytics
        </h1>
        <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem', maxWidth: 680 }}>
          Live community metrics queried directly from Supabase Postgres.
        </p>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {summary && (
        <div className="ndsc-grid ndsc-grid--3">
          <Card interactive={false}>
            <span className="ndsc-badge">Events</span>
            <h2 className="ndsc-card__title">Events Summary</h2>
            <p className="ndsc-card__body">
              Total Events: {summary.eventsCount} &bull; Published: {summary.publishedEventsCount} &bull; Registrations: {summary.eventRegistrationsCount}
            </p>
          </Card>
          <Card interactive={false}>
            <span className="ndsc-badge">Workshops</span>
            <h2 className="ndsc-card__title">Workshops Summary</h2>
            <p className="ndsc-card__body">
              Total Workshops: {summary.workshopsCount} &bull; Published: {summary.publishedWorkshopsCount} &bull; Registrations: {summary.workshopRegistrationsCount}
            </p>
          </Card>
          <Card interactive={false}>
            <span className="ndsc-badge">Community</span>
            <h2 className="ndsc-card__title">Community Content</h2>
            <p className="ndsc-card__body">
              Team Roles: {summary.teamCount} &bull; Announcements: {summary.announcementsCount} &bull; Members: {summary.membersCount}
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}

export function AdminRolesPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>
          Roles &amp; Permissions
        </h1>
        <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem', maxWidth: 680 }}>
          Strict separation between public visitors, registered members, and NDSC administrators enforced by Postgres Row-Level Security.
        </p>
      </div>

      <div className="ndsc-admin-table-wrap">
        <table className="ndsc-admin-table">
          <thead>
            <tr>
              <th>Role</th>
              <th>Portal Access</th>
              <th>Authorization Enforcement</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Public Visitor</td>
              <td>Public pages &amp; event/workshop registration forms</td>
              <td>No login required (RLS permits read of published items only)</td>
            </tr>
            <tr>
              <td>Member</td>
              <td>Member Portal (/member/*) only; blocked from /admin/*</td>
              <td>Supabase Member Auth + self-scoped RLS</td>
            </tr>
            <tr>
              <td>Admin</td>
              <td>Full Nova Admin Portal (/admin/*)</td>
              <td>Server-verified Supabase admin role &amp; database triggers</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();
  const [linkedInUrl, setLinkedInUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [locationUrl, setLocationUrl] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadSettings = useCallback(async () => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await siteSettingsService.getSocialLinks();
    if (!res.ok && res.error) {
      setError(res.error);
    } else {
      setLinkedInUrl(res.data.linkedInUrl);
      setInstagramUrl(res.data.instagramUrl);
      setLocationUrl(res.data.locationUrl);
      setLocationLabel(res.data.locationLabel);
    }
    setLoading(false);
  }, [isBackendConfigured]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSaveLinks = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    setSaving(true);
    const res = await siteSettingsService.saveSocialLinks({
      linkedInUrl,
      instagramUrl,
      locationUrl,
      locationLabel,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Failed to save social and location links.');
      return;
    }
    if (res.data) {
      setLinkedInUrl(res.data.linkedInUrl);
      setInstagramUrl(res.data.instagramUrl);
      setLocationUrl(res.data.locationUrl);
      setLocationLabel(res.data.locationLabel);
    }
    setFeedback(res.message ?? 'Links updated.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>
          Settings
        </h1>
        <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem', maxWidth: 680 }}>
          Manage official LinkedIn, Instagram, and campus Location links displayed on the About page, plus backend configuration.
        </p>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      <Card interactive={false}>
        <h2 className="ndsc-card__title">About Page — Social Media &amp; Location Links</h2>
        <p className="ndsc-card__body" style={{ marginBottom: '0.5rem' }}>
          Visitors on the About page click the LinkedIn, Instagram, or Location icons to open these links directly.
        </p>

        {loading ? (
          <LoadingState label="Loading social and location links..." />
        ) : (
          <form
            onSubmit={handleSaveLinks}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}
          >
            <div className="ndsc-grid ndsc-grid--2">
              <label className="ndsc-field">
                <span className="ndsc-field__label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Linkedin size={14} /> LinkedIn URL
                </span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={linkedInUrl}
                  onChange={(e) => setLinkedInUrl(e.target.value)}
                  placeholder="https://www.linkedin.com/company/..."
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Instagram size={14} /> Instagram URL
                </span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://www.instagram.com/..."
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <MapPin size={14} /> Location / Google Maps URL
                </span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={locationUrl}
                  onChange={(e) => setLocationUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Location Label (Optional)</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="e.g. Malla Reddy University, Hyderabad"
                />
              </label>
            </div>

            <div>
              <Button type="submit" variant="primary" disabled={saving || !isBackendConfigured}>
                {saving ? 'Saving...' : 'Save Social & Location Links'}
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Card interactive={false}>
        <h2 className="ndsc-card__title">Backend Configuration</h2>
        <p className="ndsc-card__body">
          Live Supabase Backend:{' '}
          <strong>{isBackendConfigured ? 'Connected (Main)' : 'Not Connected'}</strong>
        </p>
      </Card>
    </div>
  );
}
