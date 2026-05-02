/**
 * Undo/Redo Manager - Manages undo and redo operations
 * Implements NFR3 AC4: Support undo/redo operations
 */

import { EventEmitter } from 'events';

/**
 * Action for undo/redo
 */
export interface Action {
  id: string;
  name: string;
  timestamp: Date;
  execute: () => void | Promise<void>;
  undo: () => void | Promise<void>;
  redo?: () => void | Promise<void>;
  metadata?: Record<string, unknown>;
}

/**
 * Undo/Redo Manager
 */
export class UndoRedoManager extends EventEmitter {
  private _undoStack: Action[] = [];
  private _redoStack: Action[] = [];
  private _maxStackSize: number = 100;
  private _isExecuting: boolean = false;

  constructor(maxStackSize: number = 100) {
    super();
    this._maxStackSize = maxStackSize;
  }

  /**
   * Execute action
   */
  public async executeAction(action: Action): Promise<void> {
    if (this._isExecuting) {
      throw new Error('Another action is currently executing');
    }

    this._isExecuting = true;

    try {
      // Execute the action
      await action.execute();

      // Add to undo stack
      this._undoStack.push(action);

      // Enforce max stack size
      if (this._undoStack.length > this._maxStackSize) {
        this._undoStack.shift();
      }

      // Clear redo stack when new action is executed
      this._redoStack = [];

      this.emit('action-executed', {
        actionId: action.id,
        actionName: action.name,
        undoStackSize: this._undoStack.length,
        redoStackSize: this._redoStack.length,
        timestamp: new Date(),
      });
    } finally {
      this._isExecuting = false;
    }
  }

  /**
   * Undo last action
   */
  public async undo(): Promise<void> {
    if (this._isExecuting) {
      throw new Error('Another action is currently executing');
    }

    if (this._undoStack.length === 0) {
      throw new Error('Nothing to undo');
    }

    this._isExecuting = true;

    try {
      const action = this._undoStack.pop()!;

      // Undo the action
      await action.undo();

      // Add to redo stack
      this._redoStack.push(action);

      this.emit('action-undone', {
        actionId: action.id,
        actionName: action.name,
        undoStackSize: this._undoStack.length,
        redoStackSize: this._redoStack.length,
        timestamp: new Date(),
      });
    } finally {
      this._isExecuting = false;
    }
  }

  /**
   * Redo last undone action
   */
  public async redo(): Promise<void> {
    if (this._isExecuting) {
      throw new Error('Another action is currently executing');
    }

    if (this._redoStack.length === 0) {
      throw new Error('Nothing to redo');
    }

    this._isExecuting = true;

    try {
      const action = this._redoStack.pop()!;

      // Redo the action
      if (action.redo) {
        await action.redo();
      } else {
        await action.execute();
      }

      // Add back to undo stack
      this._undoStack.push(action);

      this.emit('action-redone', {
        actionId: action.id,
        actionName: action.name,
        undoStackSize: this._undoStack.length,
        redoStackSize: this._redoStack.length,
        timestamp: new Date(),
      });
    } finally {
      this._isExecuting = false;
    }
  }

  /**
   * Check if can undo
   */
  public canUndo(): boolean {
    return this._undoStack.length > 0 && !this._isExecuting;
  }

  /**
   * Check if can redo
   */
  public canRedo(): boolean {
    return this._redoStack.length > 0 && !this._isExecuting;
  }

  /**
   * Get undo stack size
   */
  public getUndoStackSize(): number {
    return this._undoStack.length;
  }

  /**
   * Get redo stack size
   */
  public getRedoStackSize(): number {
    return this._redoStack.length;
  }

  /**
   * Get last undoable action
   */
  public getLastUndoableAction(): Action | null {
    return this._undoStack.length > 0 ? this._undoStack[this._undoStack.length - 1] : null;
  }

  /**
   * Get last redoable action
   */
  public getLastRedoableAction(): Action | null {
    return this._redoStack.length > 0 ? this._redoStack[this._redoStack.length - 1] : null;
  }

  /**
   * Get undo history
   */
  public getUndoHistory(): Action[] {
    return [...this._undoStack];
  }

  /**
   * Get redo history
   */
  public getRedoHistory(): Action[] {
    return [...this._redoStack];
  }

  /**
   * Clear undo stack
   */
  public clearUndoStack(): void {
    this._undoStack = [];

    this.emit('undo-stack-cleared', {
      timestamp: new Date(),
    });
  }

  /**
   * Clear redo stack
   */
  public clearRedoStack(): void {
    this._redoStack = [];

    this.emit('redo-stack-cleared', {
      timestamp: new Date(),
    });
  }

  /**
   * Clear all stacks
   */
  public clearAll(): void {
    this._undoStack = [];
    this._redoStack = [];

    this.emit('all-stacks-cleared', {
      timestamp: new Date(),
    });
  }

  /**
   * Get manager state
   */
  public getState() {
    return {
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      undoStackSize: this._undoStack.length,
      redoStackSize: this._redoStack.length,
      isExecuting: this._isExecuting,
      lastUndoableAction: this.getLastUndoableAction(),
      lastRedoableAction: this.getLastRedoableAction(),
    };
  }

  /**
   * Batch multiple actions
   */
  public async executeBatchActions(actions: Action[]): Promise<void> {
    if (this._isExecuting) {
      throw new Error('Another action is currently executing');
    }

    this._isExecuting = true;

    try {
      // Create a batch action
      const batchAction: Action = {
        id: `batch-${Date.now()}`,
        name: `Batch: ${actions.map(a => a.name).join(', ')}`,
        timestamp: new Date(),
        execute: async () => {
          for (const action of actions) {
            await action.execute();
          }
        },
        undo: async () => {
          // Undo in reverse order
          for (let i = actions.length - 1; i >= 0; i--) {
            await actions[i].undo();
          }
        },
        redo: async () => {
          for (const action of actions) {
            if (action.redo) {
              await action.redo();
            } else {
              await action.execute();
            }
          }
        },
      };

      // Execute batch action
      await batchAction.execute();

      // Add to undo stack
      this._undoStack.push(batchAction);

      // Enforce max stack size
      if (this._undoStack.length > this._maxStackSize) {
        this._undoStack.shift();
      }

      // Clear redo stack
      this._redoStack = [];

      this.emit('batch-action-executed', {
        actionCount: actions.length,
        undoStackSize: this._undoStack.length,
        timestamp: new Date(),
      });
    } finally {
      this._isExecuting = false;
    }
  }

  /**
   * Check if currently executing
   */
  public isExecuting(): boolean {
    return this._isExecuting;
  }
}
