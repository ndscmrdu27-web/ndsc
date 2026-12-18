import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/Shared/BrandLogo';
import { ThemeToggle } from '../../components/Shared/ThemeToggle';
import './AuthPages.css';

export function AuthShell({
  title,
  subtitle,
  wide = false,
  children,
}: {
  title: string;
  subtitle: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="ndsc-auth-page">
      <div className="ndsc-auth-theme-bar">
        <ThemeToggle />
      </div>

      <Link
        to="/"
        className="ndsc-auth-brand"
        aria-label="Nova DataScience Community Home"
      >
        <BrandLogo size="lg" />
      </Link>

      <main className={`ndsc-auth-panel ${wide ? 'ndsc-auth-panel--wide' : ''}`}>
        <div className="ndsc-auth-panel__header">
          <h1 className="ndsc-auth-panel__title">{title}</h1>
          <p className="ndsc-auth-panel__subtitle">{subtitle}</p>
        </div>
        {children}
      </main>

      <Link to="/" className="ndsc-auth-back">
        &larr; Back to Nova DataScience Community
      </Link>
    </div>
  );
}
