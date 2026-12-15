import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMapPin, FiCalendar, FiUsers, FiSearch, FiRepeat } from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { CITIES } from '../../data';
import { getTodayISO } from '../../utils';

export default function SearchForm({
  initialSource = 'Delhi',
  initialDestination = 'Ludhiana',
  initialDate = getTodayISO(),
  initialPassengers = 1,
  onSearch,
  compact = false,
}) {
  const navigate = useNavigate();
  const { buses, toast } = useApp();

  const [source, setSource] = useState(initialSource);
  const [destination, setDestination] = useState(initialDestination);
  const [date, setDate] = useState(initialDate || getTodayISO());
  const [passengers, setPassengers] = useState(Number(initialPassengers) || 1);

  const [activeField, setActiveField] = useState(null);
  const formRef = useRef(null);

  useEffect(() => {
    setSource(initialSource);
    setDestination(initialDestination);
    setDate(initialDate || getTodayISO());
    setPassengers(Number(initialPassengers) || 1);
  }, [initialSource, initialDestination, initialDate, initialPassengers]);

  useEffect(() => {
    const closeDropdown = (e) => {
      if (formRef.current && !formRef.current.contains(e.target)) {
        setActiveField(null);
      }
    };
    document.addEventListener('mousedown', closeDropdown);
    return () => document.removeEventListener('mousedown', closeDropdown);
  }, []);

  const allCities = Array.from(
    new Set([
      ...CITIES,
      ...buses.flatMap((b) => [b.source, b.destination].filter(Boolean)),
    ])
  ).sort();

  const filterCities = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) return allCities.slice(0, 8);
    return allCities.filter((c) => c.toLowerCase().includes(q)).slice(0, 8);
  };

  const handleSwap = () => {
    setSource(destination);
    setDestination(source);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!source.trim() || !destination.trim()) {
      toast.warning('Please enter both source and destination cities.');
      return;
    }
    if (source.trim().toLowerCase() === destination.trim().toLowerCase()) {
      toast.warning('Source and destination cities cannot be the same.');
      return;
    }
    setActiveField(null);

    if (onSearch) {
      onSearch({ source: source.trim(), destination: destination.trim(), date, passengers });
    } else {
      const params = new URLSearchParams({
        source: source.trim(),
        destination: destination.trim(),
        date,
        passengers: String(passengers),
      });
      navigate(`/search?${params.toString()}`);
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className={`relative z-30 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
        {/* Source */}
        <div className="relative md:col-span-3">
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            From City
          </label>
          <div className="relative">
            <FiMapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-rose-500 h-4 w-4" />
            <input
              type="text"
              value={source}
              onFocus={() => setActiveField('source')}
              onChange={(e) => {
                setSource(e.target.value);
                setActiveField('source');
              }}
              placeholder="Departure city"
              className="input-field pl-10 font-medium"
            />
          </div>
          {activeField === 'source' && (
            <ul className="absolute left-0 right-0 top-full z-[60] mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-xl">
              {filterCities(source).length === 0 ? (
                <li className="px-4 py-2 text-xs text-slate-400">No matching city</li>
              ) : (
                filterCities(source).map((city) => (
                  <li key={city}>
                    <button
                      type="button"
                      onClick={() => {
                        setSource(city);
                        setActiveField(null);
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200"
                    >
                      <FiMapPin className="h-3.5 w-3.5 text-rose-500" />
                      {city}
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        {/* Swap Button */}
        <div className="flex items-center justify-center md:col-span-1 md:pb-1">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap cities"
            aria-label="Swap source and destination"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-rose-300 hover:text-rose-600 transition-colors"
          >
            <FiRepeat className="h-4 w-4" />
          </button>
        </div>

        {/* Destination */}
        <div className="relative md:col-span-3">
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            To City
          </label>
          <div className="relative">
            <FiMapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-500 h-4 w-4" />
            <input
              type="text"
              value={destination}
              onFocus={() => setActiveField('destination')}
              onChange={(e) => {
                setDestination(e.target.value);
                setActiveField('destination');
              }}
              placeholder="Arrival city"
              className="input-field pl-10 font-medium"
            />
          </div>
          {activeField === 'destination' && (
            <ul className="absolute left-0 right-0 top-full z-[60] mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-xl">
              {filterCities(destination).length === 0 ? (
                <li className="px-4 py-2 text-xs text-slate-400">No matching city</li>
              ) : (
                filterCities(destination).map((city) => (
                  <li key={city}>
                    <button
                      type="button"
                      onClick={() => {
                        setDestination(city);
                        setActiveField(null);
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200"
                    >
                      <FiMapPin className="h-3.5 w-3.5 text-emerald-500" />
                      {city}
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        {/* Travel Date */}
        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Journey Date
          </label>
          <div className="relative">
            <FiCalendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
            <input
              type="date"
              min={getTodayISO()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-field pl-10 font-medium"
            />
          </div>
        </div>

        {/* Passengers */}
        <div className="md:col-span-1">
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Seats
          </label>
          <div className="relative">
            <FiUsers className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
            <select
              value={passengers}
              onChange={(e) => setPassengers(Number(e.target.value))}
              aria-label="Passenger count"
              className="input-field pl-9 pr-2 font-medium"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Search CTA */}
        <div className="md:col-span-2">
          <button type="submit" className="btn-primary w-full py-2.5 shadow-md shadow-rose-600/20">
            <FiSearch className="h-4 w-4" />
            Search Buses
          </button>
        </div>
      </div>
    </form>
  );
}
