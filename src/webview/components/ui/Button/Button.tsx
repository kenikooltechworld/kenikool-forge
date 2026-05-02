/**
 * Reusable Button component for Kenikool Forge
 *
 * Provides consistent button styling and behavior across the application
 */

import React from 'react';
import { ButtonProps, IconButtonProps } from './Button.types';

export const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  disabled = false,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  className = '',
  title,
  type = 'button',
}) => {
  const baseClasses =
    'inline-flex items-center justify-center font-medium transition-colors duration-200 focus-vscode disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  const variantClasses = {
    primary: 'btn-vscode-primary',
    secondary: 'btn-vscode-secondary',
    ghost: 'btn-vscode-secondary hover:btn-vscode-secondary',
    danger: 'bg-kf-error hover:bg-red-600 text-white',
  };

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs gap-1 rounded-sm',
    md: 'px-3 py-1.5 text-sm gap-2 rounded-md',
    lg: 'px-4 py-2 text-base gap-2 rounded-lg',
  };

  const buttonClasses = [baseClasses, variantClasses[variant], sizeClasses[size], className]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={buttonClasses}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {icon && iconPosition === 'left' && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
      {icon && iconPosition === 'right' && <span className="shrink-0">{icon}</span>}
    </button>
  );
};

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onClick,
  disabled = false,
  size = 'md',
  className = '',
  title,
  'aria-label': ariaLabel,
}) => {
  const baseClasses =
    'inline-flex items-center justify-center transition-colors duration-200 focus-vscode disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer btn-vscode-secondary';

  const sizeClasses = {
    xs: 'w-6 h-6 rounded-sm',
    sm: 'w-7 h-7 rounded-sm',
    md: 'w-8 h-8 rounded-md',
    lg: 'w-10 h-10 rounded-lg',
  };

  const buttonClasses = [baseClasses, sizeClasses[size], className].filter(Boolean).join(' ');

  return (
    <button
      type="button"
      className={buttonClasses}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
    >
      <span className="shrink-0">{icon}</span>
    </button>
  );
};
