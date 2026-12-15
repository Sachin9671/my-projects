import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiGrid,
  FiBookmark,
  FiClock,
  FiUser,
  FiRotateCw,
  FiXCircle,
  FiEye,
  FiCheckCircle,
  FiMapPin,
  FiNavigation,
  FiMessageSquare,
} from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import Modal from '../components/ui/Modal';
import DeliveryModal from '../components/ticket/DeliveryModal';
import { BusGoBrandBadge } from '../components/bus/FacilityIcons';
import { BRAND_NAME } from '../data';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDate, getTomorrowISO } from '../utils';

export default function Dashboard() {
  const { currentUser, bookings, deliveryLogs, cancelBooking, updateProfile, toast } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [deliveryTarget, setDeliveryTarget] = useState(null);

  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    city: currentUser?.city || '',
  });

  const userBookings = useMemo(() => {
    if (!currentUser) return [];
    return bookings.filter(
      (b) => b.userId === currentUser.id || b.userEmail?.toLowerCase() === currentUser.email.toLowerCase()
    );
  }, [bookings, currentUser]);

  const activeBookings = userBookings.filter((b) => b.status === 'Confirmed');
  const historyBookings = userBookings.filter((b) => b.status !== 'Confirmed');

  const totalSpent = userBookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);

  const totalSaved = userBookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (Number(b.discount) || 0), 0);

  const handleRebook = (b) => {
    const params = new URLSearchParams({
      source: b.source,
      destination: b.destination,
      date: getTomorrowISO(),
      passengers: String(b.seats?.length || 1),
    });
    toast.info(`Rebooking ${b.source} to ${b.destination}...`);
    navigate(`/search?${params.toString()}`);
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    cancelBooking(cancelTarget.id);
    setCancelTarget(null);
  };

  const handleProfileSave = (e) => {
    e.preventDefault();
    if (!profileForm.name.trim()) {
      toast.error('Name cannot be empty.');
      return;
    }
    updateProfile(profileForm);
  };

  const renderBookingCard = (b) => {
    const badgeStyle =
      b.status === 'Confirmed'
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
        : b.status === 'Cancelled'
          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
          : 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300';

    return (
      <div key={b.id} className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-xs font-bold text-slate-500">PNR: {b.id}</span>
              {b.busNumber && (
                <span className="inline-flex items-center rounded border border-slate-900/20 bg-amber-300 px-2 py-0.5 font-mono text-[11px] font-extrabold text-slate-950">
                  BUS: {b.busNumber}
                </span>
              )}
              <span className={`badge ${badgeStyle}`}>{b.status}</span>
            </div>
            <h3 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
              {b.source} to {b.destination}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
              <BusGoBrandBadge size="sm" showTagline />
              <span>• {b.busType} • {formatDate(b.travelDate, true)} at {b.departureTime}</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">Total Fare</p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white">
              {formatCurrency(b.totalAmount)}
            </p>
            <p className="text-xs font-semibold text-rose-600">
              Seats: {b.seats?.join(', ')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <FiMapPin className="text-rose-500" /> Boarding: {b.boardingPoint}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to={`/ticket/${b.id}`} className="btn-secondary py-1.5 px-3 text-xs">
              <FiEye /> Boarding Pass
            </Link>
            <Link
              to={`/track/${encodeURIComponent(b.busNumber || b.id)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
            >
              <FiNavigation /> Track Live
            </Link>
            <button
              type="button"
              onClick={() => setDeliveryTarget(b)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/40 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100"
            >
              <FaWhatsapp className="text-emerald-600" /> WhatsApp / SMS
            </button>
            <button
              type="button"
              onClick={() => handleRebook(b)}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <FiRotateCw /> Rebook
            </button>
            {b.status === 'Confirmed' && (
              <button
                type="button"
                onClick={() => setCancelTarget(b)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors"
              >
                <FiXCircle /> Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Welcome Banner */}
      <div className="card p-6 bg-gradient-to-r from-slate-900 to-rose-950 text-white border-0 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-300">Passenger Dashboard</p>
          <h1 className="text-2xl font-extrabold mt-0.5">Hello, {currentUser?.name}!</h1>
          <p className="text-sm text-slate-300">{currentUser?.email} • {currentUser?.city || 'India'}</p>
        </div>
        <Link to="/search" className="btn-primary">
          Book New Bus
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'overview', label: 'Overview', icon: <FiGrid /> },
          { id: 'bookings', label: `My Bookings (${activeBookings.length})`, icon: <FiBookmark /> },
          { id: 'history', label: `History (${historyBookings.length})`, icon: <FiClock /> },
          { id: 'alerts', label: `WhatsApp / SMS (${deliveryLogs.length})`, icon: <FiMessageSquare /> },
          { id: 'profile', label: 'Profile', icon: <FiUser /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-5">
              <p className="text-xs font-bold uppercase text-slate-400">Total Trips</p>
              <p className="mt-2 text-3xl font-extrabold">{userBookings.length}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-bold uppercase text-slate-400">Upcoming Trips</p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-600">{activeBookings.length}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-bold uppercase text-slate-400">Total Spent</p>
              <p className="mt-2 text-3xl font-extrabold text-rose-600">{formatCurrency(totalSpent)}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-bold uppercase text-slate-400">Promo Savings</p>
              <p className="mt-2 text-3xl font-extrabold text-indigo-600">{formatCurrency(totalSaved)}</p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold">Recent &amp; Upcoming Bookings</h2>
            {userBookings.length === 0 ? (
              <div className="card p-8 text-center space-y-3">
                <p className="text-sm text-slate-500">You have not booked any buses yet.</p>
                <Link to="/search" className="btn-primary">
                  Find Buses
                </Link>
              </div>
            ) : (
              userBookings.slice(0, 3).map(renderBookingCard)
            )}
          </div>
        </div>
      )}

      {/* My Bookings Tab */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {activeBookings.length === 0 ? (
            <div className="card p-10 text-center space-y-3">
              <p className="font-semibold">No upcoming confirmed bookings</p>
              <Link to="/search" className="btn-primary">
                Book a Trip
              </Link>
            </div>
          ) : (
            activeBookings.map(renderBookingCard)
          )}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {historyBookings.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              No completed or cancelled trip history yet.
            </div>
          ) : (
            historyBookings.map(renderBookingCard)
          )}
        </div>
      )}

      {/* WhatsApp / SMS Delivery Logs Tab */}
      {activeTab === 'alerts' && (
        <div className="space-y-3">
          {deliveryLogs.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              No WhatsApp or SMS boarding pass deliveries yet.
            </div>
          ) : (
            deliveryLogs.map((log) => (
              <div key={log.id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      log.channel === 'WhatsApp'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                    }`}
                  >
                    {log.channel === 'WhatsApp' ? <FaWhatsapp className="h-5 w-5" /> : <FiMessageSquare className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {log.channel} to +91 {log.phone}{' '}
                      <span className="ml-1 font-mono text-xs text-slate-400">#{log.id}</span>
                    </p>
                    <p className="text-xs text-slate-500">{log.summary}</p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    ✓✓ {log.status}
                  </span>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {new Date(log.sentAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <form onSubmit={handleProfileSave} className="card max-w-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Profile Settings</h2>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Full Name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Email (Read Only)</label>
            <input type="email" value={currentUser?.email || ''} disabled className="input-field opacity-60" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Phone</label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">City</label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            <FiCheckCircle /> Save Changes
          </button>
        </form>
      )}

      {/* Cancel Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Confirm Ticket Cancellation"
      >
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Are you sure you want to cancel PNR <strong>{cancelTarget.id}</strong> for{' '}
              <strong>
                {cancelTarget.source} to {cancelTarget.destination}
              </strong>
              ?
            </p>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-800 dark:text-emerald-300">
              Estimated Refund: <strong>{formatCurrency(cancelTarget.totalAmount)}</strong> (will be credited in 3–5 business days).
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setCancelTarget(null)} className="btn-secondary">
                Keep Ticket
              </button>
              <button type="button" onClick={confirmCancel} className="btn-primary bg-rose-600">
                Confirm Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>

      <DeliveryModal
        isOpen={Boolean(deliveryTarget)}
        onClose={() => setDeliveryTarget(null)}
        booking={deliveryTarget}
        initialChannel="WhatsApp"
      />
    </div>
  );
}
