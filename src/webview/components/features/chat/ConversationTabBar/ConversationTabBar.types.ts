/**
 * Type definitions for ConversationTabBar component
 */

export interface ConversationTabBarProps {
  conversations: Array<{
    id: string;
    title: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onCloseConversation: (id: string) => void;
  onNewConversation: () => void;
  className?: string;
}

export interface ConversationTabBarState {
  scrollPosition: number;
  canScrollLeft: boolean;
  canScrollRight: boolean;
}
