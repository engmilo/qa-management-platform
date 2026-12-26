'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOrgRole } from '@/lib/use-org-role';

export function useRequireWrite(redirectTo: string) {
  const router = useRouter();
  const { orgLoading, isViewer, canWrite } = useOrgRole();

  useEffect(() => {
    if (!orgLoading && isViewer) {
      router.replace(redirectTo);
    }
  }, [orgLoading, isViewer, redirectTo, router]);

  return { orgLoading, isViewer, canWrite, blocked: orgLoading || isViewer };
}
