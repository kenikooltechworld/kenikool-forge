/**
 * ResponsiveLayoutManager - Manages responsive layout and design adaptations
 *
 * Implements Requirement 2.4: Responsive design and layout management
 */

export interface BreakpointConfig {
  xs: number; // Extra small devices (phones)
  sm: number; // Small devices (tablets)
  md: number; // Medium devices (small laptops)
  lg: number; // Large devices (desktops)
  xl: number; // Extra large devices (large desktops)
}

export interface LayoutState {
  width: number;
  height: number;
  breakpoint: keyof BreakpointConfig;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  orientation: 'portrait' | 'landscape';
}

export type LayoutChangeCallback = (layout: LayoutState) => void;

export class ResponsiveLayoutManager {
  private static instance: ResponsiveLayoutManager;
  private callbacks: Set<LayoutChangeCallback> = new Set();
  private currentLayout: LayoutState;
  private resizeObserver: ResizeObserver | null = null;

  private readonly breakpoints: BreakpointConfig = {
    xs: 0, // 0px and up
    sm: 576, // 576px and up (small tablets)
    md: 768, // 768px and up (tablets)
    lg: 992, // 992px and up (small desktops)
    xl: 1200, // 1200px and up (large desktops)
  };

  private constructor() {
    this.currentLayout = this.calculateLayout();
    this.setupEventListeners();
  }

  public static getInstance(): ResponsiveLayoutManager {
    if (!ResponsiveLayoutManager.instance) {
      ResponsiveLayoutManager.instance = new ResponsiveLayoutManager();
    }
    return ResponsiveLayoutManager.instance;
  }

  public getCurrentLayout(): LayoutState {
    return { ...this.currentLayout };
  }

  public subscribe(callback: LayoutChangeCallback): () => void {
    this.callbacks.add(callback);

    // Return unsubscribe function
    return () => {
      this.callbacks.delete(callback);
    };
  }

  public getBreakpoint(width: number): keyof BreakpointConfig {
    if (width >= this.breakpoints.xl) return 'xl';
    if (width >= this.breakpoints.lg) return 'lg';
    if (width >= this.breakpoints.md) return 'md';
    if (width >= this.breakpoints.sm) return 'sm';
    return 'xs';
  }

  public isBreakpointUp(breakpoint: keyof BreakpointConfig): boolean {
    const currentBreakpoint = this.currentLayout.breakpoint;
    const currentBreakpointValue = this.breakpoints[currentBreakpoint];
    const targetBreakpointValue = this.breakpoints[breakpoint];
    return currentBreakpointValue >= targetBreakpointValue;
  }

  public isBreakpointDown(breakpoint: keyof BreakpointConfig): boolean {
    const currentBreakpoint = this.currentLayout.breakpoint;
    const currentBreakpointValue = this.breakpoints[currentBreakpoint];
    const targetBreakpointValue = this.breakpoints[breakpoint];
    return currentBreakpointValue <= targetBreakpointValue;
  }

  public getOptimalColumns(): number {
    switch (this.currentLayout.breakpoint) {
      case 'xs':
        return 1;
      case 'sm':
        return 2;
      case 'md':
        return 3;
      case 'lg':
        return 4;
      case 'xl':
        return 6;
      default:
        return 1;
    }
  }

  public getOptimalSidebarWidth(): number {
    if (this.currentLayout.isMobile) return this.currentLayout.width * 0.8; // 80% on mobile
    if (this.currentLayout.isTablet) return Math.min(320, this.currentLayout.width * 0.4); // Max 320px or 40%
    return Math.min(400, this.currentLayout.width * 0.3); // Max 400px or 30% on desktop
  }

  public shouldCollapseSidebar(): boolean {
    return this.currentLayout.width < 768; // Collapse below md breakpoint
  }

  public getContentMaxWidth(): number {
    // Ensure content doesn't get too wide on large screens
    if (this.currentLayout.width > 1400) return 1200;
    if (this.currentLayout.width > 1200) return this.currentLayout.width * 0.85;
    return this.currentLayout.width - 40; // 20px margin on each side
  }

  private calculateLayout(): LayoutState {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const breakpoint = this.getBreakpoint(width);

    return {
      width,
      height,
      breakpoint,
      isMobile: breakpoint === 'xs',
      isTablet: breakpoint === 'sm' || breakpoint === 'md',
      isDesktop: breakpoint === 'lg' || breakpoint === 'xl',
      orientation: width > height ? 'landscape' : 'portrait',
    };
  }

  private setupEventListeners(): void {
    // Handle window resize
    window.addEventListener('resize', this.handleResize);

    // Setup ResizeObserver for more precise container tracking
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);

      // Observe the root element if available
      const rootElement = document.getElementById('root');
      if (rootElement) {
        this.resizeObserver.observe(rootElement);
      }
    }

    // Handle orientation change on mobile devices
    window.addEventListener('orientationchange', () => {
      // Delay to allow orientation change to complete
      setTimeout(this.handleResize, 100);
    });
  }

  private handleResize = (): void => {
    const newLayout = this.calculateLayout();

    // Check if layout actually changed
    if (this.hasLayoutChanged(this.currentLayout, newLayout)) {
      const previousLayout = this.currentLayout;
      this.currentLayout = newLayout;

      // Notify all subscribers
      this.callbacks.forEach(callback => {
        try {
          callback(newLayout);
        } catch (error) {
          console.error('Error in layout change callback:', error);
        }
      });

      // Log layout changes in development
      if (process.env.NODE_ENV === 'development') {
        console.log('Layout changed:', {
          from: `${previousLayout.breakpoint} (${previousLayout.width}x${previousLayout.height})`,
          to: `${newLayout.breakpoint} (${newLayout.width}x${newLayout.height})`,
        });
      }
    }
  };

  private hasLayoutChanged(oldLayout: LayoutState, newLayout: LayoutState): boolean {
    return (
      oldLayout.width !== newLayout.width ||
      oldLayout.height !== newLayout.height ||
      oldLayout.breakpoint !== newLayout.breakpoint ||
      oldLayout.orientation !== newLayout.orientation
    );
  }

  public destroy(): void {
    // Clean up event listeners
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);

    // Clean up ResizeObserver
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    // Clear callbacks
    this.callbacks.clear();
  }

  // Utility methods for CSS-in-JS or dynamic styling
  public getResponsiveValue<T>(values: Partial<Record<keyof BreakpointConfig, T>>): T | undefined {
    const breakpoints: (keyof BreakpointConfig)[] = ['xl', 'lg', 'md', 'sm', 'xs'];
    const currentBreakpointIndex = breakpoints.indexOf(this.currentLayout.breakpoint);

    // Find the first available value at or below current breakpoint
    for (let i = currentBreakpointIndex; i < breakpoints.length; i++) {
      const breakpoint = breakpoints[i];
      if (breakpoint && values[breakpoint] !== undefined) {
        return values[breakpoint];
      }
    }

    return undefined;
  }

  public generateResponsiveClasses(baseClass: string): string {
    const classes = [baseClass];

    // Add breakpoint-specific classes
    classes.push(`${baseClass}-${this.currentLayout.breakpoint}`);

    // Add device type classes
    if (this.currentLayout.isMobile) classes.push(`${baseClass}-mobile`);
    if (this.currentLayout.isTablet) classes.push(`${baseClass}-tablet`);
    if (this.currentLayout.isDesktop) classes.push(`${baseClass}-desktop`);

    // Add orientation class
    classes.push(`${baseClass}-${this.currentLayout.orientation}`);

    return classes.join(' ');
  }
}
