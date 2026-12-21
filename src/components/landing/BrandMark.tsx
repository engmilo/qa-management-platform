'use client';

import { useId } from 'react';

type BrandMarkProps = {
  size?: number;
  className?: string;
};

/**
 * QMP brand mark: a luminous squircle with a ring-and-tail "Q".
 * Gradient ids are unique per instance so multiple marks can coexist on the page.
 */
export function BrandMark({ size = 38, className }: BrandMarkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bgId = `qmp-mark-bg-${uid}`;
  const shineId = `qmp-mark-shine-${uid}`;

  return (
    <svg
      width={`${size / 16}rem`}
      height={`${size / 16}rem`}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7C8CFF" />
          <stop offset="0.48" stopColor="#6D5DF6" />
          <stop offset="1" stopColor="#3EC6F0" />
        </linearGradient>
        <linearGradient id={shineId} x1="8" y1="3" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="12" fill={`url(#${bgId})`} />
      <rect x="1.5" y="1.5" width="37" height="37" rx="11.5" stroke="#ffffff" strokeOpacity="0.28" />
      <path
        d="M7 12.5C7 9.46 9.46 7 12.5 7H27.5C30.54 7 33 9.46 33 12.5V17C33 20.04 30.54 22.5 27.5 22.5H12.5C9.46 22.5 7 20.04 7 17V12.5Z"
        fill={`url(#${shineId})`}
      />
      <circle cx="18.5" cy="18.5" r="8.6" stroke="#ffffff" strokeWidth="4" />
      <path d="M24.7 24.7L30.4 30.4" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
