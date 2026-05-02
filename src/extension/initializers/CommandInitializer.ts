/**
 * Command Initializer
 * Handles registration of all extension commands
 */

import * as vscode from 'vscode';
import { COMMANDS } from '../../shared/constants';
import { CommandRegistry } from '../CommandRegistry';
import { SpecWorkflowCommands } from '../SpecWorkflowCommands';

export interface CommandHandlers {
  onOpenChat: () => Promise<void>;
  onNewConversation: () => Promise<void>;
  onSelectModel: () => Promise<void>;
  onAskAI: () => Promise<void>;
  onShowSettings: () => Promise<void>;
  onToggleAutopilot: () => Promise<void>;
  onOpenSpecDashboard: () => Promise<void>;
}

export class CommandInitializer {
  static async initialize(
    commandRegistry: CommandRegistry,
    specWorkflowCommands: SpecWorkflowCommands | null,
    handlers: CommandHandlers,
    disposables: vscode.Disposable[]
  ): Promise<void> {
    const commands = [
      {
        id: COMMANDS.OPEN_CHAT,
        title: 'Open Chat',
        category: 'Kenikool Forge',
        handler: handlers.onOpenChat,
      },
      {
        id: COMMANDS.NEW_CONVERSATION,
        title: 'New Conversation',
        category: 'Kenikool Forge',
        handler: handlers.onNewConversation,
      },
      {
        id: COMMANDS.SELECT_MODEL,
        title: 'Select AI Model',
        category: 'Kenikool Forge',
        handler: handlers.onSelectModel,
      },
      {
        id: COMMANDS.ASK_AI,
        title: 'Ask AI',
        category: 'Kenikool Forge',
        handler: handlers.onAskAI,
      },
      {
        id: COMMANDS.SHOW_SETTINGS,
        title: 'Settings',
        category: 'Kenikool Forge',
        handler: handlers.onShowSettings,
      },
      {
        id: COMMANDS.TOGGLE_AUTOPILOT,
        title: 'Toggle Autopilot Mode',
        category: 'Kenikool Forge',
        handler: handlers.onToggleAutopilot,
      },
      {
        id: COMMANDS.CREATE_SPEC,
        title: 'Create New Spec',
        category: 'Kenikool Forge',
        handler: () => specWorkflowCommands?.handleCreateSpec() || Promise.resolve(),
      },
      {
        id: COMMANDS.OPEN_SPEC_DASHBOARD,
        title: 'Open Spec Dashboard',
        category: 'Kenikool Forge',
        handler: handlers.onOpenSpecDashboard,
      },
      {
        id: COMMANDS.GENERATE_REQUIREMENTS,
        title: 'Generate Requirements',
        category: 'Kenikool Forge',
        handler: () => specWorkflowCommands?.handleGenerateRequirements() || Promise.resolve(),
      },
      {
        id: COMMANDS.GENERATE_DESIGN,
        title: 'Generate Design',
        category: 'Kenikool Forge',
        handler: () => specWorkflowCommands?.handleGenerateDesign() || Promise.resolve(),
      },
      {
        id: COMMANDS.GENERATE_TASKS,
        title: 'Generate Tasks',
        category: 'Kenikool Forge',
        handler: () => specWorkflowCommands?.handleGenerateTasks() || Promise.resolve(),
      },
      {
        id: COMMANDS.LIST_SPECS,
        title: 'List All Specs',
        category: 'Kenikool Forge',
        handler: () => specWorkflowCommands?.handleListSpecs() || Promise.resolve(),
      },
      {
        id: COMMANDS.VALIDATE_REQUIREMENTS,
        title: 'Validate Requirements',
        category: 'Kenikool Forge',
        handler: () => specWorkflowCommands?.handleValidateRequirements() || Promise.resolve(),
      },
    ];

    for (const command of commands) {
      const disposable = await commandRegistry.registerCommand(command);
      disposables.push(disposable);
    }
  }
}
