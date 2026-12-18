import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Code2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { memberPortalService } from '../../services/memberPortalService';
import type {
  MemberSkill,
  SkillCategory,
  SkillProficiency,
} from '../../types/community';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';
import { EmptyState } from '../../components/Shared/StatusStates';

const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming Languages',
  'Web Development',
  'Data Science',
  'Artificial Intelligence / Machine Learning',
  'Databases',
  'Cloud and DevOps',
  'Tools and Technologies',
  'Soft Skills',
];

const PROFICIENCY_LEVELS: SkillProficiency[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

function proficiencyPercent(level: SkillProficiency): string {
  if (level === 'Advanced') return '100%';
  if (level === 'Intermediate') return '66%';
  return '33%';
}

const EMPTY_FORM = {
  name: '',
  category: 'Data Science' as SkillCategory,
  proficiency: 'Intermediate' as SkillProficiency,
};

export function MemberSkillsPage() {
  const { user, isBackendConfigured } = useAuth();

  const [skills, setSkills] = useState<MemberSkill[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadSkills = useCallback(async () => {
    if (!user) return;
    const rows = await memberPortalService.listSkills(user.id);
    setSkills(rows);
  }, [user]);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const groupedSkills = useMemo(() => {
    const map = new Map<SkillCategory, MemberSkill[]>();
    for (const cat of SKILL_CATEGORIES) {
      const catItems = skills.filter((s) => s.category === cat);
      if (catItems.length > 0) {
        map.set(cat, catItems);
      }
    }
    return Array.from(map.entries());
  }, [skills]);

  if (!user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!form.name.trim()) {
      setError('Skill name is required.');
      return;
    }

    const res = await memberPortalService.saveSkill(user.id, {
      id: editingId ?? undefined,
      ...form,
    });
    if (!res.ok) {
      setError(res.error ?? 'Unable to save skill.');
      return;
    }

    setFeedback(res.message ?? 'Skill saved.');
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    await loadSkills();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await memberPortalService.deleteSkill(user.id, id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to remove skill.');
      return;
    }
    setFeedback(res.message ?? 'Skill removed.');
    await loadSkills();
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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>My Skills</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Organize your technical and domain skills by category and proficiency level.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={15} />}
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_FORM);
            setShowForm(true);
            setError('');
            setFeedback('');
          }}
          disabled={!isBackendConfigured}
        >
          Add Skill
        </Button>
      </div>

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {showForm && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title">
            {editingId ? 'Edit Skill' : 'Add Skill'}
          </h2>
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
          >
            <div className="ndsc-grid ndsc-grid--3">
              <label className="ndsc-field">
                <span className="ndsc-field__label">Skill Name *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Python, PyTorch, SQL"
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
                      category: e.target.value as SkillCategory,
                    })
                  }
                >
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Proficiency Level *</span>
                <select
                  className="ndsc-select"
                  value={form.proficiency}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      proficiency: e.target.value as SkillProficiency,
                    })
                  }
                >
                  {PROFICIENCY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Button type="submit" variant="primary">
                {editingId ? 'Update Skill' : 'Save Skill'}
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

      {groupedSkills.length === 0 ? (
        <EmptyState
          icon={<Code2 size={22} />}
          title="No skills added yet"
          description="Click Add Skill to build your personal NDSC skill matrix."
        />
      ) : (
        <div className="ndsc-grid ndsc-grid--2">
          {groupedSkills.map(([category, catSkills]) => (
            <Card key={category} interactive={false}>
              <div className="ndsc-card__meta-row">
                <h2 className="ndsc-card__title">{category}</h2>
                <span className="ndsc-badge">{catSkills.length}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginTop: '0.35rem' }}>
                {catSkills.map((sk) => (
                  <div
                    key={sk.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      paddingBottom: '0.65rem',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {sk.name}
                      </strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span className="ndsc-badge ndsc-badge--neutral">
                          {sk.proficiency}
                        </span>
                        <Button
                          size="sm"
                          variant="secondary"
                          aria-label={`Edit ${sk.name}`}
                          icon={<Pencil size={12} />}
                          onClick={() => {
                            setEditingId(sk.id);
                            setForm({
                              name: sk.name,
                              category: sk.category,
                              proficiency: sk.proficiency,
                            });
                            setShowForm(true);
                            setError('');
                            setFeedback('');
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          aria-label={`Remove ${sk.name}`}
                          icon={<Trash2 size={12} />}
                          onClick={() => handleDelete(sk.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>

                    <div
                      style={{
                        width: '100%',
                        height: 6,
                        borderRadius: 'var(--radius-pill)',
                        background: 'var(--surface-badge-neutral)',
                        overflow: 'hidden',
                      }}
                      aria-hidden="true"
                    >
                      <div
                        style={{
                          width: proficiencyPercent(sk.proficiency),
                          height: '100%',
                          borderRadius: 'var(--radius-pill)',
                          background: 'var(--gradient-cta-primary)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
