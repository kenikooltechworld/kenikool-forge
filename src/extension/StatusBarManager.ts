import * as vscode from 'vscode';

/**
 * Status bar manager for displaying agent status and operation progress
 * Manages real-time updates of agent activity in the VS Code status bar
 * Implements proper OOP principles with encapsulation and single responsibility
 */
export class StatusBarManager {
  private _statusBarItem: vscode.StatusBarItem | null = null;
  private _activeAgentCount: number = 0;
  private _currentOperation: string = 'idle';
  private _operationProgress: number = 0;
  private _isVisible: boolean = false;
  private _updateInterval: NodeJS.Timeout | null = null;

  /**
   * Initialize the status bar manager
   * Creates and configures the status bar item
   */
  public initialize(): void {
    try {
      // Create status bar item
      this._statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);

      // Set initial properties
      this._statusBarItem.name = 'Kenikool Forge Agent Status';
      this._statusBarItem.tooltip = 'Click to open Agent Monitor';
      this._statusBarItem.command = 'kenikool-forge.openAgentMonitor';

      // Update initial display
      this._updateStatusBar();

      // Show status bar
      this._statusBarItem.show();
      this._isVisible = true;

      console.log('[CHECK] Status bar manager initialized');
    } catch (error) {
      console.error('Failed to initialize status bar manager:', error);
      throw new Error(
        `Status bar initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Update active agent count
   * @param count - The number of active agents
   */
  public setActiveAgentCount(count: number): void {
    if (count < 0) {
      console.warn('Invalid agent count:', count);
      return;
    }

    this._activeAgentCount = count;
    this._updateStatusBar();
  }

  /**
   * Update current operation
   * @param operation - The current operation (thinking/researching/verifying/executing)
   */
  public setCurrentOperation(operation: string): void {
    const validOperations = ['idle', 'thinking', 'researching', 'verifying', 'executing'];

    if (!validOperations.includes(operation)) {
      console.warn('Invalid operation:', operation);
      return;
    }

    this._currentOperation = operation;
    this._updateStatusBar();
  }

  /**
   * Update operation progress
   * @param progress - The progress percentage (0-100)
   */
  public setOperationProgress(progress: number): void {
    if (progress < 0 || progress > 100) {
      console.warn('Invalid progress value:', progress);
      return;
    }

    this._operationProgress = progress;
    this._updateStatusBar();
  }

  /**
   * Start a thinking operation
   * Shows animated thinking indicator
   */
  public startThinking(): void {
    this.setCurrentOperation('thinking');
    this._startAnimatedUpdate();
  }

  /**
   * Start a researching operation
   * Shows animated researching indicator
   */
  public startResearching(): void {
    this.setCurrentOperation('researching');
    this._startAnimatedUpdate();
  }

  /**
   * Start a verifying operation
   * Shows animated verifying indicator
   */
  public startVerifying(): void {
    this.setCurrentOperation('verifying');
    this._startAnimatedUpdate();
  }

  /**
   * Start an executing operation
   * Shows animated executing indicator
   */
  public startExecuting(): void {
    this.setCurrentOperation('executing');
    this._startAnimatedUpdate();
  }

  /**
   * Stop the current operation
   * Returns to idle state
   */
  public stopOperation(): void {
    this._stopAnimatedUpdate();
    this.setCurrentOperation('idle');
    this.setOperationProgress(0);
  }

  /**
   * Show success message in status bar
   * @param message - The success message
   * @param duration - Duration to show the message in milliseconds (default: 3000)
   */
  public showSuccess(message: string, duration: number = 3000): void {
    if (!this._statusBarItem) {
      return;
    }

    const originalText = this._statusBarItem.text;
    this._statusBarItem.text = `$(check) ${message}`;

    setTimeout(() => {
      if (this._statusBarItem) {
        this._statusBarItem.text = originalText;
      }
    }, duration);
  }

  /**
   * Show error message in status bar
   * @param message - The error message
   * @param duration - Duration to show the message in milliseconds (default: 5000)
   */
  public showError(message: string, duration: number = 5000): void {
    if (!this._statusBarItem) {
      return;
    }

    const originalText = this._statusBarItem.text;
    this._statusBarItem.text = `$(error) ${message}`;

    setTimeout(() => {
      if (this._statusBarItem) {
        this._statusBarItem.text = originalText;
      }
    }, duration);
  }

  /**
   * Show warning message in status bar
   * @param message - The warning message
   * @param duration - Duration to show the message in milliseconds (default: 4000)
   */
  public showWarning(message: string, duration: number = 4000): void {
    if (!this._statusBarItem) {
      return;
    }

    const originalText = this._statusBarItem.text;
    this._statusBarItem.text = `$(warning) ${message}`;

    setTimeout(() => {
      if (this._statusBarItem) {
        this._statusBarItem.text = originalText;
      }
    }, duration);
  }

  /**
   * Get current status
   * @returns Object containing current status information
   */
  public getStatus(): {
    activeAgentCount: number;
    currentOperation: string;
    operationProgress: number;
    isVisible: boolean;
  } {
    return {
      activeAgentCount: this._activeAgentCount,
      currentOperation: this._currentOperation,
      operationProgress: this._operationProgress,
      isVisible: this._isVisible,
    };
  }

  /**
   * Show the status bar
   */
  public show(): void {
    if (this._statusBarItem && !this._isVisible) {
      this._statusBarItem.show();
      this._isVisible = true;
      console.log('[CHECK] Status bar shown');
    }
  }

  /**
   * Hide the status bar
   */
  public hide(): void {
    if (this._statusBarItem && this._isVisible) {
      this._statusBarItem.hide();
      this._isVisible = false;
      console.log('[CHECK] Status bar hidden');
    }
  }

  /**
   * Dispose the status bar manager
   */
  public dispose(): void {
    try {
      this._stopAnimatedUpdate();

      if (this._statusBarItem) {
        this._statusBarItem.dispose();
        this._statusBarItem = null;
      }

      this._isVisible = false;
      console.log('[CHECK] Status bar manager disposed');
    } catch (error) {
      console.error('Error during status bar manager disposal:', error);
    }
  }

  /**
   * Update the status bar display
   * Formats and displays the current status
   */
  private _updateStatusBar(): void {
    if (!this._statusBarItem) {
      return;
    }

    try {
      let text = '$(robot) Kenikool Forge';

      // Add agent count if agents are active
      if (this._activeAgentCount > 0) {
        text += ` | ${this._activeAgentCount} agent${this._activeAgentCount !== 1 ? 's' : ''}`;
      }

      // Add operation status
      if (this._currentOperation !== 'idle') {
        const operationIcon = this._getOperationIcon(this._currentOperation);
        text += ` | ${operationIcon} ${this._currentOperation}`;

        // Add progress if available
        if (this._operationProgress > 0 && this._operationProgress < 100) {
          text += ` (${this._operationProgress}%)`;
        }
      }

      this._statusBarItem.text = text;
      this._statusBarItem.tooltip = this._buildTooltip();
    } catch (error) {
      console.error('Error updating status bar:', error);
    }
  }

  /**
   * Get icon for operation type
   * @param operation - The operation type
   * @returns The icon string
   */
  private _getOperationIcon(operation: string): string {
    switch (operation) {
      case 'thinking':
        return '$(lightbulb)';
      case 'researching':
        return '$(search)';
      case 'verifying':
        return '$(check-all)';
      case 'executing':
        return '$(play)';
      default:
        return '$(circle-outline)';
    }
  }

  /**
   * Build tooltip text
   * @returns The tooltip text
   */
  private _buildTooltip(): string {
    let tooltip = 'Kenikool Forge - Intelligent Spec System\n\n';

    tooltip += `Status: ${this._currentOperation === 'idle' ? 'Idle' : this._currentOperation.charAt(0).toUpperCase() + this._currentOperation.slice(1)}\n`;

    if (this._activeAgentCount > 0) {
      tooltip += `Active Agents: ${this._activeAgentCount}\n`;
    }

    if (this._operationProgress > 0) {
      tooltip += `Progress: ${this._operationProgress}%\n`;
    }

    tooltip += '\nClick to open Agent Monitor';

    return tooltip;
  }

  /**
   * Start animated update for operations
   * Updates the display with animation frames
   */
  private _startAnimatedUpdate(): void {
    // Stop any existing animation
    this._stopAnimatedUpdate();

    // Create animation frames
    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let frameIndex = 0;

    this._updateInterval = setInterval(() => {
      if (!this._statusBarItem) {
        this._stopAnimatedUpdate();
        return;
      }

      frameIndex = (frameIndex + 1) % frames.length;
      this._updateStatusBar();
    }, 100);
  }

  /**
   * Stop animated update
   */
  private _stopAnimatedUpdate(): void {
    if (this._updateInterval) {
      clearInterval(this._updateInterval);
      this._updateInterval = null;
    }
  }
}
