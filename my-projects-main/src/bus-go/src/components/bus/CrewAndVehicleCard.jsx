import React from 'react';
import { FiPhone, FiStar, FiShield, FiCalendar, FiTruck, FiActivity, FiGlobe, FiAward } from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { makeCrewAvatar } from '../../utils';

export default function CrewAndVehicleCard({ bus, compact = false }) {
  const { toast } = useApp();
  if (!bus) return null;

  const driver = {
    name: bus.driver?.name || bus.driverName || 'Rajesh Kumar',
    phone: bus.driver?.phone || bus.driverPhone || '9811245601',
    age: bus.driver?.age || 39,
    experience: bus.driver?.experience || 14,
    licence: bus.driver?.licence || 'DL-01-2012-0048120',
    rating: bus.driver?.rating || 4.8,
    language: bus.driver?.language || 'Hindi, Punjabi, English',
    photo: bus.driver?.photo || makeCrewAvatar(bus.driverName || 'Rajesh Kumar', '#e11d48'),
  };

  const conductor = {
    name: bus.conductor?.name || 'Manoj Kashyap',
    phone: bus.conductor?.phone || '9811998801',
    age: bus.conductor?.age || 29,
    experience: bus.conductor?.experience || 6,
    language: bus.conductor?.language || 'Hindi, Punjabi',
    photo: bus.conductor?.photo || makeCrewAvatar('Manoj Kashyap', '#0f172a'),
  };

  const vehicle = {
    busAge: bus.busAge || '1.5 yrs',
    numberPlate: bus.numberPlate || 'DL-01-BG-4821',
    busModel: bus.busName || 'BUSGO BharatBenz Sleeper (1+2)',
    lastServiceDate: bus.lastServiceDate || '18 Nov 2026',
    totalKm: bus.totalKm || '94,200 km',
  };

  const notifyCall = (role, person) => {
    toast.info(`Calling ${role}: ${person.name} (+91 ${person.phone})`);
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 ${
        compact ? 'p-3.5 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      {/* Bus Vehicle Specs Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800 pb-2.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-800 px-2 py-0.5 font-mono font-extrabold text-amber-950 dark:text-amber-200">
            <FiTruck className="h-3 w-3" /> Plate: {vehicle.numberPlate}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-semibold text-slate-700 dark:text-slate-200">
            Model: <strong>{vehicle.busModel}</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-semibold text-slate-600 dark:text-slate-300">
            Bus Age: <strong>{vehicle.busAge}</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-semibold text-slate-600 dark:text-slate-300">
            <FiCalendar className="h-3 w-3 text-emerald-500" /> Last Service: <strong>{vehicle.lastServiceDate}</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-semibold text-slate-600 dark:text-slate-300">
            <FiActivity className="h-3 w-3 text-indigo-500" /> Total KM: <strong>{vehicle.totalKm}</strong>
          </span>
        </div>
      </div>

      {/* Driver + Conductor Profiles */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Driver Profile */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={driver.photo}
                alt={driver.name}
                className="h-11 w-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                    Driver Profile
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    <FiStar className="h-2.5 w-2.5" /> {driver.rating}
                  </span>
                </div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {driver.name}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  +91 {driver.phone}
                </p>
              </div>
            </div>

            <a
              href={`tel:+91${driver.phone}`}
              onClick={() => notifyCall('Driver', driver)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 transition-colors shrink-0"
            >
              <FiPhone className="h-3 w-3" /> Call Driver
            </a>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-slate-100 dark:border-slate-800 pt-2 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1">
              <FiAward className="h-3 w-3 text-amber-500 shrink-0" />
              Age: <strong>{driver.age} yrs</strong> • Exp: <strong>{driver.experience} yrs</strong>
            </span>
            <span className="inline-flex items-center gap-1 truncate">
              <FiGlobe className="h-3 w-3 text-sky-500 shrink-0" />
              Lang: <strong>{driver.language}</strong>
            </span>
            <span className="col-span-2 inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
              <FiShield className="h-3 w-3 text-emerald-500 shrink-0" />
              Licence No: <strong className="text-slate-700 dark:text-slate-200">{driver.licence}</strong>
            </span>
          </div>
        </div>

        {/* Helper / Conductor Profile */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={conductor.photo}
                alt={conductor.name}
                className="h-11 w-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Helper / Conductor Profile
                </span>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {conductor.name}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  +91 {conductor.phone}
                </p>
              </div>
            </div>

            <a
              href={`tel:+91${conductor.phone}`}
              onClick={() => notifyCall('Conductor', conductor)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700 transition-colors shrink-0"
            >
              <FiPhone className="h-3 w-3" /> Call Conductor
            </a>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-slate-100 dark:border-slate-800 pt-2 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1">
              <FiAward className="h-3 w-3 text-indigo-500 shrink-0" />
              Age: <strong>{conductor.age} yrs</strong> • Exp: <strong>{conductor.experience} yrs</strong>
            </span>
            <span className="inline-flex items-center gap-1 truncate">
              <FiGlobe className="h-3 w-3 text-sky-500 shrink-0" />
              Lang: <strong>{conductor.language}</strong>
            </span>
            <span className="col-span-2 text-[10px] text-slate-400">
              On-board Helper for luggage tagging, berth assistance &amp; passenger support
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
