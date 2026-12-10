import { useEffect, useState, type RefObject } from 'react';

export type ViewportBreakpoint = 'mobile' | 'tablet' | 'desktop';

export interface ViewportState {
  width: number;
  breakpoint: ViewportBreakpoint;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  telemetryViewport: 'desktop' | 'mobile';
}

function classifyWidth(width: number): ViewportBreakpoint {
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function buildState(width: number): ViewportState {
  const breakpoint = classifyWidth(width);
  return {
    width,
    breakpoint,
    isMobile: breakpoint === 'mobile',
    isTablet: breakpoint === 'tablet',
    isDesktop: breakpoint === 'desktop',
    telemetryViewport: breakpoint === 'mobile' ? 'mobile' : 'desktop',
  };
}

/**
 * Tracks viewport or container width and classifies it into
 * compact (`mobile` < 768px), medium (`tablet` 768-1023px), or expanded (`desktop` >= 1024px).
 */
export function useViewportBreakpoint(
  containerRef?: RefObject<HTMLElement | null>
): ViewportState {
  const getInitialWidth = () => {
    if (typeof window === 'undefined') return 1280;
    return window.innerWidth || 1280;
  };

  const [state, setState] = useState<ViewportState>(() => buildState(getInitialWidth()));

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateFromWindow = () => {
      const containerWidth = containerRef?.current?.clientWidth;
      const nextWidth =
        containerWidth && containerWidth > 0 ? containerWidth : window.innerWidth;
      setState(buildState(nextWidth));
    };

    updateFromWindow();
    window.addEventListener('resize', updateFromWindow);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef?.current) {
      observer = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect?.width;
        if (width && width > 0) {
          setState(buildState(width));
        }
      });
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateFromWindow);
      observer?.disconnect();
    };
  }, [containerRef]);

  return state;
}
