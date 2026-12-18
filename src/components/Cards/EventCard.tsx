import { Calendar, CalendarDays, Clock, MapPin } from 'lucide-react';
import type { EventRecord } from '../../types/community';
import { Button } from '../Buttons/Button';
import './ProgramCard.css';

interface EventCardProps {
  event: EventRecord;
  onRegisterClick: (event: EventRecord) => void;
}

function isPastDeadline(deadline?: string): boolean {
  if (!deadline) return false;
  const today = new Date().toISOString().slice(0, 10);
  return deadline < today;
}

export function EventCard({ event, onRegisterClick }: EventCardProps) {
  const deadlinePassed = isPastDeadline(event.registrationDeadline);
  const isOpen = event.registrationStatus === 'open' && !deadlinePassed;
  const cleanDescription = event.description.replace(/\s+/g, ' ').trim();

  return (
    <article className="ndsc-program-card">
      <div className="ndsc-program-card__media">
        {event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.title}
            className="ndsc-program-card__img"
          />
        ) : (
          <div className="ndsc-program-card__placeholder">
            <div className="ndsc-program-card__icon-circle" aria-hidden="true">
              <CalendarDays size={24} />
            </div>
            <span>Event Cover</span>
          </div>
        )}
      </div>

      <div className="ndsc-program-card__body">
        <div className="ndsc-card__meta-row">
          <span className="ndsc-badge">
            <Calendar size={13} />
            {event.eventDate}
          </span>
          <span className="ndsc-badge ndsc-badge--neutral">
            {deadlinePassed
              ? 'Deadline Passed'
              : event.registrationStatus === 'open'
                ? 'Open'
                : event.registrationStatus === 'full'
                  ? 'Full'
                  : 'Closed'}
          </span>
        </div>

        <h3 className="ndsc-program-card__title" title={event.title}>
          {event.title}
        </h3>

        {cleanDescription && (
          <p className="ndsc-program-card__desc" title={cleanDescription}>
            {cleanDescription}
          </p>
        )}

        <div className="ndsc-program-card__details">
          {event.eventTime && (
            <span className="ndsc-program-card__detail-row">
              <Clock size={13} />
              <span>{event.eventTime}</span>
            </span>
          )}
          {event.venue && (
            <span className="ndsc-program-card__detail-row">
              <MapPin size={13} />
              <span>{event.venue}</span>
            </span>
          )}
          {event.registrationDeadline && (
            <span className="ndsc-program-card__detail-row">
              <Calendar size={13} />
              <span>Deadline: {event.registrationDeadline}</span>
            </span>
          )}
        </div>

        <div className="ndsc-program-card__footer">
          <Button
            variant={isOpen ? 'primary' : 'secondary'}
            size="sm"
            disabled={!isOpen}
            onClick={() => onRegisterClick(event)}
          >
            {isOpen ? 'Register' : deadlinePassed ? 'Deadline Passed' : 'Registration Closed'}
          </Button>
        </div>
      </div>
    </article>
  );
}
