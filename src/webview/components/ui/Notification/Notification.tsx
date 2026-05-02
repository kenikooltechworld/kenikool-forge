/**
 * Notification component for displaying toast-style notifications
 */

import { AlertCircle, CheckCircle, Info, X, XCircle } from 'lucide-react';
import React, { useEffect } from 'react';
import { NotificationProps } from './Notification.types';

export const Notification: React.FC<NotificationProps> = ({
  id,
  type,
  title,
  message,
  onDismiss,
}) => {
  // Auto-dismiss after 5 seconds for success/info, 10 seconds for warnings, never for errors
  useEffect(() => {
    if (type === 'success' || type === 'info') {
      const timer = setTimeout(() => {
        onDismiss(id);
      }, 5000);
      return () => clearTimeout(timer);
    } else if (type === 'warning') {
      const timer = setTimeout(() => {
        onDismiss(id);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [id, type, onDismiss]);

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'info':
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getBackgroundColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
      case 'error':
        return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
      case 'warning':
        return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800';
      case 'info':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800';
    }
  };

  const getTextColor = () => {
    switch (type) {
      case 'success':
        return 'text-green-800 dark:text-green-200';
      case 'error':
        return 'text-red-800 dark:text-red-200';
      case 'warning':
        return 'text-yellow-800 dark:text-yellow-200';
      case 'info':
        return 'text-blue-800 dark:text-blue-200';
    }
  };

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-lg border ${getBackgroundColor()} shadow-lg animate-slide-in-right`}
      role="alert"
    >
      <div className="shrink-0 mt-0.5">{getIcon()}</div>
      <div className="flex-1 min-w-0">
        <h4 className={`text-sm font-semibold ${getTextColor()}`}>{title}</h4>
        <p className={`text-xs mt-1 ${getTextColor()}`}>{message}</p>
      </div>
      <button
        onClick={() => onDismiss(id)}
        className={`shrink-0 p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors ${getTextColor()}`}
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
