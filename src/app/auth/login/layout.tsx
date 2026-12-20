import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { authDisplay, authSans } from '@/lib/auth-fonts';
import '@/components/auth/login.css';

export const metadata: Metadata = {
  title: 'Sign in — QA Management Platform',
  description:
    'Sign in to QMP to plan tests, run them and follow your team’s QA progress in one workspace.',
};

export default function AuthLoginLayout({ children }: { children: ReactNode }) {
  return <div className={`${authSans.variable} ${authDisplay.variable}`}>{children}</div>;
}
