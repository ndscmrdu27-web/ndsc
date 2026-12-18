import type { ReactNode } from 'react';
import './PageHeader.css';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  centered?: boolean;
}

export function PageHeader({
  title,
  description,
  actions,
  centered = false,
}: PageHeaderProps) {
  return (
    <header
      className={`ndsc-page-header ${centered ? 'ndsc-page-header--centered' : ''}`}
    >
      <div className="ndsc-container">
        <div className="ndsc-page-header__inner">
          <h1 className="ndsc-page-header__title">{title}</h1>
          {description && (
            <p className="ndsc-page-header__description">{description}</p>
          )}
          {actions && <div className="ndsc-page-header__actions">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
