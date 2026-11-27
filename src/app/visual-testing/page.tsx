'use client';

import React from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import {
  Eye,
  Layout,
  Maximize2,
  Camera
} from 'lucide-react';

export default function VisualTestingPage() {
  const screenshots = [
    { name: 'Dashboard Home', status: 'Approved', diff: '0.0%' },
    { name: 'Login Page', status: 'Changes Detected', diff: '2.4%' },
    { name: 'Checkout Process', status: 'Approved', diff: '0.1%' },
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
                <Eye className="w-7 h-7 text-pink-500" />
                Visual Testing
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                Detect layout regressions, rendering bugs, and style inconsistencies.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {screenshots.map((s, i) => (
              <div key={i} className="bg-white dark:bg-[#182232] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm group hover:shadow-md transition-shadow">
                <div className="h-48 bg-slate-100 dark:bg-[#0b111a] relative flex items-center justify-center">
                  <Camera className="w-12 h-12 text-slate-300 dark:text-slate-700 opacity-50" />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Maximize2 className="w-8 h-8 text-white" />
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{s.name}</h3>
                  <p className={`text-[10px] font-bold uppercase tracking-wider mt-2 ${s.status === 'Approved' ? 'text-emerald-500' : 'text-amber-500'}`}>{s.status}</p>
                  <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-mono text-slate-500">{s.diff}</span>
                    <button className="text-sm text-indigo-500 font-semibold hover:underline">Review</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}