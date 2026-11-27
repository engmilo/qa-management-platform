'use client';

import React from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import {
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  PlayCircle,
  ChevronRight,
  Filter
} from 'lucide-react';

export default function FunctionalTestingPage() {
  const tests = [
    { id: 'FT-001', name: 'User Login Authentication', status: 'Passed', time: '1.2s', suite: 'Auth' },
    { id: 'FT-002', name: 'Add to Cart Persistence', status: 'Passed', time: '0.8s', suite: 'Shopping' },
    { id: 'FT-003', name: 'Payment Gateway Validation', status: 'Failed', time: '5.4s', suite: 'Checkout' },
    { id: 'FT-004', name: 'Password Reset Flow', status: 'Passed', time: '2.1s', suite: 'Auth' },
  ];

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#0b111a] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-8">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
                <Zap className="w-7 h-7 text-amber-500" />
                Functional Testing
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                Verify business logic, user flows, and application integrity.
              </p>
            </div>
            <button className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-500/20 transition-all">
              <PlayCircle className="w-4 h-4 fill-current" /> Run Selected
            </button>
          </div>

          <div className="bg-white dark:bg-[#182232] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] uppercase font-bold text-slate-400 bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Test ID</th>
                  <th className="px-6 py-4">Test Name</th>
                  <th className="px-6 py-4">Suite</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Duration</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {tests.map(test => (
                  <tr key={test.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">{test.id}</td>
                    <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{test.name}</td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{test.suite}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                        test.status === 'Passed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                      }`}>
                        {test.status === 'Passed' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        {test.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> {test.time}
                    </td>
                    <td className="px-6 py-4">
                      <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
}