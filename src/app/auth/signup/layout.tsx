import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { authDisplay, authSans } from '@/lib/auth-fonts';
import '@/components/auth/login.css';

export const metadata: Metadata = {
  title: 'Sign up — QA Management Platform',
  description:
    'Create your QMP account and start planning tests, tracking runs and sharing QA progress in one workspace.',
};

export default function AuthSignupLayout({ children }: { children: ReactNode }) {
  return <div className={`${authSans.variable} ${authDisplay.variable}`}>{children}</div>;
}
