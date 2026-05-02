/**
 * Permission System
 * Ensures AI never acts without explicit user permission
 */

import {
  ActionSuggestion,
  PermissionRequest,
  PermissionResponse,
  PromptAnalysis,
} from '../shared/types';

export class PermissionSystem {
  private pendingRequests: Map<string, PermissionRequest> = new Map();

  /**
   * Request permission for an action
   */
  public async requestPermission(
    action: ActionSuggestion,
    context: string,
    reasoning: string,
    alternatives: string[] = []
  ): Promise<PermissionRequest> {
    const request: PermissionRequest = {
      id: `perm-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      action,
      context,
      reasoning,
      alternatives,
      recommendation: this.generateRecommendation(action),
      timestamp: new Date(),
    };

    this.pendingRequests.set(request.id, request);
    return request;
  }

  /**
   * Process permission response from user
   */
  public processPermissionResponse(
    requestId: string,
    approved: boolean,
    selectedAlternative?: string,
    userFeedback?: string
  ): PermissionResponse {
    const request = this.pendingRequests.get(requestId);
    if (!request) {
      throw new Error(`Permission request ${requestId} not found`);
    }

    const response: PermissionResponse = {
      requestId,
      approved,
      selectedAlternative,
      userFeedback,
      timestamp: new Date(),
    };

    // Clean up processed request
    this.pendingRequests.delete(requestId);

    return response;
  }

  /**
   * Generate permission message for the AI
   */
  public generatePermissionMessage(
    analysis: PromptAnalysis,
    suggestedActions: ActionSuggestion[]
  ): string {
    if (suggestedActions.length === 0) {
      return "I've analyzed your request. What would you like me to do next?";
    }

    const highPriorityActions = suggestedActions.filter(a => a.priority === 'immediate');
    const followUpActions = suggestedActions.filter(a => a.priority === 'follow-up');

    let message = "I understand your request. Here's what I can help you with:\n\n";

    if (highPriorityActions.length > 0) {
      message += '**Immediate actions I can take:**\n';
      highPriorityActions.forEach((action, index) => {
        message += `${index + 1}. **${action.title}**: ${action.description}`;
        if (action.requiresPermission) {
          message += ' *(requires your permission)*';
        }
        message += '\n';
      });
      message += '\n';
    }

    if (followUpActions.length > 0) {
      message += '**Follow-up options:**\n';
      followUpActions.forEach((action, index) => {
        message += `${index + 1}. **${action.title}**: ${action.description}`;
        if (action.requiresPermission) {
          message += ' *(requires your permission)*';
        }
        message += '\n';
      });
      message += '\n';
    }

    message +=
      "Please let me know which action you'd like me to take, or if you have a different preference.";

    return message;
  }

  /**
   * Check if action requires permission
   */
  public requiresPermission(action: ActionSuggestion): boolean {
    // High-impact actions always require permission
    if (action.estimatedImpact === 'high') {
      return true;
    }

    // Specific action types that require permission
    const permissionRequiredTypes = [
      'code-generation',
      'file-modification',
      'spec-creation',
      'command-execution',
      'deployment',
      'configuration-change',
    ];

    return permissionRequiredTypes.includes(action.type) || action.requiresPermission;
  }

  /**
   * Generate safety warnings for actions
   */
  public generateSafetyWarning(action: ActionSuggestion): string | null {
    const warnings: Record<string, string> = {
      'file-modification': 'This will modify existing files. Make sure you have backups.',
      'command-execution':
        'This will execute commands on your system. Review the commands carefully.',
      deployment: 'This will deploy changes to a live environment. Ensure you want to proceed.',
      'configuration-change':
        'This will modify system configuration. This may affect other parts of your project.',
    };

    return warnings[action.type] || null;
  }

  /**
   * Validate permission request
   */
  public validatePermissionRequest(request: PermissionRequest): {
    isValid: boolean;
    issues: string[];
  } {
    const issues: string[] = [];

    // Check if action is clearly defined
    if (!request.action.title || !request.action.description) {
      issues.push('Action must have a clear title and description');
    }

    // Check if reasoning is provided
    if (!request.reasoning || request.reasoning.length < 10) {
      issues.push('Reasoning must be provided and be sufficiently detailed');
    }

    // Check if high-impact actions have alternatives
    if (request.action.estimatedImpact === 'high' && request.alternatives.length === 0) {
      issues.push('High-impact actions should provide alternatives');
    }

    return {
      isValid: issues.length === 0,
      issues,
    };
  }

  /**
   * Generate recommendation for action
   */
  private generateRecommendation(action: ActionSuggestion): string {
    const recommendations: Record<string, string> = {
      'code-generation': 'Recommended: Review the generated code before using it in production.',
      'file-modification': 'Recommended: Create a backup before modifying files.',
      'spec-creation': 'Recommended: This will help organize your development process.',
      diagnostics: 'Recommended: This is a safe operation that will help identify issues.',
      'file-analysis': 'Recommended: This will provide insights without making changes.',
    };

    return (
      recommendations[action.type] ||
      'Please review the action details carefully before proceeding.'
    );
  }

  /**
   * Get pending requests (for UI display)
   */
  public getPendingRequests(): PermissionRequest[] {
    return Array.from(this.pendingRequests.values());
  }

  /**
   * Clear expired requests
   */
  public clearExpiredRequests(maxAgeMinutes: number = 30): void {
    const cutoffTime = new Date(Date.now() - maxAgeMinutes * 60 * 1000);

    for (const [id, request] of this.pendingRequests.entries()) {
      if (request.timestamp < cutoffTime) {
        this.pendingRequests.delete(id);
      }
    }
  }

  /**
   * Generate permission dialog content
   */
  public generatePermissionDialog(request: PermissionRequest): {
    title: string;
    message: string;
    options: Array<{ label: string; value: string; isDefault?: boolean }>;
    warning?: string;
  } {
    const warning = this.generateSafetyWarning(request.action);

    const options = [
      { label: 'Proceed', value: 'approve', isDefault: true },
      { label: 'Cancel', value: 'deny' },
    ];

    // Add alternative options
    request.alternatives.forEach((alt, index) => {
      options.splice(-1, 0, {
        label: alt,
        value: `alternative-${index}`,
      });
    });

    return {
      title: `Permission Required: ${request.action.title}`,
      message: `${request.action.description}\n\n**Reasoning:** ${request.reasoning}\n\n**Recommendation:** ${request.recommendation}`,
      options,
      warning,
    };
  }
}
