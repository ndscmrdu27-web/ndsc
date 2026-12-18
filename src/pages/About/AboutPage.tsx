import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  ExternalLink,
  Instagram,
  Linkedin,
  MapPin,
  Users,
} from 'lucide-react';
import { subscribeSyncTopics } from '../../lib/syncBus';
import {
  siteSettingsService,
  type SocialLinksSettings,
} from '../../services/siteSettingsService';
import { PageHeader } from '../../components/Shared/PageHeader';
import { SectionContainer } from '../../components/Shared/SectionContainer';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';
import './AboutPage.css';

type SocialChannel = 'linkedin' | 'instagram' | 'location';

export function AboutPage() {
  const [links, setLinks] = useState<SocialLinksSettings>({
    linkedInUrl: '',
    instagramUrl: '',
    locationUrl: '',
    locationLabel: '',
  });
  const [selectedChannel, setSelectedChannel] = useState<SocialChannel | null>(
    null
  );

  const loadLinks = useCallback(async () => {
    const res = await siteSettingsService.getSocialLinks();
    if (res.ok) {
      setLinks(res.data);
    }
  }, []);

  useEffect(() => {
    void loadLinks();
    return subscribeSyncTopics(
      ['settings', 'all'],
      () => {
        void loadLinks();
      },
      ['site_settings']
    );
  }, [loadLinks]);

  const channels: Array<{
    key: SocialChannel;
    label: string;
    url: string;
    subtitle?: string;
    icon: typeof Linkedin;
  }> = [
    {
      key: 'linkedin',
      label: 'LinkedIn',
      url: links.linkedInUrl.trim(),
      icon: Linkedin,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      url: links.instagramUrl.trim(),
      icon: Instagram,
    },
    {
      key: 'location',
      label: 'Location',
      url: links.locationUrl.trim(),
      subtitle: links.locationLabel.trim() || undefined,
      icon: MapPin,
    },
  ];

  const activeChannel =
    channels.find((ch) => ch.key === selectedChannel) ?? null;

  return (
    <>
      <PageHeader
        title="About Nova DataScience Community"
        description="Nova DataScience Community (NDSC) is a university-focused CSE Data Science community bringing together students, developers, and researchers."
        actions={
          <>
            <Button to="/events" variant="white">
              Explore Events
            </Button>
            <Button to="/team" variant="outline-light">
              Meet Our Team
            </Button>
          </>
        }
      />

      <SectionContainer
        title="Community Focus"
        subtitle="Clear, practical initiatives supporting student growth in data science and applied computing."
      >
        <div className="ndsc-grid ndsc-grid--3">
          <Card>
            <div style={{ color: 'var(--text-accent)' }} aria-hidden="true">
              <Compass size={22} />
            </div>
            <h3 className="ndsc-card__title">Peer Learning</h3>
            <p className="ndsc-card__body">
              Collaborative study circles and guided technical discussions for
              learners across foundational and advanced topics.
            </p>
          </Card>

          <Card>
            <div style={{ color: 'var(--text-accent)' }} aria-hidden="true">
              <BookOpen size={22} />
            </div>
            <h3 className="ndsc-card__title">Hands-On Workshops</h3>
            <p className="ndsc-card__body">
              Practical workshops emphasizing clean data engineering, statistical
              reasoning, and reproducible machine learning.
            </p>
          </Card>

          <Card>
            <div style={{ color: 'var(--text-accent)' }} aria-hidden="true">
              <Users size={22} />
            </div>
            <h3 className="ndsc-card__title">Academic &amp; Student Synergy</h3>
            <p className="ndsc-card__body">
              Supported by departmental leadership and faculty coordination to
              connect student curiosity with academic rigor.
            </p>
          </Card>
        </div>
      </SectionContainer>

      <SectionContainer
        title="Connect & Location"
        subtitle="Click an icon below to view and open our official social links or campus location."
      >
        <div className="ndsc-about-connect">
          <div className="ndsc-about-icons">
            {channels.map((ch) => {
              const Icon = ch.icon;
              const isSelected = selectedChannel === ch.key;
              return (
                <button
                  key={ch.key}
                  type="button"
                  className={`ndsc-about-icon-btn ${
                    isSelected ? 'ndsc-about-icon-btn--active' : ''
                  }`}
                  onClick={() =>
                    setSelectedChannel((prev) =>
                      prev === ch.key ? null : ch.key
                    )
                  }
                  aria-pressed={isSelected}
                >
                  <span className="ndsc-about-icon-badge" aria-hidden="true">
                    <Icon size={38} />
                  </span>
                  <span className="ndsc-about-icon-label">{ch.label}</span>
                  <span className="ndsc-about-icon-hint">
                    {isSelected ? 'Hide link' : 'Click to view link'}
                  </span>
                </button>
              );
            })}
          </div>

          {activeChannel && (
            <div className="ndsc-about-link-panel" role="region" aria-label={`${activeChannel.label} link`}>
              <div className="ndsc-about-link-info">
                <strong style={{ color: 'var(--text-primary)', fontSize: '1.02rem' }}>
                  {activeChannel.label}
                  {activeChannel.subtitle ? ` — ${activeChannel.subtitle}` : ''}
                </strong>
                {activeChannel.url ? (
                  <a
                    href={activeChannel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ndsc-about-link-url"
                  >
                    {activeChannel.url}
                  </a>
                ) : (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                    Link not configured yet by NDSC Admin.
                  </span>
                )}
              </div>

              {activeChannel.url && (
                <Button
                  href={activeChannel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="white"
                  size="sm"
                  iconRight={<ExternalLink size={15} />}
                >
                  Open {activeChannel.label}
                </Button>
              )}
            </div>
          )}
        </div>
      </SectionContainer>
    </>
  );
}
