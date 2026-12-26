'use client';
import { useEffect, useState } from 'react';

export function useOrgRole() {
  const [orgRole, setOrgRole] = useState<string | null>(null);
  const [orgLoading, setOrgLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/organizations', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        const orgList = Array.isArray(data?.organizations) ? data.organizations : Array.isArray(data) ? data : [];
        if (!cancelled) setOrgRole(orgList[0]?.role ? String(orgList[0].role) : null);
      } catch {
        if (!cancelled) setOrgRole(null);
      } finally {
        if (!cancelled) setOrgLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return { orgRole, orgLoading, isViewer: orgRole === 'viewer', canWrite: orgRole !== null && orgRole !== 'viewer' };
}
