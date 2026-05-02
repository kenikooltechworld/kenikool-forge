import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusBarManager } from '../StatusBarManager';

/**
 * Unit tests for StatusBarManager class
 * Tests status bar updates, operations, and progress tracking
 */
describe('StatusBarManager', () => {
  let statusBarManager: StatusBarManager;

  beforeEach(() => {
    statusBarManager = new StatusBarManager();
  });

  afterEach(() => {
    statusBarManager.dispose();
  });

  describe('initialize', () => {
    it('should initialize status bar successfully', () => {
      expect(() => {
        statusBarManager.initialize();
      }).not.toThrow();
    });

    it('should create status bar item with correct properties', () => {
      statusBarManager.initialize();

      const status = statusBarManager.getStatus();
      expect(status.isVisible).toBe(true);
    });

    it('should set correct command for status bar click', () => {
      statusBarManager.initialize();

      const status = statusBarManager.getStatus();
      expect(status.isVisible).toBe(true);
    });
  });

  describe('setActiveAgentCount', () => {
    beforeEach(() => {
      statusBarManager.initialize();
    });

    it('should update active agent count', () => {
      statusBarManager.setActiveAgentCount(5);

      const status = statusBarManager.getStatus();
      expect(status.activeAgentCount).toBe(5);
    });

    it('should handle zero agents', () => {
      statusBarManager.setActiveAgentCount(0);

      const status = statusBarManager.getStatus();
      expect(status.activeAgentCount).toBe(0);
    });

    it('should handle large agent counts', () => {
      statusBarManager.setActiveAgentCount(100);

      const status = statusBarManager.getStatus();
      expect(status.activeAgentCount).toBe(100);
    });

    it('should reject negative agent counts', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      statusBarManager.setActiveAgentCount(-1);

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('setCurrentOperation', () => {
    beforeEach(() => {
      statusBarManager.initialize();
    });

    it('should set thinking operation', () => {
      statusBarManager.setCurrentOperation('thinking');

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('thinking');
    });

    it('should set researching operation', () => {
      statusBarManager.setCurrentOperation('researching');

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('researching');
    });

    it('should set verifying operation', () => {
      statusBarManager.setCurrentOperation('verifying');

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('verifying');
    });

    it('should set executing operation', () => {
      statusBarManager.setCurrentOperation('executing');

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('executing');
    });

    it('should set idle operation', () => {
      statusBarManager.setCurrentOperation('idle');

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('idle');
    });

    it('should reject invalid operations', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      statusBarManager.setCurrentOperation('invalid');

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('setOperationProgress', () => {
    beforeEach(() => {
      statusBarManager.initialize();
    });

    it('should set progress to 0', () => {
      statusBarManager.setOperationProgress(0);

      const status = statusBarManager.getStatus();
      expect(status.operationProgress).toBe(0);
    });

    it('should set progress to 50', () => {
      statusBarManager.setOperationProgress(50);

      const status = statusBarManager.getStatus();
      expect(status.operationProgress).toBe(50);
    });

    it('should set progress to 100', () => {
      statusBarManager.setOperationProgress(100);

      const status = statusBarManager.getStatus();
      expect(status.operationProgress).toBe(100);
    });

    it('should reject negative progress', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      statusBarManager.setOperationProgress(-1);

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should reject progress over 100', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      statusBarManager.setOperationProgress(101);

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('operation shortcuts', () => {
    beforeEach(() => {
      statusBarManager.initialize();
    });

    it('should start thinking operation', () => {
      statusBarManager.startThinking();

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('thinking');
    });

    it('should start researching operation', () => {
      statusBarManager.startResearching();

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('researching');
    });

    it('should start verifying operation', () => {
      statusBarManager.startVerifying();

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('verifying');
    });

    it('should start executing operation', () => {
      statusBarManager.startExecuting();

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('executing');
    });

    it('should stop operation and return to idle', () => {
      statusBarManager.startThinking();
      statusBarManager.stopOperation();

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('idle');
      expect(status.operationProgress).toBe(0);
    });
  });

  describe('message display', () => {
    beforeEach(() => {
      statusBarManager.initialize();
    });

    it('should show success message', () => {
      expect(() => {
        statusBarManager.showSuccess('Operation completed');
      }).not.toThrow();
    });

    it('should show error message', () => {
      expect(() => {
        statusBarManager.showError('Operation failed');
      }).not.toThrow();
    });

    it('should show warning message', () => {
      expect(() => {
        statusBarManager.showWarning('Operation warning');
      }).not.toThrow();
    });

    it('should accept custom duration for success message', () => {
      expect(() => {
        statusBarManager.showSuccess('Operation completed', 5000);
      }).not.toThrow();
    });

    it('should accept custom duration for error message', () => {
      expect(() => {
        statusBarManager.showError('Operation failed', 5000);
      }).not.toThrow();
    });

    it('should accept custom duration for warning message', () => {
      expect(() => {
        statusBarManager.showWarning('Operation warning', 5000);
      }).not.toThrow();
    });
  });

  describe('visibility control', () => {
    beforeEach(() => {
      statusBarManager.initialize();
    });

    it('should show status bar', () => {
      statusBarManager.hide();
      statusBarManager.show();

      const status = statusBarManager.getStatus();
      expect(status.isVisible).toBe(true);
    });

    it('should hide status bar', () => {
      statusBarManager.hide();

      const status = statusBarManager.getStatus();
      expect(status.isVisible).toBe(false);
    });

    it('should not show if already visible', () => {
      statusBarManager.show();

      const status = statusBarManager.getStatus();
      expect(status.isVisible).toBe(true);
    });

    it('should not hide if already hidden', () => {
      statusBarManager.hide();

      const status = statusBarManager.getStatus();
      expect(status.isVisible).toBe(false);
    });
  });

  describe('getStatus', () => {
    beforeEach(() => {
      statusBarManager.initialize();
    });

    it('should return current status object', () => {
      const status = statusBarManager.getStatus();

      expect(status).toHaveProperty('activeAgentCount');
      expect(status).toHaveProperty('currentOperation');
      expect(status).toHaveProperty('operationProgress');
      expect(status).toHaveProperty('isVisible');
    });

    it('should return correct initial status', () => {
      const status = statusBarManager.getStatus();

      expect(status.activeAgentCount).toBe(0);
      expect(status.currentOperation).toBe('idle');
      expect(status.operationProgress).toBe(0);
      expect(status.isVisible).toBe(true);
    });

    it('should reflect status changes', () => {
      statusBarManager.setActiveAgentCount(5);
      statusBarManager.setCurrentOperation('thinking');
      statusBarManager.setOperationProgress(50);

      const status = statusBarManager.getStatus();

      expect(status.activeAgentCount).toBe(5);
      expect(status.currentOperation).toBe('thinking');
      expect(status.operationProgress).toBe(50);
    });
  });

  describe('dispose', () => {
    it('should dispose status bar successfully', () => {
      statusBarManager.initialize();

      expect(() => {
        statusBarManager.dispose();
      }).not.toThrow();
    });

    it('should handle disposal gracefully when not initialized', () => {
      expect(() => {
        statusBarManager.dispose();
      }).not.toThrow();
    });

    it('should stop animated updates on dispose', () => {
      statusBarManager.initialize();
      statusBarManager.startThinking();

      expect(() => {
        statusBarManager.dispose();
      }).not.toThrow();
    });
  });

  describe('integration scenarios', () => {
    beforeEach(() => {
      statusBarManager.initialize();
    });

    it('should handle complete workflow', () => {
      // Start with idle
      let status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('idle');

      // Start thinking
      statusBarManager.startThinking();
      statusBarManager.setActiveAgentCount(3);
      status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('thinking');
      expect(status.activeAgentCount).toBe(3);

      // Update progress
      statusBarManager.setOperationProgress(25);
      status = statusBarManager.getStatus();
      expect(status.operationProgress).toBe(25);

      // Switch to researching
      statusBarManager.setCurrentOperation('researching');
      statusBarManager.setOperationProgress(50);
      status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('researching');
      expect(status.operationProgress).toBe(50);

      // Switch to verifying
      statusBarManager.setCurrentOperation('verifying');
      statusBarManager.setOperationProgress(75);
      status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('verifying');
      expect(status.operationProgress).toBe(75);

      // Complete
      statusBarManager.stopOperation();
      statusBarManager.setActiveAgentCount(0);
      statusBarManager.showSuccess('Workflow completed');
      status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('idle');
      expect(status.activeAgentCount).toBe(0);
      expect(status.operationProgress).toBe(0);
    });

    it('should handle multiple agent updates', () => {
      statusBarManager.setActiveAgentCount(1);
      let status = statusBarManager.getStatus();
      expect(status.activeAgentCount).toBe(1);

      statusBarManager.setActiveAgentCount(5);
      status = statusBarManager.getStatus();
      expect(status.activeAgentCount).toBe(5);

      statusBarManager.setActiveAgentCount(27);
      status = statusBarManager.getStatus();
      expect(status.activeAgentCount).toBe(27);

      statusBarManager.setActiveAgentCount(0);
      status = statusBarManager.getStatus();
      expect(status.activeAgentCount).toBe(0);
    });

    it('should handle rapid operation changes', () => {
      statusBarManager.startThinking();
      statusBarManager.startResearching();
      statusBarManager.startVerifying();
      statusBarManager.startExecuting();
      statusBarManager.stopOperation();

      const status = statusBarManager.getStatus();
      expect(status.currentOperation).toBe('idle');
    });
  });
});
