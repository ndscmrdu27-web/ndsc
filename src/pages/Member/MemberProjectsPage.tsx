import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  ExternalLink,
  FolderGit2,
  Github,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { memberPortalService } from '../../services/memberPortalService';
import type { MemberProject, ProjectStatus } from '../../types/community';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';
import { EmptyState } from '../../components/Shared/StatusStates';

const PROJECT_STATUSES: ProjectStatus[] = ['Planning', 'In Progress', 'Completed'];

const EMPTY_PROJECT_FORM = {
  title: '',
  description: '',
  category: 'Data Science',
  techStackText: '',
  imageUrl: '',
  githubUrl: '',
  liveDemoUrl: '',
  startDate: '',
  completionDate: '',
  status: 'In Progress' as ProjectStatus,
  teamMembers: '',
};

function isValidHttpUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function MemberProjectsPage() {
  const { user, isBackendConfigured } = useAuth();

  const [projects, setProjects] = useState<MemberProject[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_PROJECT_FORM);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadProjects = useCallback(async () => {
    if (!user) return;
    const rows = await memberPortalService.listProjects(user.id);
    setProjects(rows);
  }, [user]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  if (!user) return null;

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_PROJECT_FORM);
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const startEdit = (prj: MemberProject) => {
    setEditingId(prj.id);
    setForm({
      title: prj.title,
      description: prj.description,
      category: prj.category,
      techStackText: prj.techStack.join(', '),
      imageUrl: prj.imageUrl ?? '',
      githubUrl: prj.githubUrl ?? '',
      liveDemoUrl: prj.liveDemoUrl ?? '',
      startDate: prj.startDate ?? '',
      completionDate: prj.completionDate ?? '',
      status: prj.status,
      teamMembers: prj.teamMembers ?? '',
    });
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const res = await memberPortalService.uploadPortfolioFile(
      user.id,
      file,
      'projects',
      {
        allowPdf: false,
        maxMb: 5,
      }
    );
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm((prev) => ({ ...prev, imageUrl: res.url }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!form.title.trim() || !form.description.trim() || !form.category.trim()) {
      setError('Project title, category, and description are required.');
      return;
    }
    if (!isValidHttpUrl(form.githubUrl)) {
      setError('GitHub repository link must be a valid http:// or https:// URL.');
      return;
    }
    if (!isValidHttpUrl(form.liveDemoUrl)) {
      setError('Live demo link must be a valid http:// or https:// URL.');
      return;
    }

    const techStack = form.techStackText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await memberPortalService.saveProject(user.id, {
      id: editingId ?? undefined,
      title: form.title,
      description: form.description,
      category: form.category,
      techStack,
      imageUrl: form.imageUrl,
      githubUrl: form.githubUrl,
      liveDemoUrl: form.liveDemoUrl,
      startDate: form.startDate,
      completionDate: form.completionDate,
      status: form.status,
      teamMembers: form.teamMembers,
    });

    if (!res.ok) {
      setError(res.error ?? 'Failed to save project.');
      return;
    }

    setFeedback(res.message ?? 'Project saved.');
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_PROJECT_FORM);
    await loadProjects();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await memberPortalService.deleteProject(user.id, id);
    if (!res.ok) {
      setError(res.error ?? 'Could not remove project.');
      return;
    }
    setFeedback(res.message ?? 'Project removed.');
    await loadProjects();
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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>My Projects</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Showcase your data science, machine learning, and engineering projects.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={15} />}
          onClick={startCreate}
          disabled={!isBackendConfigured}
        >
          Add Project
        </Button>
      </div>

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {showForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingId ? 'Edit Project' : 'Add Project'}
          </h2>
          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
          >
            <div className="ndsc-grid ndsc-grid--2">
              <label className="ndsc-field">
                <span className="ndsc-field__label">Project Title *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Demand Forecasting Engine"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Project Category *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Data Science, ML, Web App, Research..."
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">
                  Technologies / Tech Stack (comma-separated)
                </span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.techStackText}
                  onChange={(e) =>
                    setForm({ ...form, techStackText: e.target.value })
                  }
                  placeholder="Python, scikit-learn, Pandas, React"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Project Status</span>
                <select
                  className="ndsc-select"
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as ProjectStatus,
                    })
                  }
                >
                  {PROJECT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">
                  GitHub Repository Link (Optional)
                </span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={form.githubUrl}
                  onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                  placeholder="https://github.com/username/repo"
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Live Demo Link (Optional)</span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={form.liveDemoUrl}
                  onChange={(e) =>
                    setForm({ ...form, liveDemoUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Start Date (Optional)</span>
                <input
                  type="date"
                  className="ndsc-input"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Completion Date (Optional)</span>
                <input
                  type="date"
                  className="ndsc-input"
                  value={form.completionDate}
                  onChange={(e) =>
                    setForm({ ...form, completionDate: e.target.value })
                  }
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Team Members (Optional)</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.teamMembers}
                  onChange={(e) =>
                    setForm({ ...form, teamMembers: e.target.value })
                  }
                  placeholder="Names of collaborators"
                />
              </label>

              <div className="ndsc-field">
                <span className="ndsc-field__label">
                  Project Thumbnail (Optional URL or Upload)
                </span>
                <input
                  type="url"
                  className="ndsc-input"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... or upload below"
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.35rem' }}>
                  <label
                    htmlFor="project-thumb-upload"
                    className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                    style={{ cursor: 'pointer' }}
                  >
                    <Upload size={14} />
                    <span>Upload Thumbnail</span>
                  </label>
                  <input
                    id="project-thumb-upload"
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
              </div>
            </div>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Project Description *</span>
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

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Button type="submit" variant="primary">
                {editingId ? 'Update Project' : 'Save Project'}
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

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 size={22} />}
          title="No projects added yet"
          description="Click Add Project to showcase your technical work, repository links, and tech stack."
        />
      ) : (
        <div className="ndsc-grid ndsc-grid--2">
          {projects.map((prj) => (
            <Card key={prj.id} interactive={false}>
              {prj.imageUrl && (
                <img
                  src={prj.imageUrl}
                  alt={prj.title}
                  style={{
                    width: 'calc(100% + 3rem)',
                    margin: '-1.5rem -1.5rem 0.35rem',
                    height: 155,
                    objectFit: 'cover',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                />
              )}

              <div className="ndsc-card__meta-row">
                <span className="ndsc-badge">{prj.category}</span>
                <span className="ndsc-badge ndsc-badge--neutral">
                  {prj.status}
                </span>
              </div>

              <h2 className="ndsc-card__title">{prj.title}</h2>
              <p className="ndsc-card__body">{prj.description}</p>

              {prj.techStack.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {prj.techStack.map((tech, idx) => (
                    <span key={`${tech}-${idx}`} className="ndsc-badge ndsc-badge--neutral">
                      {tech}
                    </span>
                  ))}
                </div>
              )}

              {(prj.startDate || prj.completionDate || prj.teamMembers) && (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  {(prj.startDate || prj.completionDate) && (
                    <span>
                      Timeline: {prj.startDate || '—'} → {prj.completionDate || 'Present'}
                    </span>
                  )}
                  {prj.teamMembers && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Users size={13} /> Team: {prj.teamMembers}
                    </span>
                  )}
                </div>
              )}

              <div className="ndsc-card__footer">
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {prj.githubUrl && (
                    <a
                      href={prj.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                    >
                      <Github size={13} /> GitHub
                    </a>
                  )}
                  {prj.liveDemoUrl && (
                    <a
                      href={prj.liveDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                    >
                      <ExternalLink size={13} /> Live Demo
                    </a>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Pencil size={13} />}
                    onClick={() => startEdit(prj)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Trash2 size={13} />}
                    onClick={() => handleDelete(prj.id)}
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
