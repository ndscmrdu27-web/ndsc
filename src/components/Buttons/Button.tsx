import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import './Button.css';

type ButtonVariant = 'primary' | 'secondary' | 'outline-light' | 'ghost' | 'white';
type ButtonSize = 'sm' | 'md' | 'lg';

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  children?: ReactNode;
  className?: string;
}

type ButtonAsButton = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    to?: never;
    href?: never;
  };

type ButtonAsLink = BaseProps & {
  to: string;
  href?: never;
  onClick?: () => void;
};

type ButtonAsExternal = BaseProps & {
  href: string;
  to?: never;
  target?: string;
  rel?: string;
};

export type ButtonProps = ButtonAsButton | ButtonAsLink | ButtonAsExternal;

export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    icon,
    iconRight,
    children,
    className = '',
  } = props;

  const classes = [
    'ndsc-btn',
    `ndsc-btn--${variant}`,
    `ndsc-btn--${size}`,
    fullWidth ? 'ndsc-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {icon && <span aria-hidden="true">{icon}</span>}
      {children && <span>{children}</span>}
      {iconRight && <span aria-hidden="true">{iconRight}</span>}
    </>
  );

  if ('to' in props && props.to) {
    return (
      <Link to={props.to} className={classes} onClick={props.onClick}>
        {content}
      </Link>
    );
  }

  if ('href' in props && props.href) {
    return (
      <a
        href={props.href}
        target={props.target}
        rel={props.rel ?? 'noopener noreferrer'}
        className={classes}
      >
        {content}
      </a>
    );
  }

  const {
    variant: _v,
    size: _s,
    fullWidth: _f,
    icon: _i,
    iconRight: _ir,
    children: _c,
    className: _cn,
    type = 'button',
    ...buttonAttrs
  } = props as ButtonAsButton;

  return (
    <button type={type} className={classes} {...buttonAttrs}>
      {content}
    </button>
  );
}
