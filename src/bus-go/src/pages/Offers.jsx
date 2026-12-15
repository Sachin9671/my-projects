import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCopy, FiTag, FiClock, FiArrowRight } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils';

export default function Offers() {
  const { offers, toast } = useApp();
  const [category, setCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(offers.map((o) => o.category)))];
  const visibleOffers =
    category === 'All' ? offers : offers.filter((o) => o.category === category);

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Promo code ${code} copied to clipboard!`);
    } catch {
      toast.info(`Apply code ${code} at checkout!`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Savings &amp; Coupons
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            BusGo Offers &amp; Promo Codes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Copy any promo code below and apply it during Step 2 (Booking Summary) at checkout.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                category === cat
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visibleOffers.map((offer) => (
          <div key={offer.id} className="card overflow-hidden flex flex-col justify-between">
            <div>
              <div className={`bg-gradient-to-r ${offer.color} p-5 text-white`}>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold">
                    {offer.category}
                  </span>
                  <FiTag className="h-5 w-5 opacity-80" />
                </div>
                <h2 className="mt-3 text-xl font-extrabold">{offer.title}</h2>
              </div>

              <div className="p-5 space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">{offer.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>Min Fare: <strong>{formatCurrency(offer.minAmount)}</strong></span>
                  {offer.maxDiscount && (
                    <span>Max Discount: <strong>{formatCurrency(offer.maxDiscount)}</strong></span>
                  )}
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <FiClock className="h-3.5 w-3.5" /> Valid till {offer.validTill}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 p-4 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/40">
              <div className="flex items-center gap-2 rounded-xl border border-dashed border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30 px-3 py-1.5">
                <code className="font-mono text-sm font-extrabold text-rose-600">{offer.code}</code>
                <button
                  type="button"
                  onClick={() => handleCopy(offer.code)}
                  title="Copy promo code"
                  className="text-rose-600 hover:text-rose-700"
                >
                  <FiCopy className="h-4 w-4" />
                </button>
              </div>

              <Link to="/search" className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline">
                Book Now <FiArrowRight />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
