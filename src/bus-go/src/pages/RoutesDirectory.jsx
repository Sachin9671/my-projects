import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiSearch,
  FiClock,
  FiArrowRight,
  FiMapPin,
  FiRepeat,
  FiMap,
  FiGrid,
  FiNavigation,
} from 'react-icons/fi';
import RouteMap from '../components/map/RouteMap';
import { useApp } from '../context/AppContext';
import { formatCurrency, getTodayISO, parseDurationMinutes } from '../utils';

const REGIONS = [
  'All',
  'Delhi ↔ Punjab',
  'Delhi ↔ Haryana',
  'Delhi ↔ HP',
  'Punjab ↔ Haryana',
  'Punjab ↔ HP',
  'Haryana ↔ HP',
  'Punjab Local',
  'Haryana Local',
];

export default function RoutesDirectory() {
  const { routes, buses } = useApp();
  const navigate = useNavigate();

  const [region, setRegion] = useState('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('fare-asc');
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'map' | 'grid'
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [selectedCity, setSelectedCity] = useState('');

  const activeRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = routes
      .filter((r) => r.status === 'Active')
      .filter((r) => region === 'All' || (r.region || 'North') === region)
      .filter((r) => {
        if (selectedCity && r.source !== selectedCity && r.destination !== selectedCity) {
          return false;
        }
        if (!q) return true;
        return (
          r.source.toLowerCase().includes(q) ||
          r.destination.toLowerCase().includes(q) ||
          (r.region || '').toLowerCase().includes(q)
        );
      });

    return [...list].sort((a, b) => {
      if (sortBy === 'fare-asc') return a.startingFare - b.startingFare;
      if (sortBy === 'fare-desc') return b.startingFare - a.startingFare;
      if (sortBy === 'duration-asc')
        return parseDurationMinutes(a.duration) - parseDurationMinutes(b.duration);
      return a.source.localeCompare(b.source);
    });
  }, [routes, region, query, sortBy, selectedCity]);

  const goSearch = (source, destination) => {
    const params = new URLSearchParams({
      source,
      destination,
      date: getTodayISO(),
      passengers: '1',
    });
    navigate(`/search?${params.toString()}`);
  };

  const countRouteBuses = (src, dst) =>
    buses.filter(
      (b) =>
        (b.source.toLowerCase() === src.toLowerCase() &&
          b.destination.toLowerCase() === dst.toLowerCase()) ||
        (b.source.toLowerCase() === dst.toLowerCase() &&
          b.destination.toLowerCase() === src.toLowerCase())
    ).length;

  const findBusOnRoute = (src, dst) =>
    buses.find(
      (b) =>
        (b.source.toLowerCase() === src.toLowerCase() &&
          b.destination.toLowerCase() === dst.toLowerCase()) ||
        (b.source.toLowerCase() === dst.toLowerCase() &&
          b.destination.toLowerCase() === src.toLowerCase())
    );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
            BUSGO Travels • Apni Bus, Apna Safar
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Local City Routes Directory ({routes.filter((r) => r.status === 'Active').length})
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            160+ local cities &amp; towns across Delhi, Punjab, Haryana &amp; Himachal Pradesh. Click any pin or route to view distance, duration, fare, and live buses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by city (e.g. Ludhiana, Rohtak, Manali)..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input-field w-44"
          >
            <option value="fare-asc">Lowest Fare</option>
            <option value="fare-desc">Highest Fare</option>
            <option value="duration-asc">Shortest Duration</option>
            <option value="city-asc">City Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Region Pills & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {REGIONS.map((reg) => (
            <button
              key={reg}
              type="button"
              onClick={() => setRegion(reg)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                region === reg
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {reg}
            </button>
          ))}
          {selectedCity && (
            <button
              type="button"
              onClick={() => setSelectedCity('')}
              className="rounded-xl bg-amber-100 dark:bg-amber-950/60 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-200"
            >
              City: {selectedCity} ✕
            </button>
          )}
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
          {[
            { id: 'split', label: 'Map + Routes', icon: <FiMap className="h-3.5 w-3.5" /> },
            { id: 'map', label: 'Map Only', icon: <FiNavigation className="h-3.5 w-3.5" /> },
            { id: 'grid', label: 'Grid Only', icon: <FiGrid className="h-3.5 w-3.5" /> },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === m.id
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {m.icon} {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Pan-India Route Map */}
      {viewMode !== 'grid' && (
        <RouteMap
          mode="network"
          routes={activeRoutes}
          buses={buses}
          selectedRoute={selectedRoute}
          onSelectRoute={(r) => setSelectedRoute(r)}
          selectedCity={selectedCity}
          onSelectCity={(city) =>
            setSelectedCity((prev) => (prev === city ? '' : city))
          }
          heightClass={viewMode === 'map' ? 'h-[580px]' : 'h-[430px]'}
        />
      )}

      {/* Routes Grid */}
      {viewMode !== 'map' && (
        <>
          {activeRoutes.length === 0 ? (
            <div className="card p-12 text-center space-y-3">
              <p className="text-lg font-bold">No matching routes found</p>
              <button
                type="button"
                onClick={() => {
                  setRegion('All');
                  setQuery('');
                  setSelectedCity('');
                  setSelectedRoute(null);
                }}
                className="btn-primary"
              >
                Show All Routes
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeRoutes.map((route) => {
                const totalBothWays =
                  countRouteBuses(route.source, route.destination) || route.busesCount;
                const sampleBus = findBusOnRoute(route.source, route.destination);
                const isSelected = selectedRoute?.id === route.id;
                return (
                  <div
                    key={route.id}
                    onClick={() => setSelectedRoute(route)}
                    className={`card cursor-pointer p-5 flex flex-col justify-between gap-4 transition-all ${
                      isSelected
                        ? 'border-rose-400 dark:border-rose-700 shadow-soft'
                        : 'hover:border-rose-300 dark:hover:border-rose-800'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="badge bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          {route.region || 'Intercity'}
                        </span>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {totalBothWays} Buses Daily
                        </span>
                      </div>

                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <FiMapPin className="h-4 w-4 text-rose-500 shrink-0" />
                        <span>
                          {route.source} ↔ {route.destination}
                        </span>
                      </h2>

                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <FiClock className="h-3.5 w-3.5" /> {route.duration} • {route.distance}
                        </span>
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                          From {formatCurrency(route.startingFare)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <button
                        type="button"
                        onClick={() => goSearch(route.source, route.destination)}
                        className="btn-primary py-2 px-2.5 text-xs col-span-1"
                      >
                        Book <FiArrowRight />
                      </button>
                      <button
                        type="button"
                        onClick={() => goSearch(route.destination, route.source)}
                        className="btn-secondary py-2 px-2.5 text-xs col-span-1"
                        title={`Search return buses ${route.destination} to ${route.source}`}
                      >
                        <FiRepeat className="h-3.5 w-3.5" /> Return
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            sampleBus
                              ? `/track/${encodeURIComponent(sampleBus.busNumber)}`
                              : '/track'
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                        title="Track live bus on this route"
                      >
                        <FiNavigation className="h-3.5 w-3.5" /> Track
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
