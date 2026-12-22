import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { authDisplay, authSans } from '@/lib/auth-fonts';
import '@/components/auth/login.css';

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const fi = store.get('qa_locale')?.value === 'fi';
  return fi
    ? {
        title: 'Kirjaudu sisään — QA Management Platform',
        description:
          'Kirjaudu QMP:hen suunnittelemaan testejä, ajamaan niitä ja seuraamaan tiimisi QA-edistymistä yhdessä työtilassa.',
      }
    : {
        title: 'Sign in — QA Management Platform',
        description:
          'Sign in to QMP to plan tests, run them and follow your team’s QA progress in one workspace.',
      };
}

export default function LoginLayout({ children }: { children: ReactNode }) {
  return <div className={`${authSans.variable} ${authDisplay.variable}`}>{children}</div>;
}
