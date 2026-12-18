import type { ReactNode } from 'react';
import './SectionContainer.css';

interface SectionContainerProps {
  id?: string;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  tinted?: boolean;
  narrow?: boolean;
  children: ReactNode;
}

export function SectionContainer({
  id,
  title,
  subtitle,
  action,
  tinted = false,
  narrow = false,
  children,
}: SectionContainerProps) {
  return (
    <section
      id={id}
      className={`ndsc-section ${tinted ? 'ndsc-section--tinted' : ''}`}
    >
      <div
        className={`ndsc-container ${narrow ? 'ndsc-container--narrow' : ''}`}
      >
        {(title || subtitle || action) && (
          <div className="ndsc-section__head">
            <div className="ndsc-section__head-copy">
              {title && <h2 className="ndsc-section__title">{title}</h2>}
              {subtitle && <p className="ndsc-section__subtitle">{subtitle}</p>}
            </div>
            {action && <div>{action}</div>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
