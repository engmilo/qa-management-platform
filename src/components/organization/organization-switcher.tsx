'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface Organization {
  id: string;
  name: string;
  slug: string;
  role: string;
}

export function OrganizationSwitcher() {
  const [isOpen, setIsOpen] = useState(false);

  const organizations: Organization[] = [
    { id: '1', name: 'Acme QA Labs', slug: 'acme-qa', role: 'org_admin' },
    { id: '2', name: 'Beta Testing Co', slug: 'beta-testing', role: 'qa_manager' },
  ];

  return (
    <div className="relative">
      <Button variant="secondary" size="sm">
        <span>Acme QA Labs</span>
        <span className="text-xs text-slate-500 dark:text-slate-300">▼</span>
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#182232] border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg z-50">
          <div className="p-2">
            {organizations.map((org) => (
              <Link
                key={org.id}
                href={`/organizations/${org.id}`}
                className="block px-4 py-2 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
                onClick={() => setIsOpen(false)}
              >
                <div className="text-sm font-medium text-foreground">{org.name}</div>
                <div className="text-xs text-muted-foreground capitalize">{org.role.replace('_', ' ')}</div>
              </Link>
            ))}
            <hr className="my-2 border-slate-100 dark:border-slate-700/50" />
            <Link
              href="/organizations/new"
              className="block px-4 py-2 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
              onClick={() => setIsOpen(false)}
            >
              + Create New Organization
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
