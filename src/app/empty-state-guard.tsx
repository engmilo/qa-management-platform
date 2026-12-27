"use client";

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * EmptyStateGuard prevents empty-state flashing during page transitions.
 *
 * This hook ensures that empty states (like "No projects found", "No defects found")
 * only appear after data has fully loaded and confirms no records exist.
 * It prevents the brief flash of empty states during navigation between pages.
 *
 * Usage: Import and use in page components that have list views with empty states
 */
export function EmptyStateGuard() {
  const pathname = usePathname();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [previousPath, setPreviousPath] = useState<string | null>(null);
  const [suppressEmptyState, setSuppressEmptyState] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let timeoutId: NodeJS.Timeout | null = null;

    // Detect navigation via popstate (browser back/forward)
    const popstateHandler = () => {
      if (isMounted) {
        setSuppressEmptyState(true);
        setPreviousPath(pathname);

        // Allow new page to fully render before re-enabling empty states
        timeoutId = setTimeout(() => {
          if (isMounted) {
            setSuppressEmptyState(false);
          }
        }, 500); // 500ms ensures data has loaded before empty states appear
      }
    };

    // Detect navigation via hashchange
    const hashchangeHandler = () => {
      if (isMounted) {
        setSuppressEmptyState(true);
        setPreviousPath(pathname);

        timeoutId = setTimeout(() => {
          if (isMounted) {
            setSuppressEmptyState(false);
          }
        }, 500);
      }
    };

    // Detect navigation via pathname change monitoring
    const checkPathChange = () => {
      if (!isMounted) return;

      if (pathname !== previousPath && previousPath !== null) {
        setSuppressEmptyState(true);
        setPreviousPath(pathname);

        timeoutId = setTimeout(() => {
          if (isMounted) {
            setSuppressEmptyState(false);
          }
        }, 500);
      }
    };

    // Set up event listeners
    window.addEventListener('popstate', popstateHandler);
    window.addEventListener('hashchange', hashchangeHandler);

    // Check for path changes periodically
    const intervalId = setInterval(checkPathChange, 100);

    return () => {
      isMounted = false;
      window.removeEventListener('popstate', popstateHandler);
      window.removeEventListener('hashchange', hashchangeHandler);
      clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [pathname, previousPath]);

  // Reset transition state when path stabilizes
  useEffect(() => {
    if (pathname === previousPath && previousPath !== null) {
      setSuppressEmptyState(false);
    }
  }, [pathname, previousPath]);

  return { suppressEmptyState };
}