import type { ReactNode } from 'react';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';

// Landing-only font stack. These CSS variables are scoped to the marketing
// route group so the rest of the app keeps its existing typography tokens.
const bodyFont = Inter({
  subsets: ['latin'],
  variable: '--font-landing-sans',
  display: 'swap',
});

const displayFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-landing-display',
  display: 'swap',
});

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return <div className={`${bodyFont.variable} ${displayFont.variable} qmp-fonts`}>{children}</div>;
}
