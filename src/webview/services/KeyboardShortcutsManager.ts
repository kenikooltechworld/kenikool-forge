/**
 * Keyboard Shortcuts Manager - Manages keyboard shortcuts for common actions
 * Implements NFR3 AC3: Provide keyboard shortcuts for common actions
 */

import { EventEmitter } from 'events';

/**
 * Keyboard shortcut
 */
export interface KeyboardShortcut {
  id: string;
  name: string;
  description: string;
  keys: string[];
  category: string;
  action: () => void | Promise<void>;
  enabled: boolean;
  platform?: 'mac' | 'windows' | 'linux' | 'all';
}

/**
 * Keyboard Shortcuts Manager
 */
export class KeyboardShortcutsManager extends EventEmitter {
  private _shortcuts: Map<string, KeyboardShortcut> = new Map();
  private _enabled: boolean = true;
  private _platform: 'mac' | 'windows' | 'linux' = this._detectPlatform();

  constructor() {
    super();
    this._setupDefaultShortcuts();
    this._setupKeyboardListener();
  }

  /**
   * Detect platform
   */
  private _detectPlatform(): 'mac' | 'windows' | 'linux' {
    if (typeof navigator === 'undefined') {
      return 'windows';
    }

    const userAgent = navigator.userAgent.toLowerCase();
    if (userAgent.includes('mac')) return 'mac';
    if (userAgent.includes('win')) return 'windows';
    if (userAgent.includes('linux')) return 'linux';
    return 'windows';
  }

  /**
   * Setup default shortcuts
   */
  private _setupDefaultShortcuts(): void {
    // Spec creation
    this.registerShortcut({
      id: 'create-spec',
      name: 'Create New Spec',
      description: 'Create a new spec',
      keys: this._platform === 'mac' ? ['Cmd', 'Shift', 'N'] : ['Ctrl', 'Shift', 'N'],
      category: 'Spec Management',
      action: () => this.emit('shortcut-triggered', { id: 'create-spec' }),
      enabled: true,
    });

    // Open spec
    this.registerShortcut({
      id: 'open-spec',
      name: 'Open Spec',
      description: 'Open an existing spec',
      keys: this._platform === 'mac' ? ['Cmd', 'O'] : ['Ctrl', 'O'],
      category: 'Spec Management',
      action: () => this.emit('shortcut-triggered', { id: 'open-spec' }),
      enabled: true,
    });

    // Execute spec
    this.registerShortcut({
      id: 'execute-spec',
      name: 'Execute Spec',
      description: 'Execute the current spec',
      keys: this._platform === 'mac' ? ['Cmd', 'Enter'] : ['Ctrl', 'Enter'],
      category: 'Execution',
      action: () => this.emit('shortcut-triggered', { id: 'execute-spec' }),
      enabled: true,
    });

    // Pause execution
    this.registerShortcut({
      id: 'pause-execution',
      name: 'Pause Execution',
      description: 'Pause the current execution',
      keys: this._platform === 'mac' ? ['Cmd', 'P'] : ['Ctrl', 'P'],
      category: 'Execution',
      action: () => this.emit('shortcut-triggered', { id: 'pause-execution' }),
      enabled: true,
    });

    // Stop execution
    this.registerShortcut({
      id: 'stop-execution',
      name: 'Stop Execution',
      description: 'Stop the current execution',
      keys: this._platform === 'mac' ? ['Cmd', 'Shift', 'X'] : ['Ctrl', 'Shift', 'X'],
      category: 'Execution',
      action: () => this.emit('shortcut-triggered', { id: 'stop-execution' }),
      enabled: true,
    });

    // Save spec
    this.registerShortcut({
      id: 'save-spec',
      name: 'Save Spec',
      description: 'Save the current spec',
      keys: this._platform === 'mac' ? ['Cmd', 'S'] : ['Ctrl', 'S'],
      category: 'Spec Management',
      action: () => this.emit('shortcut-triggered', { id: 'save-spec' }),
      enabled: true,
    });

    // Undo
    this.registerShortcut({
      id: 'undo',
      name: 'Undo',
      description: 'Undo the last action',
      keys: this._platform === 'mac' ? ['Cmd', 'Z'] : ['Ctrl', 'Z'],
      category: 'Editing',
      action: () => this.emit('shortcut-triggered', { id: 'undo' }),
      enabled: true,
    });

    // Redo
    this.registerShortcut({
      id: 'redo',
      name: 'Redo',
      description: 'Redo the last undone action',
      keys: this._platform === 'mac' ? ['Cmd', 'Shift', 'Z'] : ['Ctrl', 'Shift', 'Z'],
      category: 'Editing',
      action: () => this.emit('shortcut-triggered', { id: 'redo' }),
      enabled: true,
    });

    // Find
    this.registerShortcut({
      id: 'find',
      name: 'Find',
      description: 'Find text in the current spec',
      keys: this._platform === 'mac' ? ['Cmd', 'F'] : ['Ctrl', 'F'],
      category: 'Navigation',
      action: () => this.emit('shortcut-triggered', { id: 'find' }),
      enabled: true,
    });

    // Replace
    this.registerShortcut({
      id: 'replace',
      name: 'Replace',
      description: 'Find and replace text',
      keys: this._platform === 'mac' ? ['Cmd', 'H'] : ['Ctrl', 'H'],
      category: 'Navigation',
      action: () => this.emit('shortcut-triggered', { id: 'replace' }),
      enabled: true,
    });

    // Show help
    this.registerShortcut({
      id: 'show-help',
      name: 'Show Help',
      description: 'Show keyboard shortcuts and help',
      keys: ['F1'],
      category: 'Help',
      action: () => this.emit('shortcut-triggered', { id: 'show-help' }),
      enabled: true,
    });

    // Show keyboard shortcuts
    this.registerShortcut({
      id: 'show-shortcuts',
      name: 'Show Keyboard Shortcuts',
      description: 'Show all available keyboard shortcuts',
      keys: this._platform === 'mac' ? ['Cmd', 'K', 'Cmd', 'S'] : ['Ctrl', 'K', 'Ctrl', 'S'],
      category: 'Help',
      action: () => this.emit('shortcut-triggered', { id: 'show-shortcuts' }),
      enabled: true,
    });
  }

