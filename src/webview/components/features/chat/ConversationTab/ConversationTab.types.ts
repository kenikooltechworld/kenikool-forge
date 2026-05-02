/**
 * Type definitions for ConversationTab component
 */

export interface ConversationTabProps {
  id: string;
  title: string;
  isActive: boolean;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  className?: string;
}

export interface ConversationTabState {
  isHovered: boolean;
  isClosing: boolean;
}
