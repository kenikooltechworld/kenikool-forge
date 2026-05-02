/**
 * Platform Detector - Detects the operating system and provides platform-specific information
 * Supports Windows, macOS, and Linux
 */

export type Platform = 'windows' | 'macos' | 'linux';

export interface PlatformInfo {
  platform: Platform;
  name: string;
  description: string;
}

export class PlatformDetector {
  private static _instance: PlatformDetector;
  private _platform: Platform;
  private _platformInfo: PlatformInfo;

  private constructor() {
    this._platform = this._detectPlatform();
    this._platformInfo = this._getPlatformInfo();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): PlatformDetector {
    if (!PlatformDetector._instance) {
      PlatformDetector._instance = new PlatformDetector();
    }
    return PlatformDetector._instance;
  }

  /**
   * Get current platform
   */
  public getPlatform(): Platform {
    return this._platform;
  }

  /**
   * Get platform information
   */
  public getPlatformInfo(): PlatformInfo {
    return this._platformInfo;
  }

  /**
   * Check if running on Windows
   */
  public isWindows(): boolean {
    return this._platform === 'windows';
  }

  /**
   * Check if running on macOS
   */
  public isMacOS(): boolean {
    return this._platform === 'macos';
  }

  /**
   * Check if running on Linux
   */
  public isLinux(): boolean {
    return this._platform === 'linux';
  }

  /**
   * Check if running on Unix-like system (macOS or Linux)
   */
  public isUnix(): boolean {
    return this._platform === 'macos' || this._platform === 'linux';
  }

  /**
   * Get platform-specific command for a common operation
   */
  public getCommand(operation: string): string {
    const commands: Record<string, Record<Platform, string>> = {
      'list-files': {
        windows: 'dir',
        macos: 'ls -la',
        linux: 'ls -la',
      },
      'copy-file': {
        windows: 'copy',
        macos: 'cp',
        linux: 'cp',
      },
      'delete-file': {
        windows: 'del',
        macos: 'rm',
        linux: 'rm',
      },
      'create-dir': {
        windows: 'mkdir',
        macos: 'mkdir',
        linux: 'mkdir',
      },
      'search-text': {
        windows: 'findstr',
        macos: 'grep',
        linux: 'grep',
      },
      'show-file': {
        windows: 'type',
        macos: 'cat',
        linux: 'cat',
      },
      'find-command': {
        windows: 'where',
        macos: 'which',
        linux: 'which',
      },
      'current-dir': {
        windows: 'cd',
        macos: 'pwd',
        linux: 'pwd',
      },
    };

    return commands[operation]?.[this._platform] || operation;
  }

  /**
   * Detect platform from process.platform
   */
  private _detectPlatform(): Platform {
    try {
      // In Node.js environment (extension)
      if (typeof process !== 'undefined' && process.platform) {
        switch (process.platform) {
          case 'win32':
            return 'windows';
          case 'darwin':
            return 'macos';
          case 'linux':
            return 'linux';
          default:
            return 'linux'; // Default to Linux for unknown platforms
        }
      }
    } catch {
      // Ignore errors in browser environment
    }

    // Fallback to browser detection if process is not available
    try {
      if (typeof navigator !== 'undefined') {
        const userAgent = navigator.userAgent.toLowerCase();
        if (userAgent.includes('win')) return 'windows';
        if (userAgent.includes('mac')) return 'macos';
        if (userAgent.includes('linux')) return 'linux';
      }
    } catch {
      // Ignore errors
    }

    // Default to Linux if detection fails
    return 'linux';
  }

  /**
   * Get platform information
   */
  private _getPlatformInfo(): PlatformInfo {
    const infoMap: Record<Platform, PlatformInfo> = {
      windows: {
        platform: 'windows',
        name: 'Windows',
        description: 'Microsoft Windows operating system',
      },
      macos: {
        platform: 'macos',
        name: 'macOS',
        description: 'Apple macOS operating system',
      },
      linux: {
        platform: 'linux',
        name: 'Linux',
        description: 'Linux operating system',
      },
    };

    return infoMap[this._platform];
  }
}
