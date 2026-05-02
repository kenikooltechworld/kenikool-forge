/**
 * Type definitions for ErrorMessage component
 */

export interface ErrorMessageProps {
  /**
   * Error message to display
   */
  message: string;

  /**
   * Optional error title
   */
  title?: string;

  /**
   * Timestamp when error occurred
   */
  timestamp: Date;

  /**
   * Callback when user clicks retry button
   */
  onRetry?: () => void;

  /**
   * Callback when user dismisses the error
   */
  onDismiss?: () => void;

  /**
   * Whether retry is in progress
   */
  isRetrying?: boolean;
}
