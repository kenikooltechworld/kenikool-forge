/**
 * Platform Detector
 * Detects and provides platform information
 */

export class PlatformDetector {
  public static detectPlatform(): 'windows' | 'macos' | 'linux' {
    try {
      if (typeof process !== 'undefined' && process.platform) {
        switch (process.platform) {
          case 'win32':
            return 'windows';
          case 'darwin':
            return 'macos';
          case 'linux':
            return 'linux';
          default:
            return 'linux';
        }
      }
    } catch {
      // Ignore errors
    }
    return 'linux';
  }

  public static getPlatformName(platform: 'windows' | 'macos' | 'linux'): string {
    switch (platform) {
      case 'windows':
        return 'Windows';
      case 'macos':
        return 'macOS';
      case 'linux':
        return 'Linux';
      default:
        return 'Linux';
    }
  }
}
