import { AlertTriangle, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import './StatusStates.css';

export function LoadingState({
  label = 'Loading content...',
}: {
  label?: string;
}) {
  return (
    <div className="ndsc-state" role="status" aria-live="polite">
      <div className="ndsc-spinner" aria-hidden="true" />
      <p className="ndsc-state__desc">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="ndsc-state">
      <div className="ndsc-state__icon" aria-hidden="true">
        {icon ?? <Inbox size={22} />}
      </div>
      <h3 className="ndsc-state__title">{title}</h3>
      <p className="ndsc-state__desc">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load this view',
  description,
  action,
}: {
  title?: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="ndsc-state ndsc-state--error" role="alert">
      <div className="ndsc-state__icon" aria-hidden="true">
        <AlertTriangle size={22} />
      </div>
      <h3 className="ndsc-state__title">{title}</h3>
      <p className="ndsc-state__desc">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
}
