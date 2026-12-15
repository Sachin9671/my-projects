import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiClock, FiArrowRight, FiNavigation, FiChevronDown, FiChevronUp, FiBriefcase } from 'react-icons/fi';
import StarRating from '../ui/StarRating';
import { BusGoBrandBadge, FacilityBadge } from './FacilityIcons';
import CrewAndVehicleCard from './CrewAndVehicleCard';
import { formatCurrency } from '../../utils';

export default function BusCard({ bus, travelDate, passengers = 1, index = 0 }) {
  const [showCrewDetails, setShowCrewDetails] = useState(true);

  const availableSeats = (bus.seats || []).filter((s) => s.status === 'available').length;
  const ladiesSeats = (bus.seats || []).filter(
    (s) => s.status === 'available' && s.type === 'ladies'
  ).length;
  const isSleeper = /sleeper/i.test(bus.type);

  const query = new URLSearchParams({
    date: travelDate || bus.date,
    passengers: String(passengers),
  }).toString();

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.25) }}
      className="card p-5 hover:border-rose-300 dark:hover:border-rose-800/80 hover:shadow-soft transition-all space-y-4"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Unified BUSGO Travels Operator Logo, Tagline & Coach Info */}
        <div className="lg:w-[30%] space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <BusGoBrandBadge size="md" showTagline />
            {bus.rating >= 4.7 && (
              <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                Top Rated
              </span>
            )}
          </div>

          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {bus.busName} • <span className="font-bold text-rose-600">{bus.type}</span>
          </p>

          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            {bus.busNumber && (
              <span className="inline-flex items-center rounded border border-slate-900/20 dark:border-amber-500/40 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-950 dark:text-amber-200">
                {bus.busNumber}
              </span>
            )}
            {isSleeper && (
              <span className="badge bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                1+2 Sleeper • Curtains
              </span>
            )}
            <StarRating rating={bus.rating} reviewCount={bus.reviewCount} />
          </div>
        </div>

        {/* Timing Timeline */}
        <div className="flex flex-1 items-center justify-between gap-4 border-y lg:border-y-0 border-slate-100 dark:border-slate-800 py-3 lg:py-0 lg:px-4">
          <div>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white">{bus.departureTime}</p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{bus.source}</p>
          </div>

          <div className="flex flex-1 flex-col items-center px-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <FiClock className="h-3 w-3" /> {bus.duration}
            </span>
            <div className="relative my-1.5 h-0.5 w-full bg-slate-200 dark:bg-slate-700">
              <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              {bus.distance ? `${bus.distance} • Direct` : 'Direct Local Route'}
            </span>
          </div>

          <div className="text-right">
            <p className="text-xl font-extrabold text-slate-900 dark:text-white">{bus.arrivalTime}</p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{bus.destination}</p>
          </div>
        </div>

        {/* Price & Action */}
        <div className="flex items-center justify-between lg:flex-col lg:items-end lg:w-44 gap-2">
          <div className="lg:text-right">
            <p className="text-xs text-slate-400">Starting from</p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {formatCurrency(bus.price)}
            </p>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {availableSeats} {isSleeper ? 'berths' : 'seats'} left
              {ladiesSeats > 0 && (
                <span className="ml-1 text-pink-600 dark:text-pink-400">({ladiesSeats} Ladies)</span>
              )}
            </p>
          </div>

          <Link
            to={`/bus/${bus.id}?${query}`}
            className="btn-primary whitespace-nowrap"
          >
            {isSleeper ? 'View Berths' : 'View Seats'}
            <FiArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* All Bus Facilities with Icons */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(bus.amenities || []).map((item) => (
            <FacilityBadge key={item} name={item} />
          ))}
          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            <FiBriefcase className="h-3.5 w-3.5" /> 15 KG Free + 2–3 KG Extra
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setShowCrewDetails((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-bold text-slate-700 dark:text-slate-200 hover:border-rose-400"
          >
            Driver, Conductor &amp; Bus Info
            {showCrewDetails ? <FiChevronUp className="h-3.5 w-3.5" /> : <FiChevronDown className="h-3.5 w-3.5" />}
          </button>
          <Link
            to={`/track/${encodeURIComponent(bus.busNumber || bus.id)}`}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
          >
            <FiNavigation className="h-3 w-3" /> Track Live
          </Link>
        </div>
      </div>

      {/* Driver + Conductor Full Details & Bus Health */}
      {showCrewDetails && <CrewAndVehicleCard bus={bus} compact />}
    </motion.div>
  );
}
