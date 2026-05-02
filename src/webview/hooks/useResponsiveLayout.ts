/**
 * useResponsiveLayout - React hook for responsive layout management
 *
 * Implements Requirement 2.4: Responsive design integration with React components
 */

import { useEffect, useState } from 'react';
import { LayoutState, ResponsiveLayoutManager } from '../services/ResponsiveLayoutManager';

export const useResponsiveLayout = () => {
  const [layout, setLayout] = useState<LayoutState>(() => {
    const manager = ResponsiveLayoutManager.getInstance();
    return manager.getCurrentLayout();
  });

  useEffect(() => {
    const manager = ResponsiveLayoutManager.getInstance();

    // Subscribe to layout changes
    const unsubscribe = manager.subscribe(setLayout);

    // Cleanup subscription on unmount
    return unsubscribe;
  }, []);

  const manager = ResponsiveLayoutManager.getInstance();

  return {
    // Layout state
    ...layout,

    // Utility methods
    isBreakpointUp: manager.isBreakpointUp.bind(manager),
    isBreakpointDown: manager.isBreakpointDown.bind(manager),
    getOptimalColumns: manager.getOptimalColumns.bind(manager),
    getOptimalSidebarWidth: manager.getOptimalSidebarWidth.bind(manager),
    shouldCollapseSidebar: manager.shouldCollapseSidebar.bind(manager),
    getContentMaxWidth: manager.getContentMaxWidth.bind(manager),
    getResponsiveValue: manager.getResponsiveValue.bind(manager),
    generateResponsiveClasses: manager.generateResponsiveClasses.bind(manager),
  };
};

export default useResponsiveLayout;