  /**
   * Setup keyboard listener
   */
  private _setupKeyboardListener(): void {
    if (typeof window === 'undefined') {
      return;
    }

    window.addEventListener('keydown', (event: KeyboardEvent) => {
      this._handleKeyDown(event);
    });
  }

  /**
   * Handle key down event
   */
  private _handleKeyDown(event: KeyboardEvent): void {
    if (!this._enabled) {
      return;
    }

    // Check if event target is an input field
    const target = event.target as HTMLElement;
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.contentEditable === 'true'
    ) {
      // Allow some shortcuts in input fields
      const allowedInInput = ['undo', 'redo', 'find', 'replace', 'save-spec'];
      const matchedShortcut = this._findMatchingShortcut(event);
      if (!matchedShortcut || !allowedInInput.includes(matchedShortcut.id)) {
        return;
      }
    }

    const shortcut = this._findMatchingShortcut(event);
    if (shortcut && shortcut.enabled) {
      event.preventDefault();
      shortcut.action();

      this.emit('shortcut-executed', {
        id: shortcut.id,
        name: shortcut.name,
        timestamp: new Date(),
      });
    }
  }

  /**
   * Find matching shortcut for key event
   */
  private _findMatchingShortcut(event: KeyboardEvent): KeyboardShortcut | null {
    const pressedKeys = this._getKeysFromEvent(event);

    for (const shortcut of this._shortcuts.values()) {
      if (this._keysMatch(pressedKeys, shortcut.keys)) {
        if (shortcut.platform === 'all' || shortcut.platform === this._platform) {
          return shortcut;
        }
      }
    }

    return null;
  }

  /**
   * Get keys from keyboard event
   */
  private _getKeysFromEvent(event: KeyboardEvent): string[] {
    const keys: string[] = [];

    if (event.ctrlKey) keys.push('Ctrl');
    if (event.shiftKey) keys.push('Shift');
    if (event.altKey) keys.push('Alt');
    if (event.metaKey) keys.push('Cmd');

    // Add the actual key
    const key = this._normalizeKey(event.key);
    if (key && !['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) {
      keys.push(key);
    }

    return keys;
  }

  /**
   * Normalize key name
   */
  private _normalizeKey(key: string): string {
    const keyMap: Record<string, string> = {
      Enter: 'Enter',
      ' ': 'Space',
      Escape: 'Esc',
      ArrowUp: 'Up',
      ArrowDown: 'Down',
      ArrowLeft: 'Left',
      ArrowRight: 'Right',
    };

    return keyMap[key] || key.toUpperCase();
  }

  /**
   * Check if keys match
   */
  private _keysMatch(pressedKeys: string[], shortcutKeys: string[]): boolean {
    if (pressedKeys.length !== shortcutKeys.length) {
      return false;
    }

    const sortedPressed = [...pressedKeys].sort();
    const sortedShortcut = [...shortcutKeys].sort();

    return sortedPressed.every((key, index) => key === sortedShortcut[index]);
  }

  /**
   * Register shortcut
   */
  public registerShortcut(shortcut: KeyboardShortcut): void {
    this._shortcuts.set(shortcut.id, shortcut);

    this.emit('shortcut-registered', {
      id: shortcut.id,
      name: shortcut.name,
      timestamp: new Date(),
    });
  }

  /**
   * Unregister shortcut
   */
  public unregisterShortcut(id: string): void {
    this._shortcuts.delete(id);

    this.emit('shortcut-unregistered', {
      id,
      timestamp: new Date(),
    });
  }

  /**
   * Get shortcut
   */
  public getShortcut(id: string): KeyboardShortcut | undefined {
    return this._shortcuts.get(id);
  }

  /**
   * Get all shortcuts
   */
  public getAllShortcuts(): KeyboardShortcut[] {
    return Array.from(this._shortcuts.values());
  }

  /**
   * Get shortcuts by category
   */
  public getShortcutsByCategory(category: string): KeyboardShortcut[] {
    return Array.from(this._shortcuts.values()).filter(s => s.category === category);
  }

  /**
   * Get all categories
   */
  public getCategories(): string[] {
    const categories = new Set<string>();
    this._shortcuts.forEach(shortcut => {
      categories.add(shortcut.category);
    });
    return Array.from(categories).sort();
  }

  /**
   * Enable shortcuts
   */
  public enable(): void {
    this._enabled = true;

    this.emit('shortcuts-enabled', {
      timestamp: new Date(),
    });
  }

  /**
   * Disable shortcuts
   */
  public disable(): void {
    this._enabled = false;

    this.emit('shortcuts-disabled', {
      timestamp: new Date(),
    });
  }

  /**
   * Check if shortcuts are enabled
   */
  public isEnabled(): boolean {
    return this._enabled;
  }

  /**
   * Format shortcut for display
   */
  public formatShortcutForDisplay(shortcut: KeyboardShortcut): string {
    return shortcut.keys.join(' + ');
  }

  /**
   * Get platform
   */
  public getPlatform(): string {
    return this._platform;
  }
}
