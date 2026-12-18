import { Github, Globe, IdCard, Linkedin, Phone, User } from 'lucide-react';
import './ProfileCard.css';

interface ProfileCardProps {
  roleBadge?: string;
  fullName: string;
  position: string;
  department?: string;
  phoneNumber?: string;
  rollNumber?: string;
  bio?: string;
  photoUrl?: string;
  linkedInUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  showLinkedInSlot?: boolean;
  showRollNumberSlot?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

function isCutoutImage(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith('data:image/webp') ||
    url.startsWith('data:image/png') ||
    /\.webp($|\?|#)|\.png($|\?|#)|#cutout/i.test(url)
  );
}

/**
 * Consistent profile card used across HOD, Faculty Coordinator, and Community Members.
 */
export function ProfileCard({
  roleBadge,
  fullName,
  position,
  department,
  phoneNumber,
  rollNumber,
  bio,
  photoUrl,
  linkedInUrl,
  githubUrl,
  portfolioUrl,
  showLinkedInSlot = false,
  showRollNumberSlot = false,
  onClick,
  ariaLabel,
}: ProfileCardProps) {
  const cleanBio = bio?.trim() ?? '';
  const cleanPhone = phoneNumber?.trim() ?? '';
  const cleanRollNumber = rollNumber?.trim() ?? '';
  const cleanLinkedIn = linkedInUrl?.trim() ?? '';
  const cleanGithub = githubUrl?.trim() ?? '';
  const cleanPortfolio = portfolioUrl?.trim() ?? '';
  const hasAnyLink = Boolean(cleanLinkedIn || cleanGithub || cleanPortfolio);
  const cutout = isCutoutImage(photoUrl);

  return (
    <article
      className={`ndsc-profile-card ${onClick ? 'ndsc-profile-card--clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? ariaLabel || `View ${fullName} member portal` : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="ndsc-profile-card__media">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={fullName}
            className={`ndsc-profile-card__img ${
              cutout ? 'ndsc-profile-card__img--cutout' : ''
            }`.trim()}
          />
        ) : (
          <div className="ndsc-profile-card__placeholder">
            <div className="ndsc-profile-card__avatar-circle" aria-hidden="true">
              <User size={24} />
            </div>
            <span>Photograph Placeholder</span>
          </div>
        )}
      </div>

      <div className="ndsc-profile-card__body">
        {roleBadge && (
          <span className="ndsc-profile-card__role-tag">{roleBadge}</span>
        )}
        <h3 className="ndsc-profile-card__name">{fullName}</h3>
        <p className="ndsc-profile-card__position">{position}</p>
        {department && <p className="ndsc-profile-card__dept">{department}</p>}
        {cleanPhone && (
          <p className="ndsc-profile-card__phone">
            <Phone size={13} aria-hidden="true" />
            <span>{cleanPhone}</span>
          </p>
        )}
        {cleanBio && <p className="ndsc-profile-card__bio">{cleanBio}</p>}

        {showRollNumberSlot ? (
          <div className="ndsc-profile-card__footer">
            {cleanRollNumber ? (
              <span className="ndsc-profile-card__roll">
                <IdCard size={15} aria-hidden="true" />
                <span>Roll No: {cleanRollNumber}</span>
              </span>
            ) : (
              <span className="ndsc-profile-card__linkedin--empty">
                Roll number not provided
              </span>
            )}
          </div>
        ) : (
          showLinkedInSlot && (
            <div className="ndsc-profile-card__footer">
              {hasAnyLink ? (
                <div className="ndsc-profile-card__links">
                  {cleanLinkedIn && (
                    <a
                      href={cleanLinkedIn}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ndsc-profile-card__linkedin"
                    >
                      <Linkedin size={15} />
                      <span>LinkedIn Profile</span>
                    </a>
                  )}
                  {cleanGithub && (
                    <a
                      href={cleanGithub}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ndsc-profile-card__linkedin"
                    >
                      <Github size={15} />
                      <span>GitHub</span>
                    </a>
                  )}
                  {cleanPortfolio && (
                    <a
                      href={cleanPortfolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ndsc-profile-card__linkedin"
                    >
                      <Globe size={15} />
                      <span>Portfolio</span>
                    </a>
                  )}
                </div>
              ) : (
                <span className="ndsc-profile-card__linkedin--empty">
                  LinkedIn link not provided
                </span>
              )}
            </div>
          )
        )}
      </div>
    </article>
  );
}
