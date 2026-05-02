import { afterEach, vi } from 'vitest';

// Mock VS Code API
vi.mock(
  'vscode',
  () => ({
    window: {
      createStatusBarItem: vi.fn(() => ({
        name: '',
        tooltip: '',
        command: '',
        text: '',
        show: vi.fn(),
        hide: vi.fn(),
        dispose: vi.fn(),
      })),
      createTerminal: vi.fn(() => ({
        name: '',
        show: vi.fn(),
        sendText: vi.fn(),
        dispose: vi.fn(),
      })),
      onDidCloseTerminal: vi.fn(() => ({
        dispose: vi.fn(),
      })),
      showInformationMessage: vi.fn(),
      showErrorMessage: vi.fn(),
      showWarningMessage: vi.fn(),
      showQuickPick: vi.fn(),
      registerWebviewViewProvider: vi.fn(() => ({
        dispose: vi.fn(),
      })),
      createWebviewPanel: vi.fn(() => ({
        webview: {
          html: '',
          postMessage: vi.fn(),
          onDidReceiveMessage: vi.fn(() => ({
            dispose: vi.fn(),
          })),
        },
        onDidChangeViewState: vi.fn(() => ({
          dispose: vi.fn(),
        })),
        onDidDispose: vi.fn(() => ({
          dispose: vi.fn(),
        })),
        dispose: vi.fn(),
        reveal: vi.fn(),
        visible: true,
      })),
    },
    commands: {
      registerCommand: vi.fn(() => ({
        dispose: vi.fn(),
      })),
      executeCommand: vi.fn(),
    },
    workspace: {
      onDidChangeWorkspaceFolders: vi.fn(() => ({
        dispose: vi.fn(),
      })),
      onDidChangeConfiguration: vi.fn(() => ({
        dispose: vi.fn(),
      })),
      workspaceFolders: [],
      getConfiguration: vi.fn(() => ({
        get: vi.fn(),
        update: vi.fn(),
      })),
    },
    EventEmitter: class {
      fire() {}
      event = () => ({
        dispose: vi.fn(),
      });
      dispose() {}
    },
    StatusBarAlignment: {
      Left: 0,
      Right: 1,
    },
    ViewColumn: {
      One: 1,
      Two: 2,
    },
    Uri: {
      joinPath: vi.fn((base, ...paths) => ({
        fsPath: paths.join('/'),
      })),
    },
  }),
  { virtual: true }
);

// Only mock window-related APIs if window exists (browser environment)
if (typeof window !== 'undefined') {
  // Mock window.matchMedia
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  // Mock IntersectionObserver
  if (!global.IntersectionObserver) {
    global.IntersectionObserver = class IntersectionObserver {
      constructor() {}
      disconnect() {}
      observe() {}
      takeRecords() {
        return [];
      }
      unobserve() {}
    } as any;
  }

  // Mock ResizeObserver
  if (!global.ResizeObserver) {
    global.ResizeObserver = class ResizeObserver {
      constructor() {}
      disconnect() {}
      observe() {}
      unobserve() {}
    } as any;
  }
}

// Cleanup after each test
afterEach(() => {
  vi.clearAllMocks();
});
