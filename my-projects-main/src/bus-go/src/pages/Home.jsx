import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiShield,
  FiTag,
  FiMapPin,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiSmartphone,
  FiNavigation,
  FiMessageSquare,
} from 'react-icons/fi';
import { FaBus, FaTicketAlt, FaStar } from 'react-icons/fa';
import SearchForm from '../components/bus/SearchForm';
import RouteMap from '../components/map/RouteMap';
import { useApp } from '../context/AppContext';
import { formatCurrency, getTodayISO } from '../utils';

const ROUTE_REGIONS = [
  'All',
  'Delhi ↔ Punjab',
  'Delhi ↔ Haryana',
  'Delhi ↔ HP',
  'Punjab ↔ Haryana',
  'Punjab ↔ HP',
  'Haryana ↔ HP',
];

export default function Home() {
  const { routes, offers, operators, buses, toast } = useApp();
  const navigate = useNavigate();

  const [selectedRegion, setSelectedRegion] = useState('All');
  const [showAllHomeRoutes, setShowAllHomeRoutes] = useState(false);
  const [trackQuery, setTrackQuery] = useState('');

  const handleQuickRoute = (source, destination) => {
    const params = new URLSearchParams({
      source,
      destination,
      date: getTodayISO(),
      passengers: '1',
    });
    navigate(`/search?${params.toString()}`);
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Promo code ${code} copied!`);
    } catch {
      toast.info(`Use code ${code} at checkout!`);
    }
  };

  const activeRoutes = useMemo(() => {
    return routes
      .filter((r) => r.status === 'Active')
      .filter((r) => selectedRegion === 'All' || (r.region || 'North') === selectedRegion);
  }, [routes, selectedRegion]);

  const displayedRoutes = showAllHomeRoutes ? activeRoutes : activeRoutes.slice(0, 12);

  const features = [
    {
      icon: <FaBus className="h-6 w-6 text-rose-600" />,
      title: `${buses.length}+ BUSGO Travels Coaches`,
      desc: 'Unified BUSGO Travels fleet — 1+2 Intercity Luxury Sleepers, Volvo Multi-Axle & AC Seaters.',
    },
    {
      icon: <FiMapPin className="h-6 w-6 text-emerald-600" />,
      title: `${routes.length}+ Local City Routes`,
      desc: '160+ towns across Delhi, Punjab, Haryana & Himachal Pradesh where regular buses rarely go.',
    },
    {
      icon: <FaTicketAlt className="h-6 w-6 text-indigo-600" />,
      title: 'Bus No. & Boarding Pass',
      desc: 'Digital boarding pass with Vehicle Bus No., Gate info, QR & WhatsApp/SMS delivery.',
    },
    {
      icon: <FiNavigation className="h-6 w-6 text-amber-600" />,
      title: 'Live Bus GPS Tracking',
      desc: 'Track real-time location, highway stops & ETA by PNR or Bus No. and share via WhatsApp.',
    },
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-rose-950 to-slate-900 pt-14 pb-20 text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-rose-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto max-w-3xl text-center space-y-4 mb-10"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-rose-200 backdrop-blur">
              <FiSmartphone className="h-3.5 w-3.5" />
              BUSGO Travels • Apni Bus, Apna Safar • {routes.length}+ Local Routes
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Travel Local With{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-amber-300">
                BUSGO Travels
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
              Connecting 160+ towns across Delhi, Punjab, Haryana &amp; Himachal Pradesh. Book 1+2 Sleeper berths with privacy curtains, verified Driver &amp; Conductor info, and instant PhonePe / Google Pay UPI checkout.
            </p>
          </motion.div>

          {/* Search Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
          >
            <SearchForm />
          </motion.div>

          {/* Quick Popular Local Routes */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-semibold text-slate-300 mr-1">Popular Local Routes:</span>
            {[
              ['Delhi', 'Ludhiana'],
              ['Delhi', 'Rohtak'],
              ['Delhi', 'Manali'],
              ['Delhi', 'Amritsar'],
              ['Ludhiana', 'Hisar'],
              ['Amritsar', 'Dharamshala'],
              ['Patiala', 'Ambala'],
              ['Delhi', 'Shimla'],
            ].map(([src, dst]) => (
              <button
                key={`${src}-${dst}`}
                type="button"
                onClick={() => handleQuickRoute(src, dst)}
                className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 font-medium text-white hover:bg-rose-600 hover:border-rose-500 transition-colors"
              >
                {src} to {dst}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, idx) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.06 }}
              className="card p-6 space-y-3 hover:-translate-y-1 transition-transform"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{f.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Offers Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
              Exclusive Savings
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Hot Promo Codes &amp; Deals
            </h2>
          </div>
          <Link to="/offers" className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-600 hover:underline">
            View All Offers <FiArrowRight />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {offers.slice(0, 3).map((offer) => (
            <div
              key={offer.id}
              className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${offer.color} p-6 text-white shadow-soft`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
                  {offer.category}
                </span>
                <FiTag className="h-5 w-5 opacity-80" />
              </div>
              <h3 className="mt-4 text-xl font-extrabold">{offer.title}</h3>
              <p className="mt-1 text-sm text-white/85">{offer.description}</p>
              <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-black/20 px-3.5 py-2.5">
                <code className="font-mono text-sm font-bold tracking-wider">{offer.code}</code>
                <button
                  type="button"
                  onClick={() => copyCode(offer.code)}
                  className="rounded-lg bg-white px-3 py-1 text-xs font-bold text-slate-900 hover:bg-slate-100 transition-colors"
                >
                  Copy Code
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Routes Grid with Region Tabs */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
              Regional Corridors
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Explore Bus Routes ({activeRoutes.length})
            </h2>
          </div>
          <Link to="/routes" className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-600 hover:underline">
            Open Full Routes Directory <FiArrowRight />
          </Link>
        </div>

        {/* Region Filter Chips */}
        <div className="flex flex-wrap gap-2">
          {ROUTE_REGIONS.map((reg) => (
            <button
              key={reg}
              type="button"
              onClick={() => {
                setSelectedRegion(reg);
                setShowAllHomeRoutes(false);
              }}
              className={`rounded-xl px-4 py-1.5 text-xs font-bold transition-all ${
                selectedRegion === reg
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {reg}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {displayedRoutes.map((route) => (
            <button
              key={route.id}
              type="button"
              onClick={() => handleQuickRoute(route.source, route.destination)}
              className="card p-5 text-left hover:border-rose-300 dark:hover:border-rose-800 hover:-translate-y-0.5 transition-all group"
            >
              <div className="flex items-center justify-between">
                <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {route.region || 'Daily'}
                </span>
                <span className="text-xs font-medium text-slate-400">{route.distance}</span>
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white group-hover:text-rose-600 transition-colors">
                {route.source} to {route.destination}
              </h3>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <FiClock className="h-3.5 w-3.5" /> {route.duration}
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  From {formatCurrency(route.startingFare)}
                </span>
              </div>
            </button>
          ))}
        </div>

        {activeRoutes.length > 12 && (
          <div className="flex justify-center pt-2 gap-3">
            <button
              type="button"
              onClick={() => setShowAllHomeRoutes((prev) => !prev)}
              className="btn-secondary"
            >
              {showAllHomeRoutes
                ? 'Show Fewer Routes'
                : `Show All ${activeRoutes.length} Routes Here`}
            </button>
            <Link to="/routes" className="btn-primary">
              Routes Directory <FiArrowRight />
            </Link>
          </div>
        )}
      </section>

      {/* Interactive Map Routes & Live Tracking Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
              Live Fleet &amp; Corridor Map
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Interactive Route Map &amp; Live Bus Tracking
            </h2>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (trackQuery.trim()) {
                navigate(`/track/${encodeURIComponent(trackQuery.trim())}`);
              } else {
                navigate('/track');
              }
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={trackQuery}
              onChange={(e) => setTrackQuery(e.target.value)}
              placeholder="Track by PNR or Bus No. (e.g. BG847291)"
              className="input-field w-64 py-2 text-xs"
            />
            <button type="submit" className="btn-primary py-2 px-4 text-xs">
              <FiNavigation className="h-3.5 w-3.5" /> Track Bus
            </button>
          </form>
        </div>

        <RouteMap
          mode="network"
          routes={activeRoutes}
          buses={buses}
          heightClass="h-[420px]"
        />
      </section>

      {/* Unified BUSGO Travels Fleet Highlight */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Official Fleet Operator
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            One Trusted Brand — BUSGO Travels
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {operators.map((op) => (
            <div key={op.id} className="card p-6 flex flex-wrap items-center justify-between gap-4 border-rose-200 dark:border-rose-900/60">
              <div className="flex items-center gap-4">
                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white font-extrabold text-lg ${op.color}`}>
                  BG
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{op.name}</h3>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      <FaStar className="h-3 w-3" /> {op.rating}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wider text-rose-600">
                    “{op.tagline || op.badge}”
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <FiCheckCircle className="text-emerald-500 shrink-0" />
                    {buses.length}+ numbered coaches (BUSGO-101 onwards) • Full Driver &amp; Conductor details on every bus
                  </p>
                </div>
              </div>
              <Link to="/routes" className="btn-primary">
                Explore {routes.length}+ Local Routes <FiArrowRight />
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
