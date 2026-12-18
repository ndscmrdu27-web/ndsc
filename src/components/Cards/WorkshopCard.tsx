import { BookOpen, Calendar, Clock, MapPin, User } from 'lucide-react';
import type { WorkshopRecord } from '../../types/community';
import { Button } from '../Buttons/Button';
import './ProgramCard.css';

interface WorkshopCardProps {
  workshop: WorkshopRecord;
  onRegisterClick: (workshop: WorkshopRecord) => void;
}

function isPastDeadline(deadline?: string): boolean {
  if (!deadline) return false;
  const today = new Date().toISOString().slice(0, 10);
  return deadline < today;
}

export function WorkshopCard({
  workshop,
  onRegisterClick,
}: WorkshopCardProps) {
  const deadlinePassed = isPastDeadline(workshop.registrationDeadline);
  const isOpen = workshop.registrationStatus === 'open' && !deadlinePassed;
  const cleanDescription = workshop.description.replace(/\s+/g, ' ').trim();

  return (
    <article className="ndsc-program-card">
      <div className="ndsc-program-card__media">
        {workshop.coverImageUrl ? (
          <img
            src={workshop.coverImageUrl}
            alt={workshop.title}
            className="ndsc-program-card__img"
          />
        ) : (
          <div className="ndsc-program-card__placeholder">
            <div className="ndsc-program-card__icon-circle" aria-hidden="true">
              <BookOpen size={24} />
            </div>
            <span>Workshop Cover</span>
          </div>
        )}
      </div>

      <div className="ndsc-program-card__body">
        <div className="ndsc-card__meta-row">
          <span className="ndsc-badge">
            <Calendar size={13} />
            {workshop.workshopDate}
          </span>
          <span className="ndsc-badge ndsc-badge--neutral">
            {deadlinePassed
              ? 'Deadline Passed'
              : workshop.registrationStatus === 'open'
                ? 'Open'
                : workshop.registrationStatus === 'full'
                  ? 'Full'
                  : 'Closed'}
          </span>
        </div>

        <h3 className="ndsc-program-card__title" title={workshop.title}>
          {workshop.title}
        </h3>

        {cleanDescription && (
          <p className="ndsc-program-card__desc" title={cleanDescription}>
            {cleanDescription}
          </p>
        )}

        <div className="ndsc-program-card__details">
          {workshop.workshopTime && (
            <span className="ndsc-program-card__detail-row">
              <Clock size={13} />
              <span>{workshop.workshopTime}</span>
            </span>
          )}
          {workshop.venueOrMeeting && (
            <span className="ndsc-program-card__detail-row">
              <MapPin size={13} />
              <span>{workshop.venueOrMeeting}</span>
            </span>
          )}
          {workshop.speakerInfo && (
            <span className="ndsc-program-card__detail-row">
              <User size={13} />
              <span>{workshop.speakerInfo}</span>
            </span>
          )}
          {workshop.registrationDeadline && (
            <span className="ndsc-program-card__detail-row">
              <Calendar size={13} />
              <span>Deadline: {workshop.registrationDeadline}</span>
            </span>
          )}
        </div>

        <div className="ndsc-program-card__footer">
          <Button
            variant={isOpen ? 'primary' : 'secondary'}
            size="sm"
            disabled={!isOpen}
            onClick={() => onRegisterClick(workshop)}
          >
            {isOpen ? 'Register' : deadlinePassed ? 'Deadline Passed' : 'Registration Closed'}
          </Button>
        </div>
      </div>
    </article>
  );
}
