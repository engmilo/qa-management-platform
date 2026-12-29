'use client';
import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Building2, History} from 'lucide-react';

type AuditRow = { id: string; action: string; entity_type: string; entity_name: string | null; user_email: string | null; created_at: string; details: Record<string, unknown> | null; };

function actorLabel(email: string | null | undefined): string {
  if (!email) return '—';
  if (email.startsWith('sandbox+') || email.endsWith('@anonmilo.org')) return 'Sandbox User';
  return email;
}

function labelFor(action: string): string {
  // Test Suites - already logged today
  if (action === 'test_suite.move_to_trash') return 'Moved to Trash';
  if (action === 'test_suite.restore') return 'Restored from Trash';
  if (action === 'test_suite.delete_forever') return 'Deleted forever';
  if (action === 'test_suite.create') return 'Created';
  if (action === 'test_suite.update') return 'Updated';
  // Projects, Test Cases, Defects, Test Runs, Requirements - logged after backend helper is added
  if (action.endsWith('.create')) return 'Created';
  if (action.endsWith('.update')) return 'Updated';
  if (action.endsWith('.move_to_trash')) return 'Moved to Trash';
  if (action.endsWith('.restore')) return 'Restored from Trash';
  if (action.endsWith('.delete_forever')) return 'Deleted forever';
  // Milestones / Releases backend uses delete_permanent, same meaning as delete_forever
  if (action.endsWith('.delete_permanent')) return 'Deleted forever';
  if (action.endsWith('.delete')) return 'Deleted';
  return action;
}

