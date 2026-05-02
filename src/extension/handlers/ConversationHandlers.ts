/**
 * Conversation Handlers
 * Handles conversation-related operations
 */

import { MESSAGE_TYPES } from '../../shared/constants';
import { ConversationManager } from '../ConversationManager';
import { WebviewViewProvider } from '../WebviewViewProvider';

export class ConversationHandlers {
  constructor(
    private _conversationManager: ConversationManager,
    private _webviewViewProvider: WebviewViewProvider
  ) {}

  /**
   * Handle new conversation request
   */
  public async handleNewConversation(payload: unknown, activeModel: string | null): Promise<void> {
    const { model } = payload as { model?: string };

    try {
      const targetModel = model || activeModel;
      if (!targetModel) {
        throw new Error('No active AI model. Please select a model first.');
      }

      const conversationId = await this._conversationManager.createConversation(targetModel);
      console.log(`Created new conversation: ${conversationId} in current workspace`);

      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.CONVERSATION_CREATED,
        payload: {
          conversation: this._conversationManager.getConversation(conversationId),
          activeConversationId: conversationId,
        },
      });

      await this._sendConversationsUpdate();
    } catch (error) {
      console.error('Failed to create new conversation:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to create conversation',
        },
      });
    }
  }

  /**
   * Handle select conversation request
   */
  public async handleSelectConversation(payload: unknown): Promise<void> {
    const { conversationId } = payload as { conversationId: string };

    try {
      const conversation = this._conversationManager.getConversation(conversationId);
      if (!conversation) {
        throw new Error(`Conversation ${conversationId} not found in current workspace`);
      }

      await this._conversationManager.setActiveConversation(conversationId);
      console.log(`Selected conversation: ${conversationId} in current workspace`);

      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.CONVERSATION_UPDATED,
        payload: {
          conversation,
          activeConversationId: conversationId,
        },
      });

      await this._sendContextUsageUpdate(conversationId);
    } catch (error) {
      console.error('Failed to select conversation:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to select conversation',
        },
      });
    }
  }

  /**
   * Handle close conversation request
   */
  public async handleCloseConversation(payload: unknown): Promise<void> {
    const { conversationId } = payload as { conversationId: string };

    try {
      await this._conversationManager.deleteConversation(conversationId);
      console.log(`Deleted conversation: ${conversationId}`);

      const activeConversationId = this._conversationManager.getActiveConversationId();

      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.CONVERSATION_DELETED,
        payload: {
          conversationId,
          activeConversationId,
        },
      });

      await this._sendConversationsUpdate();
    } catch (error) {
      console.error('Failed to close conversation:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to close conversation',
        },
      });
    }
  }

  /**
   * Handle get context usage request
   */
  public async handleGetContextUsage(payload: unknown): Promise<void> {
    const { conversationId } = payload as { conversationId: string };

    try {
      await this._sendContextUsageUpdate(conversationId);
    } catch (error) {
      console.error('Failed to get context usage:', error);
    }
  }

  /**
   * Send context usage update
   */
  public async sendContextUsageUpdate(conversationId: string): Promise<void> {
    await this._sendContextUsageUpdate(conversationId);
  }

  /**
   * Send conversations update
   */
  private async _sendConversationsUpdate(): Promise<void> {
    const conversations = this._conversationManager.getAllConversations();
    const activeConversationId = this._conversationManager.getActiveConversationId();

    await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.CONVERSATIONS_LOADED,
      payload: {
        conversations,
        activeConversationId,
      },
    });
  }

  /**
   * Send context usage update to webview
   */
  private async _sendContextUsageUpdate(conversationId: string): Promise<void> {
    try {
      const conversation = this._conversationManager.getConversation(conversationId);
      if (!conversation) {
        return;
      }

      const usage = this._conversationManager.getContextUsage(conversationId);

      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.CONTEXT_USAGE_UPDATED,
        payload: {
          conversationId,
          usage,
        },
      });
    } catch (error) {
      console.error('Error sending context usage update:', error);
    }
  }
}
