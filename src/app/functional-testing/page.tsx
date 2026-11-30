'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import {
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  PlayCircle,
  ChevronRight,
  Filter,
  Play,
  Square,
  RefreshCw,
  Trash2,
  AlertCircle,
  Plus,
  Search,
  Eye,
  Edit,
} from 'lucide-react';

interface FunctionalTest {
  id: string;
  name: string;
  status: string;
  time: string;
  suite: string;
  testCaseId: string;
  latestExecution?: {
    status: string;
    runName: string;
    executedAt: string;
  } | null;
}

export default function FunctionalTestingPage() {
  const [tests, setTests] = useState<FunctionalTest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSuite, setSelectedSuite] = useState<string>('All Suites');
  const [selectedStatus, setSelectedStatus] = useState<string>('All Status');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'General',
    priority: 'medium',
    testType: 'functional',
  });

  const fetchTests = useCallback(async () => {
    try {
      const res = await fetch('/api/functional-tests?projectId=current', { cache: 'no-store' });
      const data = await res.json();
      if (data.functionalTests) setTests(data.functionalTests);
    } catch (e) {
      console.error('Failed to fetch tests:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  const suites = ['All Suites', ...Array.from(new Set(tests.map(t => t.suite).filter(Boolean)))];
  const statuses = ['All Status', 'Passed', 'Failed', 'Blocked', 'Not Run', 'Running'];

  const filteredTests = tests.filter(test => {
    const matchesSuite = selectedSuite === 'All Suites' || test.suite === selectedSuite;
    const matchesStatus = selectedStatus === 'All Status' || test.status === selectedStatus;
    const matchesSearch = test.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          test.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSuite && matchesStatus && matchesSearch;
  });

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/functional-tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: 'current',
          name: formData.name,
          description: formData.description,
          category: formData.category,
          priority: formData.priority,
          testType: formData.testType,
        }),
      });
      const data = await res.json();
      if (data.functionalTest) {
        fetchTests();
        setShowCreateModal(false);
        setFormData({ name: '', description: '', category: 'General', priority: 'medium', testType: 'functional' });
      }
    } catch (err) {
      console.error('Failed to create test:', err);
    }
  };

  const handleRunTest = async () => {
    setIsRunning(true);
    // Simulate running tests
    setTimeout(() => {
      setIsRunning(false);
      fetchTests();
    }, 3000);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Passed': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'Failed': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'Blocked': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'Running': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400';
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Zap className="w-6 h-6 text-amber-500" />
                Functional Testing
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Verify business logic, user flows, and application integrity.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-lg shadow-indigo-500/20 transition-all"
              >
                <Plus className="w-4 h-4" /> New Test Case
              </button>
              <button
                onClick={handleRunTest}
                disabled={isRunning}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50"
              >
                {isRunning ? (
                  <>
                    <Square className="w-4 h-4 fill-current animate-spin" /> Running...
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4 fill-current" /> Run Selected
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Filter Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4 flex items-center gap-2">
                  <Filter className="w-4 h-4" /> Filters
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">Suite</label>
                    <select
                      value={selectedSuite}
                      onChange={e => setSelectedSuite(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {suites.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">Status</label>
                    <select
                      value={selectedStatus}
                      onChange={e => setSelectedStatus(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">Search</label>
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search tests..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Test List */}
            <div className="lg:col-span-3">
              <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Test Cases ({filteredTests.length})
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      {tests.filter(t => t.status === 'Passed').length} Passed
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500"></span>
                      {tests.filter(t => t.status === 'Failed').length} Failed
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      {tests.filter(t => t.status === 'Blocked').length} Blocked
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                      {tests.filter(t => t.status === 'Not Run').length} Not Run
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-[10px] uppercase font-bold text-slate-500 bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                      <tr>
                        <th className="px-6 py-4">Test ID</th>
                        <th className="px-6 py-4">Test Name</th>
                        <th className="px-6 py-4">Suite</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Duration</th>
                        <th className="px-6 py-4">Last Run</th>
                        <th className="px-6 py-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {filteredTests.map(test => (
                        <tr key={test.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-6 py-4 font-mono text-xs text-slate-500">{test.id}</td>
                          <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white truncate max-w-[300px]">{test.name}</td>
                          <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{test.suite}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${getStatusColor(test.status)}`}>
                              {test.status === 'Passed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                              {test.status === 'Failed' && <XCircle className="w-3.5 h-3.5" />}
                              {test.status === 'Blocked' && <AlertCircle className="w-3.5 h-3.5" />}
                              {test.status === 'Running' && <Play className="w-3.5 h-3.5 animate-spin" />}
                              {test.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-500 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" /> {test.time}
                          </td>
                          <td className="px-6 py-4 text-slate-500">
                            {test.latestExecution ? (
                              <div className="text-xs">
                                <p className="font-medium">{test.latestExecution.runName}</p>
                                <p className="text-slate-400">{new Date(test.latestExecution.executedAt).toLocaleString()}</p>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Never run</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-1">
                              <button className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="View Details">
                                <Eye className="w-4 h-4" />
                              </button>
                              <button className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Edit">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" title="Run">
                                <Play className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredTests.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                            <Filter className="w-10 h-10 mx-auto mb-3 opacity-30" />
                            <p className="text-sm">No test cases match your filters</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Create Test Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
              <div className="bg-white dark:bg-slate-800/50 rounded-xl p-6 w-full max-w-md mx-4 shadow-xl">
                <h3 className="text-lg font-bold mb-4">Create Functional Test Case</h3>
                <form onSubmit={handleCreateTest} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Test Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      rows={2}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Category</label>
                      <select
                        value={formData.category}
                        onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
                        className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="General">General</option>
                        <option value="Auth">Authentication</option>
                        <option value="Shopping">Shopping</option>
                        <option value="Checkout">Checkout</option>
                        <option value="Settings">Settings</option>
                        <option value="API">API</option>
                        <option value="UI">UI</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Priority</label>
                      <select
                        value={formData.priority}
                        onChange={e => setFormData(prev => ({ ...prev, priority: e.target.value }))}
                        className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Test Type</label>
                    <select
                      value={formData.testType}
                      onChange={e => setFormData(prev => ({ ...prev, testType: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="functional">Functional</option>
                      <option value="regression">Regression</option>
                      <option value="integration">Integration</option>
                      <option value="system">System</option>
                      <option value="smoke">Smoke</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => { setShowCreateModal(false); setFormData({ name: '', description: '', category: 'General', priority: 'medium', testType: 'functional' }); }}
                      className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                    >
                      Create Test Case
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function getStatusColor(status: string) {
  switch (status) {
    case 'Passed': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
    case 'Failed': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    case 'Blocked': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
    case 'Running': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400';
  }
}