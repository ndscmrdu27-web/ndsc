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

export function AboutPage() {
  const [links, setLinks] = useState<SocialLinksSettings>({
    linkedInUrl: '',
    instagramUrl: '',
    locationUrl: '',
    locationLabel: '',
  });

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

  const channels = [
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
        subtitle="Click an icon below to open our official social page or campus location."
      >
        <div className="ndsc-about-connect">
          <div className="ndsc-about-icons">
            {channels.map((ch) => {
              const Icon = ch.icon;
              if (ch.url) {
                return (
                  <a
                    key={ch.key}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ndsc-about-icon-btn"
                    aria-label={`Open ${ch.label}${ch.subtitle ? ` (${ch.subtitle})` : ''}`}
                  >
                    <span className="ndsc-about-icon-badge" aria-hidden="true">
                      <Icon size={38} />
                    </span>
                    <span className="ndsc-about-icon-label">{ch.label}</span>
                    <span className="ndsc-about-icon-hint">
                      {ch.subtitle || `Open ${ch.label}`}{' '}
                      <ExternalLink size={12} aria-hidden="true" />
                    </span>
                  </a>
                );
              }

              return (
                <div
                  key={ch.key}
                  className="ndsc-about-icon-btn ndsc-about-icon-btn--disabled"
                  aria-disabled="true"
                >
                  <span className="ndsc-about-icon-badge" aria-hidden="true">
                    <Icon size={38} />
                  </span>
                  <span className="ndsc-about-icon-label">{ch.label}</span>
                  <span className="ndsc-about-icon-hint">
                    {ch.subtitle || 'Link not set yet'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </SectionContainer>
    </>
  );
}
