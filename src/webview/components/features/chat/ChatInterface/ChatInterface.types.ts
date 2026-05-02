/**
 * Chat interface component types
 */

import { ThemeInfo, WebviewMessage } from '@/shared/types';

export interface ChatInterfaceProps {
  theme: ThemeInfo;
  onSendMessage: (message: WebviewMessage) => void;
}
