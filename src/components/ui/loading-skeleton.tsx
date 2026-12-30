'use client';

import { cn } from '@/lib/utils';

/* =========================================================================
   Shared loading skeletons
   Respects prefers-reduced-motion via CSS.
   ========================================================================= */

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-lg bg-[var(--app-surface-3)]',
        'motion-safe:animate-pulse',
        'motion-reduce:opacity-60',
        className,
      )}
    />
  );
}

/* Dashboard stat card skeleton — matches the shape of qmp-stat-card */
export function StatCardSkeleton() {
  return (
    <div className="qmp-stat-card" aria-busy="true" aria-label="Loading stat card">
      <div className="qmp-stat-head">
        <SkeletonBlock className="h-4 w-20" />
        <SkeletonBlock className="h-4 w-4 rounded" />
      </div>
      <SkeletonBlock className="h-8 w-16 mt-2" />
      <SkeletonBlock className="h-3 w-40 mt-2" />
      <SkeletonBlock className="h-3 w-32 mt-1" />
      <SkeletonBlock className="h-1.5 w-full mt-3 rounded-full" />
      <SkeletonBlock className="h-3 w-28 mt-3" />
    </div>
  );
}

/* Page header skeleton (icon + title + subtitle) */
export function PageHeaderSkeleton() {
  return (
    <div className="flex items-center gap-2.5 mb-6" aria-busy="true" aria-label="Loading page header">
      <SkeletonBlock className="w-9 h-9 rounded-xl shrink-0" />
      <div className="min-w-0 flex-1">
        <SkeletonBlock className="h-5 w-40" />
        <SkeletonBlock className="h-3.5 w-64 mt-1.5" />
      </div>
    </div>
  );
}

/* Table / list row skeleton */
export function TableRowSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--app-border)]" aria-hidden="true">
      {Array.from({ length: columns }).map((_, i) => (
        <SkeletonBlock
          key={i}
          className={cn('h-4', i === 0 ? 'w-1/3' : i === columns - 1 ? 'w-16 ml-auto' : 'w-1/6')}
        />
      ))}
    </div>
  );
}

/* Full page skeleton: header + stat cards + table */
export function ListPageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="qmp-app min-h-screen" aria-busy="true" role="status" aria-label="Loading page">
      <PageHeaderSkeleton />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
      <div className="qmp-card p-0 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--app-border)] bg-[var(--app-surface-2)]">
          <SkeletonBlock className="h-4 w-1/4" />
          <SkeletonBlock className="h-4 w-1/6" />
          <SkeletonBlock className="h-4 w-1/6" />
          <SkeletonBlock className="h-4 w-16 ml-auto" />
        </div>
        {Array.from({ length: rows }).map((_, i) => (
          <TableRowSkeleton key={i} />
        ))}
      </div>
      <span className="sr-only">Loading content, please wait.</span>
    </div>
  );
}

/* Dashboard skeleton */
export function DashboardSkeleton() {
  return (
    <div aria-busy="true" role="status" aria-label="Loading dashboard">
      <PageHeaderSkeleton />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="qmp-card p-5 lg:col-span-2">
          <SkeletonBlock className="h-5 w-28" />
          <div className="mt-4 space-y-2.5">
            <SkeletonBlock className="h-9 w-full rounded-lg" />
            <SkeletonBlock className="h-9 w-full rounded-lg" />
            <SkeletonBlock className="h-9 w-full rounded-lg" />
          </div>
        </div>
        <div className="qmp-card p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-5 w-32" />
            <SkeletonBlock className="h-4 w-4 rounded" />
          </div>
          <div className="mt-4 space-y-3">
            <SkeletonBlock className="h-12 w-full rounded-lg" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading dashboard, please wait.</span>
    </div>
  );
}
