import React from 'react';
import {
  FiWifi,
  FiZap,
  FiDroplet,
  FiVideo,
  FiNavigation,
  FiCoffee,
  FiMapPin,
  FiWind,
  FiLayers,
  FiShield,
} from 'react-icons/fi';
import { FaBus, FaSnowflake, FaRestroom } from 'react-icons/fa';

export const FACILITY_META = {
  WiFi: {
    icon: FiWifi,
    color: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200/70 dark:border-sky-800/60',
  },
  'Wi-Fi': {
    icon: FiWifi,
    color: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200/70 dark:border-sky-800/60',
  },
  'Charging Point': {
    icon: FiZap,
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-800/60',
  },
  'Water Bottle': {
    icon: FiDroplet,
    color: 'text-cyan-600 dark:text-cyan-400',
    bg: 'bg-cyan-50 dark:bg-cyan-950/40 border-cyan-200/70 dark:border-cyan-800/60',
  },
  Blanket: {
    icon: FiLayers,
    color: 'text-indigo-600 dark:text-indigo-400',
    bg: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200/70 dark:border-indigo-800/60',
  },
  CCTV: {
    icon: FiVideo,
    color: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200/70 dark:border-rose-800/60',
  },
  'GPS Tracking': {
    icon: FiNavigation,
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/70 dark:border-emerald-800/60',
  },
  'Live GPS': {
    icon: FiNavigation,
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/70 dark:border-emerald-800/60',
  },
  Washroom: {
    icon: FaRestroom,
    color: 'text-teal-600 dark:text-teal-400',
    bg: 'bg-teal-50 dark:bg-teal-950/40 border-teal-200/70 dark:border-teal-800/60',
  },
  Snacks: {
    icon: FiCoffee,
    color: 'text-orange-600 dark:text-orange-400',
    bg: 'bg-orange-50 dark:bg-orange-950/40 border-orange-200/70 dark:border-orange-800/60',
  },
  AC: {
    icon: FaSnowflake,
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200/70 dark:border-blue-800/60',
  },
  'Non-AC': {
    icon: FiWind,
    color: 'text-slate-600 dark:text-slate-300',
    bg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
  },
  'Live Location': {
    icon: FiMapPin,
    color: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-50 dark:bg-purple-950/40 border-purple-200/70 dark:border-purple-800/60',
  },
};

export function FacilityBadge({ name }) {
  const meta = FACILITY_META[name] || {
    icon: FiShield,
    color: 'text-slate-600 dark:text-slate-300',
    bg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
  };
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 ${meta.bg}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${meta.color}`} />
      <span>{name}</span>
    </span>
  );
}

export function BusGoBrandBadge({ size = 'md', showTagline = true, light = false }) {
  const iconBox =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl'
        : 'h-9 w-9 rounded-xl';
  const titleSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-base';

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`flex ${iconBox} shrink-0 items-center justify-center bg-gradient-to-br from-rose-600 to-rose-700 text-white shadow-sm shadow-rose-600/25`}
      >
        <FaBus className={size === 'sm' ? 'h-4 w-4' : 'h-4.5 w-4.5'} />
      </div>
      <div className="leading-tight">
        <p
          className={`${titleSize} font-extrabold tracking-tight ${
            light ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          BUSGO <span className={light ? 'text-amber-300' : 'text-rose-600'}>Travels</span>
        </p>
        {showTagline && (
          <p
            className={`text-[10px] font-bold uppercase tracking-wider ${
              light ? 'text-rose-200' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Apni Bus, Apna Safar
          </p>
        )}
      </div>
    </div>
  );
}
