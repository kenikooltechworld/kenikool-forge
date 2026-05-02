/**
 * Reusable Input components for Kenikool Forge
 *
 * Provides consistent input styling and behavior across the application
 */

import React from 'react';
import { FormFieldProps, InputProps, TextAreaProps } from './Input.types';

export const Input: React.FC<InputProps> = ({
  value,
  onChange,
  placeholder,
  disabled = false,
  type = 'text',
  className = '',
  id,
  name,
  autoFocus = false,
  maxLength,
  minLength,
  required = false,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  const inputClasses = [
    'bg-vscode-input focus-vscode',
    'w-full px-3 py-2 rounded-md text-sm',
    'transition-colors duration-200',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <input
      type={type}
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      disabled={disabled}
      className={inputClasses}
      id={id}
      name={name}
      autoFocus={autoFocus}
      maxLength={maxLength}
      minLength={minLength}
      required={required}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
    />
  );
};

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  (
    {
      value,
      onChange,
      onKeyDown,
      placeholder,
      disabled = false,
      className = '',
      id,
      name,
      rows = 3,
      autoFocus = false,
      maxLength,
      minLength,
      required = false,
      resize = 'vertical',
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
    },
    ref
  ) => {
    const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange(event.target.value);
    };

    const resizeClasses = {
      none: 'resize-none',
      vertical: 'resize-y',
      horizontal: 'resize-x',
      both: 'resize',
    };

    const textAreaClasses = [
      'bg-vscode-input focus-vscode',
      'w-full px-3 py-2 rounded-md text-sm',
      'transition-colors duration-200',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      resizeClasses[resize],
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <textarea
        ref={ref}
        value={value}
        onChange={handleChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        className={textAreaClasses}
        id={id}
        name={name}
        rows={rows}
        autoFocus={autoFocus}
        maxLength={maxLength}
        minLength={minLength}
        required={required}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
      />
    );
  }
);

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  hint,
  required = false,
  children,
  className = '',
}) => {
  const fieldId = React.useId();
  const errorId = error ? `${fieldId}-error` : undefined;
  const hintId = hint ? `${fieldId}-hint` : undefined;

  const fieldClasses = ['space-y-2', error ? 'text-kf-error' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={fieldClasses}>
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-vscode">
          {label}
          {required && <span className="text-kf-error ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        {React.cloneElement(children as React.ReactElement, {
          id: fieldId,
          'aria-describedby': [errorId, hintId].filter(Boolean).join(' ') || undefined,
        })}
      </div>

      {hint && !error && (
        <div id={hintId} className="text-xs text-vscode opacity-70">
          {hint}
        </div>
      )}

      {error && (
        <div id={errorId} className="text-xs text-kf-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
};
