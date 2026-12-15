import React from 'react';

export function BusCardSkeleton() {
  return (
    <div className="card p-5 animate-pulse space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-5 w-44 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-32 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-6 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="grid grid-cols-3 gap-4 pt-2">
        <div className="space-y-1.5">
          <div className="h-6 w-16 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-20 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="flex flex-col items-center justify-center space-y-1.5">
          <div className="h-3 w-16 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-0.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="flex flex-col items-end space-y-1.5">
          <div className="h-6 w-16 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-20 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex gap-2">
          <div className="h-6 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-10 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 4 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <BusCardSkeleton key={idx} />
      ))}
    </div>
  );
}
