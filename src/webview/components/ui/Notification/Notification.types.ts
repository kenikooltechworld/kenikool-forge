/**
 * Notification component types
 */

export interface NotificationProps {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  onDismiss: (id: string) => void;
}
