import React from 'react';
import { FiFilter, FiRotateCcw } from 'react-icons/fi';
import { formatCurrency } from '../../utils';

const BUS_TYPES = [
  'AC Sleeper',
  'Sleeper',
  'Volvo Multi-Axle',
  'AC Seater',
  'Non-AC Sleeper',
];

const TIME_SLOTS = [
  { id: 'morning', label: 'Morning', sub: '06:00 – 12:00' },
  { id: 'afternoon', label: 'Afternoon', sub: '12:00 – 17:00' },
  { id: 'evening', label: 'Evening', sub: '17:00 – 21:00' },
  { id: 'night', label: 'Night', sub: '21:00 – 06:00' },
];

const AMENITY_OPTIONS = [
  'WiFi',
  'Charging Point',
  'Water Bottle',
  'Blanket',
  'CCTV',
  'GPS Tracking',
  'Washroom',
  'Snacks',
  'AC',
  'Non-AC',
  'Live Location',
];

export default function FilterPanel({ filters, setFilters, resetFilters, activeFilterCount }) {
  const toggleArrayValue = (key, value) => {
    setFilters((prev) => {
      const exists = prev[key].includes(value);
      return {
        ...prev,
        [key]: exists ? prev[key].filter((v) => v !== value) : [...prev[key], value],
      };
    });
  };

  return (
    <aside className="card p-5 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <FiFilter className="h-4 w-4 text-rose-600" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Filters</h3>
          {activeFilterCount > 0 && (
            <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              {activeFilterCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
        >
          <FiRotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      {/* Max Price Slider */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Max Price
          </span>
          <span className="text-sm font-bold text-rose-600">{formatCurrency(filters.maxPrice)}</span>
        </div>
        <input
          type="range"
          min={350}
          max={2500}
          step={50}
          value={filters.maxPrice}
          onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: Number(e.target.value) }))}
          className="w-full accent-rose-600 cursor-pointer"
        />
        <div className="mt-1 flex justify-between text-[11px] text-slate-400">
          <span>Rs. 350</span>
          <span>Rs. 2,500</span>
        </div>
      </div>

      {/* Bus Type */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Bus Type
        </h4>
        <div className="space-y-2">
          {BUS_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2.5 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={filters.busTypes.includes(type)}
                onChange={() => toggleArrayValue('busTypes', type)}
                className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span className="text-slate-700 dark:text-slate-300">{type}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Departure Time */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Departure Time
        </h4>
        <div className="grid grid-cols-2 gap-2">
          {TIME_SLOTS.map((slot) => {
            const active = filters.departureSlots.includes(slot.id);
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => toggleArrayValue('departureSlots', slot.id)}
                className={`rounded-xl border px-2.5 py-2 text-left transition-all ${
                  active
                    ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <p className="text-xs font-bold">{slot.label}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">{slot.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimum Rating */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Minimum Rating
        </h4>
        <div className="flex flex-wrap gap-2">
          {[0, 3.5, 4.0, 4.5].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, minRating: r }))}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                filters.minRating === r
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {r === 0 ? 'All' : `${r}★ & up`}
            </button>
          ))}
        </div>
      </div>

      {/* Amenities */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Amenities
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {AMENITY_OPTIONS.map((amenity) => {
            const active = filters.amenities.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => toggleArrayValue('amenities', amenity)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                  active
                    ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {amenity}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
