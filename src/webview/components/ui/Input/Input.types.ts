/**
 * Input component types and interfaces
 */

import { ReactNode } from 'react';

export interface InputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  type?: 'text' | 'password' | 'email' | 'number';
  className?: string;
  id?: string;
  name?: string;
  autoFocus?: boolean;
  maxLength?: number;
  minLength?: number;
  required?: boolean;
  'aria-label'?: string;
  'aria-describedby'?: string;
}

export interface TextAreaProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  name?: string;
  rows?: number;
  autoFocus?: boolean;
  maxLength?: number;
  minLength?: number;
  required?: boolean;
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
  'aria-label'?: string;
  'aria-describedby'?: string;
}

export interface FormFieldProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}
