/* ==========================================
   Status Color System for QA Platform
   Provides consistent colors for badges, tags, and indicators
   ========================================== */

/// Status type enum for type safety
export type StatusType =
  | 'active'
  | 'passing'
  | 'warning'
  | 'critical'
  | 'stopped'
  | 'blocked'
  | 'draft'
  | 'completed'
  | 'failed'
  | 'unknown';

/// Status color mapping with background and text colors
export interface StatusColors {
  bg: string;    // Background color (CSS value)
  text: string;  // Text color (CSS value)
  border?: string; // Optional border color
}

/// Maps status strings to color schemes
const statusColorMap: Record<string, StatusColors> = {
  // Exact matches
  active: {
    bg: 'var(--qa-primary)',
    text: 'white',
    border: 'var(--qa-primary)',
  },
  passing: {
    bg: '#d1e7dd',
    text: '#0f4c23',
  },
  warning: {
    bg: '#fff3cd',
    text: '#856404',
  },
  critical: {
    bg: '#f8d7da',
    text: '#842029',
  },
  stopped: {
    bg: '#e2e3e5',
    text: '#383d41',
  },
  blocked: {
    bg: '#cfeefa',
    text: '#262e5c',
  },
  draft: {
    bg: '#e4e6eb',
    text: '#47525e',
  },
  completed: {
    bg: '#d1e7dd',
    text: '#0f4c23',
  },
  failed: {
    bg: '#f8d7da',
    text: '#842029',
  },

  // Common aliases
  running: {
    bg: 'var(--qa-primary)',
    text: 'white',
    border: 'var(--qa-primary)',
  },
  success: {
    bg: '#d1e7dd',
    text: '#0f4c23',
  },
  error: {
    bg: '#f8d7da',
    text: '#842029',
  },
  failure: {
    bg: '#f8d7da',
    text: '#842029',
  },
  'in-progress': {
    bg: 'var(--qa-primary)',
    text: 'white',
  },
  'in_progress': {
    bg: 'var(--qa-primary)',
    text: 'white',
  },
};

/// Get color scheme for a status string
/// Returns default colors if status is not found
export function getStatusColors(status: string): StatusColors {
  const lower = status.toLowerCase().trim();

  // Check exact matches first
  if (statusColorMap[lower]) {
    return statusColorMap[lower];
  }

  // Check partial matches (contains)
  for (const [key, colors] of Object.entries(statusColorMap)) {
    if (lower.includes(key)) {
      return colors;
    }
  }

  // Default: muted/neutral
  return {
    bg: 'var(--qa-muted)',
    text: 'var(--qa-muted-foreground)',
    border: 'var(--qa-border)',
  };
}

/// Convenience hook for React components
/// Returns background color, text color, and optional border class
export function useStatusColors(status: string): {
  bgColor: string;
  textColor: string;
  borderClass: string;
} {
  const colors = getStatusColors(status);

  return {
    bgColor: colors.bg,
    textColor: colors.text,
    borderClass: colors.border ? `border-${colors.border}` : '',
  };
}

export default getStatusColors;