function typeLabel(entityType: string): string {
  if (entityType === 'test_suite') return 'Test Suite';
  if (entityType === 'project') return 'Project';
  if (entityType === 'test_case') return 'Test Case';
  if (entityType === 'defect') return 'Defect';
  if (entityType === 'test_run') return 'Test Run';
  if (entityType === 'requirement') return 'Requirement';
  if (entityType === 'milestone') return 'Milestone';
  if (entityType === 'test_plan') return 'Test Plan';
  if (!entityType) return '—';
  return entityType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AuditLogPage() {
  const { tx, locale } = useTranslation();
  const [logs, setLogs] = useState<AuditRow[]>([]);

  const [filterAction, setFilterAction] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterBy, setFilterBy] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/audit-logs', { cache: 'no-store' }).then((r) => r.json()).then((d) => {
      if (Array.isArray(d?.logs)) setLogs(d.logs as AuditRow[]);
      else if (d?.error) setError(String(d.error));
    }).catch(() => setError('Could not load audit log.')).finally(() => setLoading(false));
  }, []);
  const isNoOrg = error.toLowerCase().includes('no organization');
  // Audit Log filters - Action + Type + Search (frontend)
  const getFilterAction = (a: string) => {
    const s = (a || '').toLowerCase();
    if (s.includes('delete_permanent') || s.includes('delete-forever')) return 'deleted_forever';
    if (s.includes('restore')) return 'restored';
    if (s.includes('move_to_trash') || s.includes('moved_to_trash') || s === 'trash') return 'moved_to_trash';
    if (s.endsWith('.delete') || s === 'delete' || s.endsWith('.deleted')) return 'deleted';
    if (s.includes('create')) return 'created';
    if (s.includes('update') || s.includes('edit')) return 'updated';
    return s;
  };
  const distinctUsers = Array.from(new Set((logs ?? []).map((log: any) => (log as any).userEmail ?? (log as any).user_email ?? (log as any).by ?? (log as any).userName ?? '').filter(Boolean))).sort();
  const filtered = (logs ?? []).filter((log: any) => {
    const actionKey = getFilterAction(log.action ?? log.actionType ?? '');
    if (filterAction !== 'all' && actionKey !== filterAction) return false;
    const __rawType = (log as any).entity_type ?? (log as any).entityType ?? (log as any).type ?? (log as any).resource_type ?? (log as any).resourceType ?? (log as any).category ?? (typeof (log as any).action === 'string' ? String((log as any).action).split('.')[0] : '');
    const __norm = (v: any) => String(v ?? '').toLowerCase().trim().replace(/[\s-]+/g, '_').replace(/s$/, '');
    const typeVal = __norm(__rawType);
    const typeFilterNorm = __norm(filterType);
    if (filterType !== 'all' && typeVal !== typeFilterNorm) return false;
    const byVal = (log as any).userEmail ?? (log as any).user_email ?? (log as any).by ?? (log as any).userName ?? '';
    if (filterBy !== 'all' && byVal !== filterBy) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = String((log as any).entity_name ?? (log as any).entityName ?? (log as any).item ?? (log as any).name ?? (log as any).title ?? '').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const hasFilter = filterAction !== 'all' || filterType !== 'all' || filterBy !== 'all' || search.trim() !== '';

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none pb-48">
            <div className="mb-4">
              <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <History className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight m-0">{tx('Audit Log')}</h1>
              <p className="text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Track activity across your workspace — newest first')}</p>
              </div>
            </div>
            </div>
            <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md overflow-visible">
              <div className="p-6">
                {isNoOrg ? (
                  <div className="text-center py-8">
                    <div className="mx-auto w-11 h-11 rounded-full bg-[#eef2ff] dark:bg-[#667eea]/20 flex items-center justify-center mb-3">
                      <Building2 className="w-5 h-5 text-[#667eea] dark:text-[#8ea2ff]" />
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{tx('Create your organization to start')}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">{tx('An organization is your workspace. It isolates your projects, repositories, test runs, defects, and team members from other users. Each organization has its own projects, its own members, and its own settings. Create one with any name, then return to your first project.')}</p>
                    <p className="text-xs font-medium text-[#667eea] dark:text-[#a5b4fc] mt-3">{tx('Use the Create Organization button in the top right header to create your organization.')}</p>
                  </div>
                ) : (
                  <>
                    {error && (<div className="p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded">{tx(error)}</div>)}
                    {loading ? (<p className="text-xs text-slate-500">{tx('Loading…')}</p>) : logs.length === 0 ? (<p className="text-xs text-slate-500">{tx('No audit entries yet. Create a project, a test case, a defect, or move a suite to Trash to create the first entry.')}</p>) : (
                      <>
                        <div className="flex flex-wrap gap-2 items-center mt-4"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Filter by Item...')} className="flex-1 min-w-[11.25rem] bg-white dark:bg-[#101622] text-slate-900 dark:text-white placeholder:text-slate-400 border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-1.5 text-xs font-normal" /><select value={filterAction} onChange={(e) => setFilterAction(e.target.value)} className="compact-select bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 text-xs font-normal"><option value="all">{tx('All Actions')}</option><option value="created">{tx('Created')}</option><option value="deleted">{tx('Deleted')}</option><option value="deleted_forever">{tx('Deleted forever')}</option><option value="moved_to_trash">{tx('Moved to Trash')}</option><option value="restored">{tx('Restored from Trash')}</option><option value="updated">{tx('Updated')}</option></select><select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="compact-select bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 text-xs font-normal"><option value="all">{tx('All Types')}</option><option value="project">{tx('Project')}</option><option value="requirement">{tx('Requirement')}</option><option value="test_plan">{tx('Test Plan')}</option><option value="test_suite">{tx('Test Suite')}</option><option value="test_case">{tx('Test Case')}</option><option value="test_run">{tx('Test Run')}</option><option value="defect">{tx('Defect')}</option><option value="milestone">{tx('Milestone')}</option></select>
        <select value={filterBy} onChange={(e) => setFilterBy(e.target.value)} className="compact-select bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 text-xs font-normal">
          <option value="all">{tx('All Users')}</option>
          {distinctUsers.map((u: string) => (<option key={u} value={u}>{tx(actorLabel(u))}</option>))}
        </select>{hasFilter && <button onClick={() => { setFilterAction('all'); setFilterType('all'); setSearch(''); setFilterBy('all'); }} className="text-xs font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded-xl px-3 py-1.5">{tx('Clear')}</button>}</div>
      <div className="overflow-x-auto mt-4"><table className="min-w-[40rem] w-full text-xs">
                          <thead><tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-700"><th className="py-2 pr-4 font-medium">{tx('Date')}</th><th className="py-2 pr-4 font-medium">{tx('Action')}</th><th className="py-2 pr-4 font-medium">{tx('Type')}</th><th className="py-2 pr-4 font-medium">{tx('Item')}</th><th className="py-2 pr-4 font-medium">{tx('By')}</th></tr></thead>
                          <tbody>{filtered.map((row) => (<tr key={row.id} className="border-b border-slate-100 dark:border-slate-800"><td className="py-2 pr-4 whitespace-nowrap">{new Date(row.created_at).toLocaleString(locale === 'fi' ? 'fi-FI' : 'en-US')}</td><td className="py-2 pr-4">{tx(labelFor(row.action))}</td><td className="py-2 pr-4">{tx(typeLabel(row.entity_type))}</td><td className="py-2 pr-4">{row.entity_name ?? '—'}</td><td className="py-2 pr-4">{tx(actorLabel(row.user_email))}</td></tr>))}</tbody>
                        </table></div>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}