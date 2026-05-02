/**
 * NotificationContainer - Displays all active notifications
 *
 * NOTE: This component is intentionally minimal. For a VS Code extension,
 * we should use VS Code's native notification system instead of toast notifications.
 * Toast notifications are web-app patterns and don't fit the VS Code UX paradigm.
 */

import React from 'react';

export const NotificationContainer: React.FC = () => {
  // VS Code extensions should use the native notification system
  // via the extension API, not toast notifications.
  // This component is kept for backward compatibility but renders nothing.
  return null;
};
