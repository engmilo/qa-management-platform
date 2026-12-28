"use client";
import { isDemoEmail } from '@/lib/demo-account';
import TwoFactorSetup from '@/components/settings/two-factor-setup';
import { useTranslation } from '@/lib/i18n';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Building2, Users, X, AlertTriangle, Settings, ChevronDown } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';

type Member = {
  id?: string; user_id?: string; organization_id?: string; email?: string; full_name?: string; role?: string;
  profiles?: { full_name?: string | null; email?: string | null } | null;
  user?: { full_name?: string | null; email?: string | null } | null;
  is_active?: boolean; status?: string;
};

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin', org_admin: 'Org Admin', admin: 'Admin',
  qa_manager: 'Qa Manager', qa_engineer: 'QA Engineer',
  developer: 'Developer', viewer: 'Viewer',
};
const labelFor = (r?: string) => ROLE_LABEL[(r || '').toLowerCase()] || (r ? r.replace('_', ' ') : 'Member');
function RoleDropdown({ value, options, onChange, buttonClassName = '', preferUp = false }: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  buttonClassName?: string;
  preferUp?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [flipUp, setFlipUp] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const selected = options.find((o) => o.value === value);
  return (
    <div ref={ref} className="relative min-w-0">
      <button type="button" onClick={() => { const r = ref.current?.getBoundingClientRect(); const h = options.length * 33 + 10; setFlipUp((preferUp && window.innerWidth < 640) || (!!r && window.innerHeight - r.bottom < h && r.top > h)); setOpen((v) => !v); }} aria-haspopup="listbox" aria-expanded={open}
        className={'flex min-w-0 items-center gap-1 text-xs font-normal ' + buttonClassName}>
        <span className="truncate">{selected?.label || value}</span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
      </button>
      {open && (
        <div role="listbox" className={'absolute left-0 z-30 min-w-full w-max max-w-[calc(100vw-2rem)] overflow-hidden rounded border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] shadow-lg py-1 ' + (flipUp ? 'bottom-full mb-1' : 'top-full mt-1')}>
          {options.map((o) => (
            <button key={o.value} type="button" role="option" aria-selected={o.value === value}
              onClick={() => { setOpen(false); if (o.value !== value) onChange(o.value); }}
              className={'flex w-full items-center px-3 py-2 text-left font-normal whitespace-nowrap hover:bg-slate-100 dark:hover:bg-slate-700 text-sm' + (o.value === value ? 'text-[#276fbf] dark:text-[#8ea2ff]' : 'text-slate-900 dark:text-white')}>
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}


export default function SettingsPage() {
  const { tx } = useTranslation();
  const [orgName, setOrgName] = useState('');
  const [activeOrg, setActiveOrg] = useState('');
  const [orgId, setOrgId] = useState('');
  const [savingOrg, setSavingOrg] = useState(false);
  const [orgSaved, setOrgSaved] = useState(false);
  const [orgError, setOrgError] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('qa_engineer');
  const [members, setMembers] = useState<Member[]>([]);
  const [msg, setMsg] = useState('')
  const [msgIsError, setMsgIsError] = useState(false)
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  const [pendingDeactivate, setPendingDeactivate] = useState<Member | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [currentUserRole, setCurrentUserRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [hasOrg, setHasOrg] = useState(false);

  useEffect(() => { if (!orgSaved) return; const t = setTimeout(() => setOrgSaved(false), 4000); return () => clearTimeout(t); }, [orgSaved]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 4000); return () => clearTimeout(t); }, [msg]);

  const nameOf = (m: Member) => m.full_name || m.profiles?.full_name || m.user?.full_name || '—';
  const emailOf = (m: Member) => m.email || m.profiles?.email || m.user?.email || '—';
  const idOf = (m: Member) => m.id || m.user_id || '';

  const currentMember = members.find((m) => {
    if (currentUserEmail && emailOf(m).toLowerCase() === currentUserEmail.toLowerCase()) return true;
    if (currentUserId && idOf(m) === currentUserId) return true;
    return false;
  });
  const effectiveRole = (currentUserRole || currentMember?.role || '').toLowerCase();
  const isOrgAdmin = effectiveRole === 'org_admin' || effectiveRole === 'super_admin' || effectiveRole === 'admin';

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.email) setCurrentUserEmail(String(user.email));
        if (user?.id) setCurrentUserId(String(user.id));
      } catch {}
      try {
        // FIX - same root cause as Header:
        // /api/organizations/members returns { members: [...] } with NO organization.name.
        // Old code did orgName = data.organization?.name -> '' -> ACTIVE ORGANIZATION dropdown empty,
        // ORGANIZATION PROFILE input empty, even though user HAS an org.
        // /api/organizations returns { organizations: [{ role, organization: { id, name } }] } - name lives here.
        // So fetch BOTH: members from members API, name + id from organizations API.
        const orgsRes = await fetch('/api/organizations', { cache: 'no-store' }).then((r) => r.json().catch(() => ({}))).catch(() => ({}));
        // Name from organizations list first, fallback to members API if it ever returns it.
        const orgList = Array.isArray(orgsRes?.organizations) ? orgsRes.organizations : Array.isArray(orgsRes) ? orgsRes : [];
        const firstOrg = orgList[0];
        const orgNameFromOrgs = firstOrg?.organization?.name ?? firstOrg?.name ?? firstOrg?.organization_name ?? '';
        const orgIdFromOrgs = firstOrg?.organization?.id ?? firstOrg?.id ?? firstOrg?.organization_id ?? '';
        const membersUrl = orgIdFromOrgs
          ? `/api/organizations/members?organization_id=${encodeURIComponent(String(orgIdFromOrgs))}`
          : '/api/organizations/members';
        const membersRes = await fetch(membersUrl, { cache: 'no-store' }).then((r) => r.json().catch(() => ({}))).catch(() => ({}));
        const list: Member[] = membersRes.members ?? membersRes.users ?? [];
        const orgNameFromMembers = membersRes.organization?.name || membersRes.org?.name || '';
        const orgIdFromMembers = membersRes.organization?.id || membersRes.org?.id || list[0]?.organization_id || '';
        const finalName = orgNameFromOrgs || orgNameFromMembers || '';
        const finalId = orgIdFromOrgs || orgIdFromMembers || '';
        const scopedList = finalId
          ? list.filter((m) => (m as any).organization_id === finalId)
          : list;

        if (scopedList.length === 0 && !finalName) {
          setMembers([]);
          setOrgName('');
          setActiveOrg('');
          setOrgId('');
          setHasOrg(false);
        } else {
          setMembers(scopedList);
          if (finalName) { setOrgName(String(finalName)); setActiveOrg(String(finalName)); }
          if (finalId) setOrgId(String(finalId));
          setHasOrg(true);
        }
        const cu = membersRes.currentUser ?? membersRes.current_user ?? membersRes.me ?? membersRes.caller ?? null;
        if (cu?.email) setCurrentUserEmail(String(cu.email));
        if (cu?.id || cu?.user_id) setCurrentUserId(String(cu.id ?? cu.user_id));
        if (cu?.role) setCurrentUserRole(String(cu.role));
        // Also use role from organizations list if members API did not give it.
        if (!cu?.role && firstOrg?.role) setCurrentUserRole(String(firstOrg.role));
      } catch {
        setMembers([]);
        setHasOrg(false);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveOrg = async () => {
    if (!isOrgAdmin) { setOrgError('Only Org Admin can change the organization name.'); return; }
    if (!orgName.trim()) { setOrgError('Organization Name is required.'); return; }
    if (!orgId) { setOrgError('Could not find organization. Refresh and try again.'); return; }
    setSavingOrg(true); setOrgError(''); setOrgSaved(false);
    try {
      const res = await fetch(`/api/organizations/${encodeURIComponent(orgId)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: orgName.trim() }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      const savedName = data.organization?.name ?? orgName.trim();
      setOrgName(savedName); setActiveOrg(savedName); setOrgSaved(true);
    } catch (e) { setOrgError(e instanceof Error ? e.message : tx('Could not save.')); } finally { setSavingOrg(false); }
  };

  const invite = async () => {
    if (!isOrgAdmin) { setMsg('Only Org Admin can invite members.'); setMsgIsError(true); return; }
    if (!inviteEmail.trim()) return;
    setMsg('');
    try {
      const res = await fetch('/api/organizations/members', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole, organization_id: orgId || undefined }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not invite.');
      setMsg('Invite sent.');
      setMsgIsError(false)
      setInviteEmail('');
      const membersUrl = orgId
        ? `/api/organizations/members?organization_id=${encodeURIComponent(orgId)}`
        : '/api/organizations/members';
      const r2 = await fetch(membersUrl, { cache: 'no-store' });
      const d2 = await r2.json().catch(() => ({}));
      if (Array.isArray(d2.members)) {
        setMembers(orgId ? d2.members.filter((m: any) => m.organization_id === orgId) : d2.members);
      }
    } catch (e) { setMsg(e instanceof Error ? e.message : tx('Could not invite. User must be registered.'));
      setMsgIsError(true)
    }
  };

  const confirmDeactivate = async () => {
    const m = pendingDeactivate; if (!m) return;
    if (!isOrgAdmin) { setPendingDeactivate(null); setMsg('Only Org Admin can deactivate members.'); setMsgIsError(true); return; }
    const id = idOf(m);
    setPendingDeactivate(null);
    setDeactivatingId(id);
    setMsg('');
    setMembers((cur) => cur.filter((x) => idOf(x) !== id));
    let ok = false;
    try {
      const r1 = await fetch(`/api/organizations/members/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active: false, status: 'inactive' }) });
      if (r1.ok) ok = true;
    } catch {}
    if (!ok) {
      try { const r2 = await fetch(`/api/organizations/members/${id}`, { method: 'DELETE' }); if (r2.ok) ok = true; } catch {}
    }
    if (!ok) {
      try { const r3 = await fetch('/api/organizations/members', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member_id: id, user_id: id, is_active: false }) }); if (r3.ok) ok = true; } catch {}
    }
    setDeactivatingId(null);
    setMsg(ok ? `${nameOf(m)} ${tx('deactivated.')}` : `${nameOf(m)} ${tx('removed from list. Note: server deactivate endpoint not found — if they reappear after refresh, the API route needs to be added.')}`);
    setMsgIsError(!ok);
  };

  if (loading) {
    return (
      <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
          <main className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">{tx('Loading your organization...')}</p>
          </main>
        </div>
      </div>
    );
  }

  if (!hasOrg) {
    return (
      <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
          <main className="flex-1 overflow-y-auto p-6">
            <div className="w-full max-w-none">
              <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Settings className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Organization Settings')}</h1>
              <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Manage your team workspace profile, permissions, and members')}</p>
              </div>
            </div>
              <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm p-8 text-center">
                <div className="mx-auto w-12 h-12 rounded-full bg-[#eef2ff] dark:bg-[#1f2c3f] flex items-center justify-center mb-4"><Building2 className="w-6 h-6 text-[#667eea]" /></div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{tx('Create your organization to start')}</h2>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-1 mb-4">{tx('Organizations isolate your projects, repositories, and test runs. Create one with any name, then return to your first project.')}</p>
                <Link href="/organizations/new" className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal rounded-xl lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal">{tx('Create Organization')}</Link>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Settings className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Organization Settings')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Manage your team workspace profile, permissions, and members')}</p>
              </div>
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm p-4 mb-4 flex flex-wrap items-center gap-3 sm:gap-6">
              <span className="text-xs font-normal text-slate-900 dark:text-white whitespace-nowrap">{tx('ACTIVE ORGANIZATION:')}</span>
              <select value={activeOrg} onChange={(e) => setActiveOrg(e.target.value)} className="compact-select border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white rounded px-3 py-2 text-xs font-normal w-full max-w-md">
                <option value={activeOrg} className="text-xs font-normal">{activeOrg || tx('Select organization')}</option>
              </select>
            </div>

            {orgError && <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded text-xs">{orgError}</div>}
            {orgSaved && <div className="mb-4 p-3 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded text-xs">{tx('Saved.')}</div>}
            <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm mb-4 overflow-hidden">
              <div className="p-4 border-b border-[#e2e8f0] dark:border-[#28374d] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#276fbf]" />
                <h2 className="text-xs font-normal tracking-wide text-slate-900 dark:text-white">{tx('ORGANIZATION PROFILE')}</h2>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-xs font-normal mb-1.5 text-slate-900 dark:text-white">{tx('ORGANIZATION NAME *')}</label>
                  <input tabIndex={-1} value={orgName} readOnly className="cursor-default select-none w-full border border-[#d8dee4] dark:border-[#28374d] bg-[#f8fafc] dark:bg-[#141d28] text-slate-900 dark:text-white rounded px-3 py-2 text-xs font-normal cursor-not-allowed"  onFocus={(e) => e.currentTarget.blur()} />
                  <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-2">{tx('Organization name is read-only. It cannot be changed after creation.')}</p>
                </div>

              </div>
            </div>
            <div className="mt-4 mb-4">
            {isDemoEmail(currentUserEmail) ? <p className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm p-4 text-xs text-slate-500 dark:text-slate-400">{tx('Two-factor authentication is disabled for the read-only demo account.')}</p> : currentUserEmail ? <TwoFactorSetup /> : null}
            </div>
            {msg && <div className={msgIsError ? "mb-4 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded text-xs" : "mb-4 p-3 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded text-xs"}>{msg}</div>}
            <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm">
              <div className="p-4 border-b border-[#e2e8f0] dark:border-[#28374d] flex items-center gap-2">
                <Users className="w-4 h-4 text-green-600" />
                <h2 className="text-xs font-normal tracking-wide text-slate-900 dark:text-white">{tx('TEAM & ACCESS CONTROL')}</h2>
              </div>
              <div className="p-4">
                {isOrgAdmin ? (
                  <>
                    <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mb-4">{tx('Invite or add registered users to this organization by email address.')}</p>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1">
                        <label className="block text-xs font-normal mb-1.5 text-slate-900 dark:text-white">{tx('ACCOUNT EMAIL')}</label>
                        <input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="teammate@company.com" className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white placeholder:text-slate-400 rounded px-3 py-2 text-xs font-normal" />
                      </div>
                      <div className="w-full sm:w-48">
                        <label className="block text-xs font-normal mb-1.5 text-slate-900 dark:text-white">{tx('ROLE')}</label>
                        <RoleDropdown value={inviteRole} onChange={setInviteRole}
  buttonClassName="w-full justify-between border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white rounded px-3 py-2"
  options={[
    { value: 'org_admin', label: tx('Org Admin') },
    { value: 'qa_manager', label: tx('Qa Manager') },
    { value: 'qa_engineer', label: tx('QA Engineer') },
    { value: 'developer', label: tx('Developer') },
    { value: 'viewer', label: tx('Viewer') },
  ]} />
                      </div>
                      <button onClick={invite} className="self-end bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal px-4 py-2 rounded-xl whitespace-nowrap lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal">{tx('Invite')}</button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mb-4">{tx('Only Org Admin can invite or manage members.')}{currentUserEmail ? ` ${tx('You are viewing as')} ${tx(labelFor(effectiveRole) || 'Member')}.` : tx('Checking your role...')}</p>
                )}

                <h3 className="text-xs font-normal tracking-wide text-slate-900 dark:text-white mt-6 mb-3">{tx('ACTIVE ORGANIZATION MEMBERS')}</h3>
                <div className="space-y-2">
                  {members.map((m, i) => {
                    const id = idOf(m);
                    const isYou = currentUserEmail
                      ? emailOf(m).toLowerCase() === currentUserEmail.toLowerCase()
                      : (currentUserId ? idOf(m) === currentUserId : false);
                    const busy = deactivatingId === id;
                    return (
                      <div key={id || i} className="flex flex-col gap-2 border border-[#e2e8f0] dark:border-[#28374d] rounded p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1"><p className="text-xs font-normal text-slate-900 dark:text-white truncate">{nameOf(m)}</p>{emailOf(m) !== '—' && <p className="text-xs font-normal text-slate-500 dark:text-slate-400 truncate">{emailOf(m)}</p>}</div>
                        <div className="flex items-center gap-2 flex-wrap sm:shrink-0">
                          {isYou || !isOrgAdmin ? (
                            <span className="inline-flex items-center px-3 py-1.5 rounded text-xs font-normal bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200">{tx(labelFor(m.role))}</span>
                          ) : (
                            <RoleDropdown value={m.role || ''} onChange={async (newRole) => {
                              const res = await fetch('/api/organizations/members', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: (m as any).user_id || id, organization_id: (m as any).organization_id || orgId, role: newRole }) });
                              const d = await res.json().catch(() => ({}));
                              if (!res.ok) { setMsg(d.error || tx('Could not change role.')); setMsgIsError(true); return; }
                              setMembers((cur) => cur.map((x) => (idOf(x) === id ? { ...x, role: newRole } : x)));
                              setMsg('Role updated.'); setMsgIsError(false);
                            }}
  preferUp={i >= 1} buttonClassName="px-3 py-1.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 border border-transparent"
  options={[
    { value: 'org_admin', label: tx('Org Admin') },
    { value: 'qa_manager', label: tx('Qa Manager') },
    { value: 'qa_engineer', label: tx('QA Engineer') },
    { value: 'developer', label: tx('Developer') },
    { value: 'viewer', label: tx('Viewer') },
  ]} />
                          )}
                          {isYou ? <span className="ml-auto text-xs font-normal text-[#667eea] dark:text-[#8ea2ff]">{tx('You')}</span> : (
                            isOrgAdmin ? <button onClick={() => setPendingDeactivate(m)} disabled={busy} className="ml-auto inline-flex items-center gap-1 shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white font-normal px-3 py-1.5 rounded-xl text-[0.8125rem] leading-5 tracking-normal">{busy ? tx('Deactivating...') : tx('Deactivate')}</button> : null
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {pendingDeactivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setPendingDeactivate(null)} role="dialog" aria-modal="true" aria-label={tx('Deactivate member?')}>
          <div className="w-full max-w-[calc(100vw-2rem)] max-w-sm bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-xl p-5 mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-3 flex-nowrap">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full font-normal bg-red-100 dark:bg-red-900/30 flex items-center justify-center"><AlertTriangle className="w-4 h-4 text-red-600" /></span>
                <h3 className="text-[0.8125rem] leading-5 tracking-normal font-semibold text-slate-900 dark:text-white">{tx('Deactivate member?')}</h3>
              </div>
 <button onClick={() => setPendingDeactivate(null)} className="text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs font-normal text-slate-600 dark:text-slate-300 leading-relaxed">
              {tx('Deactivate')} <span className="text-slate-900 dark:text-white">{nameOf(pendingDeactivate)}</span> ({emailOf(pendingDeactivate)})? {tx('They will lose access to this organization.')}
            </p>
            <div className="flex flex-col sm:flex-row justify-end gap-2 mt-5">
 <button onClick={() => setPendingDeactivate(null)} className="order-2 sm:order-2 px-3 py-2.5 rounded-xl border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-700 dark:text-slate-200 font-normal min-h-[2.75rem] text-[0.8125rem] leading-5 tracking-normal">{tx('Cancel')}</button>
       <button onClick={confirmDeactivate} className="order-1 sm:order-1 px-3 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-normal min-h-[2.75rem]  text-[0.8125rem] leading-5 tracking-normal">{tx('Deactivate')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
