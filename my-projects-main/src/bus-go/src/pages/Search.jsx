import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSliders, FiX, FiCompass } from 'react-icons/fi';
import SearchForm from '../components/bus/SearchForm';
import FilterPanel from '../components/bus/FilterPanel';
import BusCard from '../components/bus/BusCard';
import Pagination from '../components/ui/Pagination';
import { SkeletonGrid } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';
import { useBusSearch, useFilters, usePagination } from '../hooks';
import { formatDate, getTodayISO } from '../utils';

export default function Search() {
  const { buses } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSource = searchParams.get('source') || '';
  const initialDestination = searchParams.get('destination') || '';
  const initialDate = searchParams.get('date') || getTodayISO();
  const initialPassengers = Number(searchParams.get('passengers')) || 1;

  const { criteria, setCriteria, results } = useBusSearch(buses, {
    source: initialSource,
    destination: initialDestination,
    date: initialDate,
    passengers: initialPassengers,
  });

  const { filters, setFilters, resetFilters, activeFilterCount, filtered } = useFilters(results);
  const { currentPage, totalPages, totalItems, paginatedItems, goToPage, setCurrentPage } =
    usePagination(filtered, 6);

  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync URL query params -> criteria
  useEffect(() => {
    setCriteria({
      source: searchParams.get('source') || '',
      destination: searchParams.get('destination') || '',
      date: searchParams.get('date') || getTodayISO(),
      passengers: Number(searchParams.get('passengers')) || 1,
    });
  }, [searchParams, setCriteria]);

  // Brief simulated skeleton loading state on search change
  useEffect(() => {
    setLoading(true);
    setCurrentPage(1);
    const timer = setTimeout(() => setLoading(false), 320);
    return () => clearTimeout(timer);
  }, [criteria.source, criteria.destination, criteria.date, criteria.passengers, setCurrentPage]);

  const handleSearch = (next) => {
    setSearchParams({
      source: next.source,
      destination: next.destination,
      date: next.date,
      passengers: String(next.passengers),
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Search Bar */}
      <SearchForm
        compact
        initialSource={criteria.source || 'Delhi'}
        initialDestination={criteria.destination || 'Ludhiana'}
        initialDate={criteria.date}
        initialPassengers={criteria.passengers}
        onSearch={handleSearch}
      />

      {/* Results Header & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {criteria.source && criteria.destination
              ? `${criteria.source} to ${criteria.destination}`
              : 'All Available Buses'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loading
              ? 'Searching buses...'
              : `${filtered.length} bus${filtered.length === 1 ? '' : 'es'} found for ${formatDate(
                  criteria.date,
                  true
                )} • ${criteria.passengers} seat${criteria.passengers > 1 ? 's' : ''}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="btn-secondary py-2 px-3.5 lg:hidden"
          >
            <FiSliders className="h-4 w-4" />
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sortBy" className="text-xs font-semibold text-slate-500 hidden sm:inline">
              Sort by:
            </label>
            <select
              id="sortBy"
              value={filters.sortBy}
              onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value }))}
              className="input-field py-2 text-xs sm:text-sm font-semibold w-48"
            >
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Rating: High to Low</option>
              <option value="departure-asc">Departure: Earliest First</option>
              <option value="departure-desc">Departure: Latest First</option>
              <option value="duration-asc">Duration: Shortest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Desktop Filter Sidebar */}
        <div className="hidden lg:block lg:col-span-3">
          <div className="sticky top-20">
            <FilterPanel
              filters={filters}
              setFilters={setFilters}
              resetFilters={resetFilters}
              activeFilterCount={activeFilterCount}
            />
          </div>
        </div>

        {/* Bus List */}
        <div className="lg:col-span-9 space-y-4">
          {loading ? (
            <SkeletonGrid count={4} />
          ) : paginatedItems.length === 0 ? (
            <div className="card p-10 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600">
                <FiCompass className="h-8 w-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">No buses found</h2>
              <p className="mx-auto max-w-md text-sm text-slate-500 dark:text-slate-400">
                No buses matched your selected route or filters. Try resetting filters or searching popular local routes like Delhi to Ludhiana, Delhi to Rohtak, or Delhi to Manali.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {activeFilterCount > 0 && (
                  <button type="button" onClick={resetFilters} className="btn-secondary">
                    Clear Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    handleSearch({
                      source: 'Delhi',
                      destination: 'Ludhiana',
                      date: getTodayISO(),
                      passengers: 1,
                    })
                  }
                  className="btn-primary"
                >
                  Show Delhi to Ludhiana Buses
                </button>
              </div>
            </div>
          ) : (
            <>
              {paginatedItems.map((bus, idx) => (
                <BusCard
                  key={bus.id}
                  bus={bus}
                  travelDate={criteria.date}
                  passengers={criteria.passengers}
                  index={idx}
                />
              ))}

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalItems}
                onPageChange={(page) => {
                  goToPage(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[80] flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-white dark:bg-slate-950 p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-bold">Filter Buses</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <FilterPanel
              filters={filters}
              setFilters={setFilters}
              resetFilters={resetFilters}
              activeFilterCount={activeFilterCount}
            />
          </div>
        </div>
      )}
    </div>
  );
}
