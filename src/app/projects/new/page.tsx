'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRequireWrite } from '@/lib/use-require-write';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { inputCls, FormField, FormSelect } from '@/components/ui/form-fields';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

type Org = { id: string; name: string };

// Same normalize as your working Projects page — unchanged
type RawRecord = Record<string, unknown>;

function normalizeOrgs(data: unknown): Org[] {
  const obj = data as { organizations?: unknown; data?: unknown; orgs?: unknown } | null;
  const rawList: RawRecord[] = Array.isArray(data)
    ? (data as RawRecord[])
    : Array.isArray(obj?.organizations)
      ? (obj.organizations as RawRecord[])
      : Array.isArray(obj?.data)
        ? (obj.data as RawRecord[])
        : Array.isArray(obj?.orgs)
          ? (obj.orgs as RawRecord[])
          : [];
  return rawList
    .map((raw: RawRecord) => {
      const org = raw.organization as { id?: unknown; name?: unknown } | undefined;
      const orgs = raw.organizations as { name?: unknown } | undefined;
      return {
        id: String(raw.id ?? raw.organization_id ?? raw.org_id ?? org?.id ?? ''),
        name: String(
          raw.name ??
          raw.organization_name ??
          raw.title ??
          raw.label ??
          org?.name ??
          orgs?.name ??
          'Organization'
        ),
      };
    })
    .filter((o) => o.id && o.name);
}

function NewProjectPageForm() {
  const { tx } = useTranslation();
  const router = useRouter();
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [orgId, setOrgId] = useState('');
  const [key, setKey] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [isViewer, setIsViewer] = useState(false);

  useEffect(() => {
    fetch('/api/organizations', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        const rawList = Array.isArray(data?.organizations) ? data.organizations : [];
        setIsViewer(rawList[0]?.role === 'viewer');
        const list = normalizeOrgs(data);
        if (list.length > 0) {
          setOrgs(list);
          setOrgId(list[0].id);
        }
      })
      .catch(() => {
        setOrgs([]);
        setOrgId('');
        setError('Could not load organizations. Please reload and try again.');
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!key.trim()) { setError('Project Identifier Key is required.'); return; }
    if (!name.trim()) { setError('Project Name is required.'); return; }
    if (!orgId) { setError('Organization is required. Please reload and pick your organization again.'); return; }
    setSaving(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: orgId,
          organization_id: orgId,
          key: key.trim().toUpperCase(),
          name: name.trim(),
          description: description.trim(),
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || 'Could not create project.');
      sessionStorage.setItem('projectSaved', '1');
      router.push('/projects');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create project.');
    } finally {
      setSaving(false);
    }
  };

  if (isViewer) {
    return (
      <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto p-6">
            <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-6">
              <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">{tx('Read-only demo')}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{tx('Viewers cannot create projects. Explore the existing project, test cases, runs, and defects instead.')}</p>
              <Link href="/projects" className="inline-flex mt-4 text-[#276fbf] dark:text-[#4da3ff] hover:underline text-sm">{tx('Back to Projects')}</Link>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-2 text-xs mb-4">
              <Link href="/projects" className="text-[#276fbf] dark:text-[#4da3ff] hover:underline">{tx('← Back to Projects')}</Link>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md overflow-hidden">
                <div className="px-6 py-4 dark:border-[#28374d] border-b border-[#e2e8f0] dark:border-[#28374d]">
                  <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Add New Project')}</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">{tx('Create a repository for your test suites, runs, and cases')}</p>
                </div>

                <div className="p-6 space-y-4">
                  {error && (
                    <div className="p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded">{tx(error)}</div>
                  )}

                  <FormSelect
                    label={tx('ORGANIZATION *')}
                    value={orgId}
                    onChange={setOrgId}
                    options={orgs.map((o) => ({ value: o.id, label: o.name }))}
                  />

                  <FormField label={tx('PROJECT IDENTIFIER KEY *')}>
                    <input value={key} onChange={(e) => setKey(e.target.value)} placeholder={tx('e.g. MBA, CRM, WEB')} className={inputCls} />
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Short uppercase prefix for test case numbers (e.g. MBA-C1, MBA-C2)</p>
                  </FormField>

                  <FormField label={tx('PROJECT NAME *')}>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tx('e.g. Mobile Banking App v2')} className={inputCls} />
                  </FormField>

                  <FormField label={tx('ANNOUNCEMENT / DESCRIPTION')}>
                    <AutoGrowTextarea value={description} onChange={(e) => setDescription(e.target.value)} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={4} placeholder={tx('Brief overview of project scope, test environment, and goals')} className={`${inputCls} resize-none overflow-hidden`} />
                  </FormField>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button type="submit" disabled={saving} className="qmp-btn qmp-btn-primary flex-1">{saving ? tx('Adding...') : tx('Add Project')}</button>
                <Link href="/projects" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function NewProjectPage() {
  const { blocked } = useRequireWrite('/projects');
  if (blocked) return null;
  return <NewProjectPageForm />;
}
