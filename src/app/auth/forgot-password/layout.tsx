import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { authDisplay, authSans } from '@/lib/auth-fonts';
import '@/components/auth/login.css';

export const metadata: Metadata = {
  title: 'Reset password — QA Management Platform',
  description:
    'Request a password reset link for your QMP account.',
};

export default function AuthForgotPasswordLayout({ children }: { children: ReactNode }) {
  return <div className={`${authSans.variable} ${authDisplay.variable}`}>{children}</div>;
}
