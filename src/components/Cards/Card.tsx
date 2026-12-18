import type { HTMLAttributes, ReactNode } from 'react';
import './Card.css';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'default' | 'subtle';
  interactive?: boolean;
}

export function Card({
  children,
  variant = 'default',
  interactive = true,
  className = '',
  ...rest
}: CardProps) {
  const classes = [
    'ndsc-card',
    variant === 'subtle' ? 'ndsc-card--subtle' : '',
    interactive ? 'ndsc-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...rest}>
      <div className="ndsc-card__inner">{children}</div>
    </div>
  );
}
