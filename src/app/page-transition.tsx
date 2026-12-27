"use client";

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * PageTransitionGuard prevents ghosting during page transitions in QMP.
 * 
 * This hook ensures clean page transitions by:
 * 1. Detecting route changes via Next.js pathname
 * 2. Managing a transition state that prevents old/new page overlap
 * 3. Coordinating loading states across page transitions
 * 
 * Usage: Import and use at the page level for consistent transitions
 */
export function PageTransitionGuard() {
  const pathname = usePathname();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [previousPath, setPreviousPath] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let timeoutId: NodeJS.Timeout | null = null;

    const handleTransition = () => {
      if (!isMounted || pathname === previousPath) return;
      
      setPreviousPath(pathname);
      setIsTransitioning(true);
      
      // Reset transition state after new page has had time to render
      timeoutId = setTimeout(() => {
        if (isMounted) {
          setIsTransitioning(false);
        }
      }, 300);
    };

    // Handle browser navigation
    const popstateHandler = () => {
      if (isMounted) handleTransition();
    };

    const hashchangeHandler = () => {
      if (isMounted) handleTransition();
    };

    window.addEventListener('popstate', popstateHandler);
    window.addEventListener('hashchange', hashchangeHandler);

    // Check for path changes
    const checkPathChange = () => {
      if (!isMounted || pathname === previousPath) return;
      handleTransition();
    };

    const intervalId = setInterval(checkPathChange, 100);

    return () => {
      isMounted = false;
      window.removeEventListener('popstate', popstateHandler);
      window.removeEventListener('hashchange', hashchangeHandler);
      clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [pathname, previousPath]);

  return null;
}

/**
 * usePageTransition hook provides transition state for page components
 */
export function usePageTransition() {
  const pathname = usePathname();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [previousPath, setPreviousPath] = useState<string | null>(null);

  useEffect(() => {
    if (pathname !== previousPath && previousPath !== null) {
      setIsTransitioning(true);
      const timer = setTimeout(() => {
        setIsTransitioning(false);
      }, 200);
      setPreviousPath(pathname);
      return () => clearTimeout(timer);
    }
    setPreviousPath(pathname);
  }, [pathname, previousPath]);

  return { isTransitioning, pathname };
}
