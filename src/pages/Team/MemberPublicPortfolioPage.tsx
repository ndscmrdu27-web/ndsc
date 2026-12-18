import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Code2,
  ExternalLink,
  Eye,
  FolderGit2,
  Github,
  Globe,
  IdCard,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Trophy,
  User,
} from 'lucide-react';
import {
  memberPortalService,
  type PublicMemberPortfolio,
} from '../../services/memberPortalService';
import type { MemberSkill } from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/Shared/StatusStates';
import './MemberPublicPortfolioPage.css';

type PortfolioTab =
  | 'all'
  | 'profile'
  | 'achievements'
  | 'projects'
  | 'skills'
  | 'certificates';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isCutoutImage(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith('data:image/webp') ||
    url.startsWith('data:image/png') ||
    /\.webp($|\?|#)|\.png($|\?|#)|#cutout/i.test(url)
  );
}

export function MemberPublicPortfolioPage() {
  const { memberId = '' } = useParams<{ memberId: string }>();

  const [portfolio, setPortfolio] = useState<PublicMemberPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<PortfolioTab>('all');

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await memberPortalService.getPublicMemberPortfolio(memberId);
    if (!res.ok || !res.data) {
      setPortfolio(null);
      setError(res.error ?? 'Member profile could not be loaded.');
    } else {
      setPortfolio(res.data);
    }
    setLoading(false);
  }, [memberId]);

  useEffect(() => {
    void loadPortfolio();
  }, [loadPortfolio]);

  const groupedSkills = useMemo(() => {
    if (!portfolio) return [] as Array<[string, MemberSkill[]]>;
    const map = new Map<string, MemberSkill[]>();
    for (const s of portfolio.skills) {
      const list = map.get(s.category) ?? [];
      list.push(s);
      map.set(s.category, list);
    }
    return Array.from(map.entries());
  }, [portfolio]);

  if (loading) {
    return (
      <div className="ndsc-container ndsc-readonly-portal">
        <LoadingState label="Loading member portfolio..." />
      </div>
    );
  }

  if (error || !portfolio) {
    return (
      <div className="ndsc-container ndsc-container--narrow ndsc-readonly-portal">
        <ErrorState
          title="Member Portfolio Unavailable"
          description={error || 'This team member profile is unavailable.'}
          action={
            <Button to="/team" variant="white" icon={<ArrowLeft size={16} />}>
              Back to Our Team
            </Button>
          }
        />
      </div>
    );
  }

  const { teamMember, profile, achievements, projects, skills, certificates } =
    portfolio;
  const verifiedAchievementsCount = achievements.filter((a) => a.verified).length;
  const displayName = teamMember.fullName || profile?.fullName || 'NDSC Member';
  const displayRollNumber = profile?.studentId || teamMember.rollNumber;
  const displayDepartment = profile?.department || teamMember.department;
  const displayPhone = profile?.phone || teamMember.phoneNumber;
  const displayBio = profile?.bio || teamMember.bio;
  const displayLinkedIn = profile?.linkedInUrl || teamMember.linkedInUrl;
  const displayGithub = profile?.githubUrl || teamMember.githubUrl;
  const displayPortfolio = profile?.portfolioUrl || teamMember.portfolioUrl;
  const displayPhoto = teamMember.photoUrl || profile?.avatarUrl || '';
  const cutout = isCutoutImage(displayPhoto);

  const showSection = (section: Exclude<PortfolioTab, 'all'>) =>
    activeTab === 'all' || activeTab === section;

  return (
    <div className="ndsc-container ndsc-readonly-portal">
      {/* Strict View-Only Banner */}
      <div className="ndsc-readonly-banner" role="status">
        <span className="ndsc-readonly-banner__tag">
          <Eye size={16} aria-hidden="true" />
          <span>Member Portal &middot; View-Only Mode (Public Showcase)</span>
        </span>
        <Button to="/team" size="sm" variant="outline-light" icon={<ArrowLeft size={15} />}>
          Back to Our Team
        </Button>
      </div>

      {/* Member Identity Card */}
      <Card interactive={false}>
        <div className="ndsc-readonly-hero">
          <div className="ndsc-readonly-avatar">
            {displayPhoto ? (
              <img
                src={displayPhoto}
                alt={displayName}
                className={cutout ? 'ndsc-readonly-avatar--cutout' : undefined}
              />
            ) : (
              getInitials(displayName)
            )}
          </div>

          <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              <span className="ndsc-badge">{teamMember.position}</span>
              {teamMember.teamGroup && (
                <span className="ndsc-badge ndsc-badge--neutral">
                  {teamMember.teamGroup}
                </span>
              )}
              <span className="ndsc-badge ndsc-badge--neutral">Read-Only</span>
            </div>

            <h1 style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.9rem)', fontWeight: 700 }}>
              {displayName}
            </h1>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.4rem 1.15rem',
                fontSize: '0.9rem',
                color: 'var(--text-secondary)',
              }}
            >
              {displayRollNumber && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <IdCard size={14} aria-hidden="true" /> Roll No: {displayRollNumber}
                </span>
              )}
              {displayDepartment && <span>{displayDepartment}</span>}
              {profile?.institution && <span>{profile.institution}</span>}
              {profile?.academicYear && <span>{profile.academicYear}</span>}
              {profile?.location && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <MapPin size={14} aria-hidden="true" /> {profile.location}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.2rem' }}>
              {profile?.email && (
                <a
                  href={`mailto:${profile.email}`}
                  className="ndsc-profile-card__linkedin"
                >
                  <Mail size={14} /> <span>{profile.email}</span>
                </a>
              )}
              {displayPhone && (
                <a
                  href={`tel:${displayPhone}`}
                  className="ndsc-profile-card__linkedin"
                >
                  <Phone size={14} /> <span>{displayPhone}</span>
                </a>
              )}
              {displayLinkedIn && (
                <a
                  href={displayLinkedIn}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ndsc-profile-card__linkedin"
                >
                  <Linkedin size={14} /> <span>LinkedIn</span>
                </a>
              )}
              {displayGithub && (
                <a
                  href={displayGithub}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ndsc-profile-card__linkedin"
                >
                  <Github size={14} /> <span>GitHub</span>
                </a>
              )}
              {displayPortfolio && (
                <a
                  href={displayPortfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ndsc-profile-card__linkedin"
                >
                  <Globe size={14} /> <span>Portfolio</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </Card>

      {!profile && (
        <div className="ndsc-alert ndsc-alert--info" role="status">
          This team member has not linked a Member Portal account yet — showing official NDSC team profile details.
        </div>
      )}

      {/* Portfolio Overview Metrics */}
      <div className="ndsc-grid ndsc-grid--4">
        <Card interactive={false}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="ndsc-badge">Achievements</span>
            <Trophy size={18} style={{ color: 'var(--text-accent)' }} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{achievements.length}</div>
          <p className="ndsc-card__body">{verifiedAchievementsCount} verified</p>
        </Card>

        <Card interactive={false}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="ndsc-badge">Projects</span>
            <FolderGit2 size={18} style={{ color: 'var(--text-accent)' }} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{projects.length}</div>
          <p className="ndsc-card__body">Technical showcases</p>
        </Card>

        <Card interactive={false}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="ndsc-badge">Skills</span>
            <Code2 size={18} style={{ color: 'var(--text-accent)' }} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{skills.length}</div>
          <p className="ndsc-card__body">Technical &amp; soft skills</p>
        </Card>

        <Card interactive={false}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="ndsc-badge">Certificates</span>
            <Award size={18} style={{ color: 'var(--text-accent)' }} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{certificates.length}</div>
          <p className="ndsc-card__body">Issued NDSC certificates</p>
        </Card>
      </div>

      {/* View-Only Section Switcher */}
      <div className="ndsc-readonly-tabs" role="tablist" aria-label="Member portfolio sections">
        {(
          [
            { key: 'all', label: 'All Sections' },
            { key: 'profile', label: 'Profile Details' },
            { key: 'achievements', label: `Achievements (${achievements.length})` },
            { key: 'projects', label: `Projects (${projects.length})` },
            { key: 'skills', label: `Skills (${skills.length})` },
            { key: 'certificates', label: `Certificates (${certificates.length})` },
          ] as Array<{ key: PortfolioTab; label: string }>
        ).map((tab) => (
          <Button
            key={tab.key}
            size="sm"
            variant={activeTab === tab.key ? 'white' : 'outline-light'}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Profile Details */}
      {showSection('profile') && (
        <Card interactive={false}>
          <h2 className="ndsc-card__title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={18} style={{ color: 'var(--text-accent)' }} /> Profile Information
          </h2>

          {displayBio && (
            <p className="ndsc-card__body" style={{ marginTop: '0.25rem' }}>
              {displayBio}
            </p>
          )}

          <div className="ndsc-readonly-meta-grid" style={{ marginTop: '0.5rem' }}>
            <div>
              <span className="ndsc-readonly-field-label">Full Name</span>
              <span className="ndsc-readonly-field-value">{displayName}</span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Community Position</span>
              <span className="ndsc-readonly-field-value">{teamMember.position}</span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Roll Number / Student ID</span>
              <span className="ndsc-readonly-field-value">{displayRollNumber || '—'}</span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Institution</span>
              <span className="ndsc-readonly-field-value">{profile?.institution || '—'}</span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Department</span>
              <span className="ndsc-readonly-field-value">{displayDepartment || '—'}</span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Degree / Course</span>
              <span className="ndsc-readonly-field-value">{profile?.degreeCourse || '—'}</span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Academic Year / Section</span>
              <span className="ndsc-readonly-field-value">
                {[profile?.academicYear, profile?.section ? `Section ${profile.section}` : '']
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Graduation Year</span>
              <span className="ndsc-readonly-field-value">{profile?.graduationYear || '—'}</span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Career Interests</span>
              <span className="ndsc-readonly-field-value">{profile?.careerInterests || '—'}</span>
            </div>
            <div>
              <span className="ndsc-readonly-field-label">Areas of Interest</span>
              <span className="ndsc-readonly-field-value">{profile?.areasOfInterest || '—'}</span>
            </div>
          </div>
        </Card>
      )}

      {/* Achievements */}
      {showSection('achievements') && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Trophy size={19} style={{ color: 'var(--text-accent)' }} /> Achievements ({achievements.length})
          </h2>

          {achievements.length === 0 ? (
            <EmptyState
              icon={<Trophy size={22} />}
              title="No achievements recorded yet"
              description="Verified and self-submitted achievements for this member will appear here."
            />
          ) : (
            <div className="ndsc-grid ndsc-grid--2">
              {achievements.map((item) => (
                <Card key={item.id} interactive={false}>
                  <div className="ndsc-card__meta-row">
                    <span className="ndsc-badge">{item.category}</span>
                    <span className="ndsc-badge ndsc-badge--neutral">
                      {item.verified ? (
                        <>
                          <ShieldCheck size={12} /> Verified
                        </>
                      ) : (
                        'Unverified'
                      )}
                    </span>
                  </div>

                  <h3 className="ndsc-card__title">{item.title}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-accent)' }}>
                    {item.issuingOrganization}
                    {item.dateReceived ? ` • ${item.dateReceived}` : ''}
                  </p>
                  {item.description && (
                    <p className="ndsc-card__body">{item.description}</p>
                  )}

                  {item.proofUrl && (
                    <div className="ndsc-card__footer">
                      <Button
                        href={item.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        size="sm"
                        variant="secondary"
                        iconRight={<ExternalLink size={13} />}
                      >
                        View Proof
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Projects */}
      {showSection('projects') && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FolderGit2 size={19} style={{ color: 'var(--text-accent)' }} /> Projects ({projects.length})
          </h2>

          {projects.length === 0 ? (
            <EmptyState
              icon={<FolderGit2 size={22} />}
              title="No projects showcased yet"
              description="Projects added by this member will appear here for review."
            />
          ) : (
            <div className="ndsc-grid ndsc-grid--2">
              {projects.map((proj) => (
                <Card key={proj.id} interactive={false}>
                  {proj.imageUrl && (
                    <img
                      src={proj.imageUrl}
                      alt={proj.title}
                      style={{
                        width: 'calc(100% + 3rem)',
                        margin: '-1.5rem -1.5rem 0.25rem',
                        height: 165,
                        objectFit: 'cover',
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    />
                  )}
                  <div className="ndsc-card__meta-row">
                    <span className="ndsc-badge">{proj.category}</span>
                    <span className="ndsc-badge ndsc-badge--neutral">{proj.status}</span>
                  </div>

                  <h3 className="ndsc-card__title">{proj.title}</h3>
                  <p className="ndsc-card__body">{proj.description}</p>

                  {proj.techStack.length > 0 && (
                    <div className="ndsc-readonly-stack">
                      {proj.techStack.map((tech) => (
                        <span key={tech} className="ndsc-badge ndsc-badge--neutral">
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  {(proj.teamMembers || proj.startDate || proj.completionDate) && (
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {proj.teamMembers ? `Team: ${proj.teamMembers}` : ''}
                      {proj.teamMembers && (proj.startDate || proj.completionDate)
                        ? ' • '
                        : ''}
                      {proj.startDate || proj.completionDate
                        ? `${proj.startDate || '...'} → ${proj.completionDate || 'Present'}`
                        : ''}
                    </p>
                  )}

                  {(proj.githubUrl || proj.liveDemoUrl) && (
                    <div className="ndsc-card__footer" style={{ justifyContent: 'flex-start' }}>
                      {proj.githubUrl && (
                        <Button
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="sm"
                          variant="secondary"
                          icon={<Github size={14} />}
                        >
                          GitHub
                        </Button>
                      )}
                      {proj.liveDemoUrl && (
                        <Button
                          href={proj.liveDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="sm"
                          variant="secondary"
                          iconRight={<ExternalLink size={14} />}
                        >
                          Live Demo
                        </Button>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Skills */}
      {showSection('skills') && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Code2 size={19} style={{ color: 'var(--text-accent)' }} /> Skills ({skills.length})
          </h2>

          {groupedSkills.length === 0 ? (
            <EmptyState
              icon={<Code2 size={22} />}
              title="No skills listed yet"
              description="Skills added by this member will appear grouped by category."
            />
          ) : (
            <div className="ndsc-grid ndsc-grid--2">
              {groupedSkills.map(([category, items]) => (
                <Card key={category} interactive={false}>
                  <h3 className="ndsc-card__title">{category}</h3>
                  <div className="ndsc-readonly-stack">
                    {items.map((skill) => (
                      <span key={skill.id} className="ndsc-badge">
                        {skill.name} &bull; {skill.proficiency}
                      </span>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Issued NDSC Certificates */}
      {showSection('certificates') && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={19} style={{ color: 'var(--text-accent)' }} /> Official NDSC Certificates ({certificates.length})
          </h2>

          {certificates.length === 0 ? (
            <EmptyState
              icon={<Award size={22} />}
              title="No official certificates issued yet"
              description="Certificates officially issued by NDSC for this member will appear here."
            />
          ) : (
            <div className="ndsc-grid ndsc-grid--2">
              {certificates.map((cert) => (
                <Card key={cert.id} interactive={false}>
                  <div className="ndsc-card__meta-row">
                    <span className="ndsc-badge">
                      <CheckCircle2 size={12} /> Issued
                    </span>
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {cert.issueDate}
                    </span>
                  </div>
                  <h3 className="ndsc-card__title">{cert.title}</h3>
                  <p className="ndsc-card__body">{cert.programTitle}</p>
                  {cert.fileUrl && (
                    <div className="ndsc-card__footer">
                      <Button
                        href={cert.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        size="sm"
                        variant="secondary"
                        iconRight={<ExternalLink size={13} />}
                      >
                        View / Download
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
