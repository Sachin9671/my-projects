import React from 'react';
import { FaStar } from 'react-icons/fa';

export default function StarRating({ rating = 4.5, reviewCount, compact = false }) {
  const num = Number(rating) || 0;
  const badgeColor =
    num >= 4.5
      ? 'bg-emerald-600 text-white'
      : num >= 4.0
        ? 'bg-teal-600 text-white'
        : 'bg-amber-500 text-white';

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-bold ${badgeColor}`}>
        <FaStar className="h-3 w-3" />
        {num.toFixed(1)}
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-bold ${badgeColor}`}>
        <FaStar className="h-3 w-3" />
        {num.toFixed(1)}
      </span>
      {typeof reviewCount === 'number' && (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          ({reviewCount} reviews)
        </span>
      )}
    </div>
  );
}
