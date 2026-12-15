import React from 'react';
import { Link } from 'react-router-dom';
import { FaBus, FaShieldAlt, FaHeadset, FaTicketAlt } from 'react-icons/fa';

export default function Footer() {
  return (
    <footer className="no-print mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white">
                <FaBus className="h-4 w-4" />
              </div>
              <div>
                <span className="text-xl font-extrabold text-slate-900 dark:text-white block leading-tight">
                  BUSGO <span className="text-rose-600">Travels</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Apni Bus, Apna Safar
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Connecting 160+ local towns across Delhi, Punjab, Haryana &amp; Himachal Pradesh with 1+2 Sleeper coaches, verified crew &amp; instant UPI checkout.
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1"><FaShieldAlt className="text-emerald-500" /> Safe & Verified</span>
              <span className="inline-flex items-center gap-1"><FaTicketAlt className="text-rose-500" /> Instant M-Ticket</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/" className="hover:text-rose-600 transition-colors">Home</Link></li>
              <li><Link to="/search" className="hover:text-rose-600 transition-colors">Search Buses</Link></li>
              <li><Link to="/routes" className="hover:text-rose-600 transition-colors">Map &amp; All Bus Routes</Link></li>
              <li><Link to="/track" className="hover:text-rose-600 transition-colors">Live Bus Tracking</Link></li>
              <li><Link to="/offers" className="hover:text-rose-600 transition-colors">Offers &amp; Promo Codes</Link></li>
              <li><Link to="/dashboard" className="hover:text-rose-600 transition-colors">My Bookings</Link></li>
              <li><Link to="/support" className="hover:text-rose-600 transition-colors">24/7 Support & FAQ</Link></li>
            </ul>
          </div>

          {/* Top Routes */}
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Popular Local Routes
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/search?source=Delhi&destination=Ludhiana" className="hover:text-rose-600 transition-colors">Delhi to Ludhiana</Link></li>
              <li><Link to="/search?source=Delhi&destination=Rohtak" className="hover:text-rose-600 transition-colors">Delhi to Rohtak</Link></li>
              <li><Link to="/search?source=Delhi&destination=Manali" className="hover:text-rose-600 transition-colors">Delhi to Manali</Link></li>
              <li><Link to="/search?source=Amritsar&destination=Dharamshala" className="hover:text-rose-600 transition-colors">Amritsar to Dharamshala</Link></li>
              <li><Link to="/search?source=Ludhiana&destination=Hisar" className="hover:text-rose-600 transition-colors">Ludhiana to Hisar</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Customer Care
            </h4>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                <FaHeadset className="text-rose-600" />
                <span>+91 1800-287-4600</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                support@busgo.com • Available 24×7 for cancellations & live help.
              </p>
              <Link to="/support" className="inline-block text-xs font-semibold text-rose-600 hover:underline">
                Chat with BusGo Assistant
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200/80 dark:border-slate-800 pt-6 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} BusGo — Bus Booking Management System. All rights reserved.</p>
          <p>Built with React 18, Vite, Tailwind CSS & Framer Motion</p>
        </div>
      </div>
    </footer>
  );
}
