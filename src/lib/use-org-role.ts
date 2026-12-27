'use client';
import { useEffect, useLayoutEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function useOrgRole() {
  const pathname = usePathname();
  const [orgRole, setOrgRole] = useState<string | null>(null);
  const [hasOrg, setHasOrg] = useState(false);
  const [orgLoading, setOrgLoading] = useState(true);

  useBrowserLayoutEffect(() => {
    let cancelled = false;
    const cachedHasOrg = sessionStorage.getItem('qmp_has_org');
    if (cachedHasOrg !== null) {
      setHasOrg(cachedHasOrg === '1');
      setOrgRole(sessionStorage.getItem('qmp_org_role') || null);
      setOrgLoading(false);
    }

    async function load() {
      try {
        const res = await fetch('/api/organizations', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        const orgList = Array.isArray(data?.organizations) ? data.organizations : Array.isArray(data) ? data : [];
        const role = orgList[0]?.role ? String(orgList[0].role) : null;
        if (cancelled) return;
        setHasOrg(orgList.length > 0);
        setOrgRole(role);
        sessionStorage.setItem('qmp_has_org', orgList.length > 0 ? '1' : '0');
        sessionStorage.setItem('qmp_org_role', role ?? '');
        if (orgList.length === 0) sessionStorage.setItem('qmp_org_name', '');
      } catch {
        if (!cancelled && cachedHasOrg === null) {
          setHasOrg(false);
          setOrgRole(null);
        }
      } finally {
        if (!cancelled) setOrgLoading(false);
      }
    }

    void load();
    const onOrganizationChanged = () => { void load(); };
    window.addEventListener('qmp:organization-changed', onOrganizationChanged);
    return () => {
      cancelled = true;
      window.removeEventListener('qmp:organization-changed', onOrganizationChanged);
    };
  }, [pathname]);

  return {
    orgRole,
    hasOrg,
    orgLoading,
    isViewer: orgRole === 'viewer',
    canWrite: hasOrg && orgRole !== null && orgRole !== 'viewer',
  };
}
