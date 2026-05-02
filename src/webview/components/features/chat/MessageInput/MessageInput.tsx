/**
 * Message input component for chat interface
 *
 * Handles user message input with send functionality and footer controls
 */

import { Hash, Paperclip, Send } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StateManager } from '../../../../services/StateManager';
import { IconButton } from '../../../ui/Button';
import { TextArea } from '../../../ui/Input';
import { ModelInfo, ModelSelector } from '../../models/ModelSelector';
import { MessageInputProps } from './MessageInput.types';

const stateManager = StateManager.getInstance();
const useStore = stateManager.getStore();

export const MessageInput: React.FC<MessageInputProps> = ({
  value,
  onChange,
  onSend,
  disabled = false,
  placeholder = 'Type your message here... (Press Enter to send, Shift+Enter for new line)',
  className = '',
  inputRef,
  onKeyDown: customOnKeyDown,
}) => {
  const { models } = useStore();
  const [availableModels, setAvailableModels] = useState<ModelInfo[]>([]);
  const [autopilot, setAutopilot] = useState(false);

  // Listen for available models from extension
  useEffect(() => {
    const handleMessage = (event: MessageEvent): void => {
      const message = event.data;
      if (message.type === 'availableModels' && Array.isArray(message.payload)) {
        const modelInfos: ModelInfo[] = message.payload.map((m: any) => ({
          id: m.id,
          name: m.name,
          description: m.description,
          status: 'available',
          contextWindow: m.contextWindow,
          maxTokens: m.maxTokens,
          capabilities: m.capabilities,
          recommendedUse: m.recommendedUse,
          performance: m.performance,
          resourceUsage: m.resourceUsage,
          limitations: m.limitations,
          documentation: m.documentation,
        }));
        setAvailableModels(modelInfos);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    // Call custom onKeyDown first (for message history navigation)
    if (customOnKeyDown) {
      customOnKeyDown(event);
      // If the event was prevented (e.g., by arrow key navigation), don't send
      if (event.defaultPrevented) {
        return;
      }
    }

    // Then handle Enter to send
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      console.log('Enter key pressed, calling onSend');
      onSend();
    }
  };

  const handleModelSelect = (modelId: string): void => {
    useStore.getState().setActiveModel(modelId);
    // Send message to extension to switch model
    if (window.vscodePostMessage) {
      window.vscodePostMessage({
        type: 'switchModel',
        payload: { modelId },
      });
    }
  };

  const handleToggleFavorite = (modelId: string): void => {
    console.log('Toggle favorite for model:', modelId);
    // TODO: Implement favorite toggling in state management
  };

  const handleRefreshHealth = (modelId: string): void => {
    console.log('Refresh health for model:', modelId);
    // TODO: Send refresh health message to extension
  };

  const handleAutopilotToggle = (): void => {
    setAutopilot(!autopilot);
    // TODO: Send autopilot state to extension
    console.log('Autopilot toggled:', !autopilot);
  };

  const handleHashClick = (): void => {
    console.log('Hash clicked');
    // TODO: Implement context/file reference functionality
  };

  const handleAttachmentClick = (): void => {
    console.log('Attachment clicked');
    // TODO: Implement file attachment functionality
  };

  const canSend = value.trim().length > 0 && !disabled;

  const containerClasses = ['flex-shrink-0 border-t border-vscode bg-vscode p-3', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={containerClasses}>
      {/* Footer controls row */}
      <div className="flex items-center gap-2 mb-2">
        {/* Left side: Hash, Paperclip, Status */}
        <div className="flex items-center gap-2">
          {/* Hash icon in circular button */}
          <button
            onClick={handleHashClick}
            className="w-7 h-7 rounded-full bg-vscode-input hover:bg-vscode-hover flex items-center justify-center transition-colors cursor-pointer"
            title="Add context reference"
            aria-label="Add context reference"
          >
            <Hash size={14} className="text-vscode" />
          </button>

          {/* Paperclip icon in circular button */}
          <button
            onClick={handleAttachmentClick}
            className="w-7 h-7 rounded-full bg-vscode-input hover:bg-vscode-hover flex items-center justify-center transition-colors cursor-pointer"
            title="Attach file"
            aria-label="Attach file"
          >
            <Paperclip size={14} className="text-vscode" />
          </button>

          {/* Status indicator - circular */}
          <div
            className="w-2 h-2 rounded-full bg-yellow-500"
            title="Status indicator"
            aria-label="Status: Active"
          />
        </div>

        {/* Right side: Model selector and Autopilot toggle */}
        <div className="flex items-center gap-3 ml-auto">
          {/* Model selector - using the existing ModelSelector component */}
          <ModelSelector
            models={availableModels}
            activeModel={models.activeModel}
            onModelSelect={handleModelSelect}
            onToggleFavorite={handleToggleFavorite}
            onRefreshHealth={handleRefreshHealth}
            disabled={disabled || models.isConnecting}
            showHealthStatus={true}
            showPerformanceMetrics={false}
            showResourceUsage={false}
            allowReordering={false}
          />

          {/* Autopilot toggle - proper toggle switch */}
          <button
            onClick={handleAutopilotToggle}
            className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-vscode-hover transition-colors cursor-pointer"
            aria-label={`Autopilot ${autopilot ? 'enabled' : 'disabled'}`}
            title={`Toggle Autopilot (currently ${autopilot ? 'ON' : 'OFF'})`}
          >
            {/* Toggle switch */}
            <div
              className={`w-9 h-5 rounded-full relative transition-colors ${
                autopilot ? 'bg-kf-primary' : 'bg-vscode-muted'
              }`}
            >
              <div
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                  autopilot ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </div>
            {/* Autopilot text */}
            <span className="text-sm text-vscode">Autopilot</span>
          </button>
        </div>
      </div>

      {/* Input row */}
      <div className="flex gap-3 items-end">
        <div className="flex-1">
          <TextArea
            ref={inputRef}
            value={value}
            onChange={onChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            resize="none"
            className="min-h-10 max-h-32"
            aria-label="Message input"
          />
        </div>

        <IconButton
          icon={<Send size={16} />}
          onClick={onSend}
          disabled={!canSend}
          title="Send Message"
          aria-label="Send message"
          className={`p-2.5 ${canSend ? 'bg-kf-primary text-white' : 'btn-vscode-secondary opacity-50'}`}
        />
      </div>
    </div>
  );
};
