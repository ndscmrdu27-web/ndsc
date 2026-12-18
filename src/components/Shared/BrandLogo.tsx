import type { CSSProperties } from 'react';
import ndscLogo from '../../assets/ndsc-logo.png';
import './BrandLogo.css';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  title?: string;
  subtitle?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders the unmodified official NDSC logo extracted from the approved ID card.
 */
export function BrandLogo({
  size = 'md',
  showWordmark = true,
  title = 'Nova DataScience Community',
  subtitle,
  className = '',
  style,
}: BrandLogoProps) {
  return (
    <span className={`ndsc-brand-logo ndsc-brand-logo--${size} ${className}`} style={style}>
      <img
        src={ndscLogo}
        alt="Nova DataScience Community (NDSC) official logo"
        className="ndsc-brand-logo__mark"
      />
      {showWordmark && (
        <span className="ndsc-brand-logo__text">
          <span className="ndsc-brand-logo__title">{title}</span>
          {subtitle && <span className="ndsc-brand-logo__subtitle">{subtitle}</span>}
        </span>
      )}
    </span>
  );
}
