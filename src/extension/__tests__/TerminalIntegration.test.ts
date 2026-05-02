import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TerminalIntegration } from '../TerminalIntegration';

/**
 * Unit tests for TerminalIntegration class
 * Tests terminal creation, command execution, and output handling
 */
describe('TerminalIntegration', () => {
  let terminalIntegration: TerminalIntegration;

  beforeEach(() => {
    terminalIntegration = new TerminalIntegration();
  });

  afterEach(() => {
    terminalIntegration.dispose();
  });

  describe('getOrCreateTerminal', () => {
    it('should create a new terminal', () => {
      const terminal = terminalIntegration.getOrCreateTerminal('session1', 'Test Terminal');
      expect(terminal).toBeDefined();
      expect(terminalIntegration.isSessionActive('session1')).toBe(true);
    });

    it('should return existing terminal for same session ID', () => {
      const terminal1 = terminalIntegration.getOrCreateTerminal('session1', 'Test Terminal');
      const terminal2 = terminalIntegration.getOrCreateTerminal('session1', 'Test Terminal');
      expect(terminal1).toBe(terminal2);
    });

    it('should create multiple terminals with different session IDs', () => {
      const terminal1 = terminalIntegration.getOrCreateTerminal('session1', 'Terminal 1');
      const terminal2 = terminalIntegration.getOrCreateTerminal('session2', 'Terminal 2');
      expect(terminal1).not.toBe(terminal2);
      expect(terminalIntegration.isSessionActive('session1')).toBe(true);
      expect(terminalIntegration.isSessionActive('session2')).toBe(true);
    });
  });

  describe('executeCommand', () => {
    it('should execute a command successfully', async () => {
      await expect(
        terminalIntegration.executeCommand('session1', 'echo "test"')
      ).resolves.not.toThrow();
    });

    it('should validate command for safety', async () => {
      await expect(terminalIntegration.executeCommand('session1', 'rm -rf /')).rejects.toThrow(
        'Dangerous command detected'
      );
    });

    it('should block mkfs command', async () => {
      await expect(terminalIntegration.executeCommand('session1', 'mkfs /dev/sda')).rejects.toThrow(
        'Dangerous command detected'
      );
    });

    it('should accept execution options', async () => {
      await expect(
        terminalIntegration.executeCommand('session1', 'npm install', {
          cwd: '/tmp',
          name: 'NPM Terminal',
          timeout: 30000,
        })
      ).resolves.not.toThrow();
    });
  });

  describe('executeCommandSequence', () => {
    it('should execute multiple commands in sequence', async () => {
      const commands = ['echo "test1"', 'echo "test2"', 'echo "test3"'];
      await expect(
        terminalIntegration.executeCommandSequence('session1', commands)
      ).resolves.not.toThrow();
    });

    it('should stop on error if stopOnError is true', async () => {
      const commands = ['echo "test1"', 'rm -rf /', 'echo "test3"'];
      await expect(
        terminalIntegration.executeCommandSequence('session1', commands, {
          stopOnError: true,
        })
      ).rejects.toThrow();
    });

    it('should continue on error if stopOnError is false', async () => {
      const commands = ['echo "test1"', 'echo "test2"', 'echo "test3"'];
      await expect(
        terminalIntegration.executeCommandSequence('session1', commands, {
          stopOnError: false,
        })
      ).resolves.not.toThrow();
    });
  });

  describe('executeCommandWithCapture', () => {
    it('should execute command and capture output', async () => {
      const output = await terminalIntegration.executeCommandWithCapture('session1', 'echo "test"');
      expect(output).toBeDefined();
      expect(typeof output).toBe('string');
    });

    it('should validate command before execution', async () => {
      await expect(
        terminalIntegration.executeCommandWithCapture('session1', 'rm -rf /')
      ).rejects.toThrow('Dangerous command detected');
    });

    it('should handle timeout', async () => {
      await expect(
        terminalIntegration.executeCommandWithCapture('session1', 'sleep 100', {
          timeout: 100,
        })
      ).rejects.toThrow('timeout');
    });
  });

  describe('closeTerminal', () => {
    it('should close a terminal session', () => {
      terminalIntegration.getOrCreateTerminal('session1', 'Test Terminal');
      terminalIntegration.closeTerminal('session1');
      expect(terminalIntegration.isSessionActive('session1')).toBe(false);
    });

    it('should handle closing non-existent terminal gracefully', () => {
      expect(() => {
        terminalIntegration.closeTerminal('non-existent');
      }).not.toThrow();
    });
  });

  describe('closeAllTerminals', () => {
    it('should close all terminal sessions', () => {
      terminalIntegration.getOrCreateTerminal('session1', 'Terminal 1');
      terminalIntegration.getOrCreateTerminal('session2', 'Terminal 2');
      terminalIntegration.getOrCreateTerminal('session3', 'Terminal 3');
      terminalIntegration.closeAllTerminals();
      expect(terminalIntegration.getActiveSessions()).toHaveLength(0);
    });

    it('should handle closing when no terminals exist', () => {
      expect(() => {
        terminalIntegration.closeAllTerminals();
      }).not.toThrow();
    });
  });

  describe('getTerminal', () => {
    it('should return terminal for active session', () => {
      const created = terminalIntegration.getOrCreateTerminal('session1', 'Test Terminal');
      const retrieved = terminalIntegration.getTerminal('session1');
      expect(retrieved).toBe(created);
    });

    it('should return undefined for inactive session', () => {
      const retrieved = terminalIntegration.getTerminal('non-existent');
      expect(retrieved).toBeUndefined();
    });
  });

  describe('getActiveSessions', () => {
    it('should return empty array when no terminals exist', () => {
      const sessions = terminalIntegration.getActiveSessions();
      expect(sessions).toEqual([]);
    });

    it('should return all active session IDs', () => {
      terminalIntegration.getOrCreateTerminal('session1', 'Terminal 1');
      terminalIntegration.getOrCreateTerminal('session2', 'Terminal 2');
      terminalIntegration.getOrCreateTerminal('session3', 'Terminal 3');
      const sessions = terminalIntegration.getActiveSessions();
      expect(sessions).toContain('session1');
      expect(sessions).toContain('session2');
      expect(sessions).toContain('session3');
      expect(sessions).toHaveLength(3);
    });
  });

  describe('isSessionActive', () => {
    it('should return true for active session', () => {
      terminalIntegration.getOrCreateTerminal('session1', 'Test Terminal');
      expect(terminalIntegration.isSessionActive('session1')).toBe(true);
    });

    it('should return false for inactive session', () => {
      expect(terminalIntegration.isSessionActive('non-existent')).toBe(false);
    });
  });

  describe('dispose', () => {
    it('should dispose terminal integration successfully', () => {
      terminalIntegration.getOrCreateTerminal('session1', 'Terminal 1');
      terminalIntegration.getOrCreateTerminal('session2', 'Terminal 2');
      expect(() => {
        terminalIntegration.dispose();
      }).not.toThrow();
      expect(terminalIntegration.getActiveSessions()).toHaveLength(0);
    });

    it('should handle disposal when no terminals exist', () => {
      expect(() => {
        terminalIntegration.dispose();
      }).not.toThrow();
    });
  });

  describe('command validation', () => {
    it('should allow safe npm commands', async () => {
      await expect(
        terminalIntegration.executeCommand('session1', 'npm install')
      ).resolves.not.toThrow();
    });

    it('should allow safe git commands', async () => {
      await expect(
        terminalIntegration.executeCommand('session1', 'git status')
      ).resolves.not.toThrow();
    });

    it('should block rm -rf / pattern', async () => {
      await expect(terminalIntegration.executeCommand('session1', 'rm -rf /')).rejects.toThrow();
    });

    it('should block rm -rf * pattern', async () => {
      await expect(terminalIntegration.executeCommand('session1', 'rm -rf *')).rejects.toThrow();
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete terminal workflow', async () => {
      const terminal = terminalIntegration.getOrCreateTerminal(
        'build-session',
        'Build Terminal',
        '/tmp'
      );
      expect(terminal).toBeDefined();
      await terminalIntegration.executeCommand('build-session', 'npm install');
      expect(terminalIntegration.isSessionActive('build-session')).toBe(true);
      terminalIntegration.closeTerminal('build-session');
      expect(terminalIntegration.isSessionActive('build-session')).toBe(false);
    });

    it('should handle multiple concurrent terminals', async () => {
      const terminal1 = terminalIntegration.getOrCreateTerminal('session1', 'Terminal 1');
      const terminal2 = terminalIntegration.getOrCreateTerminal('session2', 'Terminal 2');
      const terminal3 = terminalIntegration.getOrCreateTerminal('session3', 'Terminal 3');
      expect(terminal1).toBeDefined();
      expect(terminal2).toBeDefined();
      expect(terminal3).toBeDefined();
      expect(terminalIntegration.getActiveSessions()).toHaveLength(3);
      terminalIntegration.closeAllTerminals();
      expect(terminalIntegration.getActiveSessions()).toHaveLength(0);
    });
  });
});
