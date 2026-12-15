import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FiUsers,
  FiBookmark,
  FiTrendingUp,
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiMap,
  FiEye,
} from 'react-icons/fi';
import { FaBus } from 'react-icons/fa';
import Modal from '../components/ui/Modal';
import Pagination from '../components/ui/Pagination';
import { useApp } from '../context/AppContext';
import { usePagination } from '../hooks';
import { formatCurrency, formatDate } from '../utils';

const EMPTY_BUS = {
  operator: 'BUSGO Travels',
  busName: 'BUSGO BharatBenz Sleeper (1+2)',
  busNumber: '',
  type: 'AC Sleeper',
  source: 'Delhi',
  destination: 'Ludhiana',
  departureTime: '22:00',
  arrivalTime: '05:00',
  duration: '7h 00m',
  price: 900,
  rating: 4.8,
};

const EMPTY_ROUTE = {
  source: '',
  destination: '',
  distance: '',
  duration: '',
  startingFare: 499,
  status: 'Active',
};

export default function Admin() {
  const {
    users,
    buses,
    addBus,
    updateBus,
    deleteBus,
    routes,
    addRoute,
    updateRoute,
    deleteRoute,
    bookings,
    updateBookingStatus,
  } = useApp();

  const [activeTab, setActiveTab] = useState('buses');

  // Bus Management State
  const [busSearch, setBusSearch] = useState('');
  const [busModalOpen, setBusModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState(null);
  const [busForm, setBusForm] = useState(EMPTY_BUS);

  // Booking Management State
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All');

  // Route Management State
  const [routeSearch, setRouteSearch] = useState('');
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [routeForm, setRouteForm] = useState(EMPTY_ROUTE);

  const totalRevenue = useMemo(
    () =>
      bookings
        .filter((b) => b.status !== 'Cancelled')
        .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0),
    [bookings]
  );

  // Filtered Buses + Pagination
  const filteredBuses = useMemo(() => {
    const q = busSearch.trim().toLowerCase();
    if (!q) return buses;
    return buses.filter(
      (b) =>
        b.id.toLowerCase().includes(q) ||
        (b.busNumber || '').toLowerCase().includes(q) ||
        b.operator.toLowerCase().includes(q) ||
        b.source.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q) ||
        b.type.toLowerCase().includes(q)
    );
  }, [buses, busSearch]);

  const busPagination = usePagination(filteredBuses, 8);

  // Filtered Bookings + Pagination
  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'All' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.operator.toLowerCase().includes(q) ||
        b.source.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q) ||
        b.userEmail?.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const bookingPagination = usePagination(filteredBookings, 6);

  // Filtered Routes + Pagination
  const filteredRoutes = useMemo(() => {
    const q = routeSearch.trim().toLowerCase();
    if (!q) return routes;
    return routes.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q) ||
        (r.region || '').toLowerCase().includes(q)
    );
  }, [routes, routeSearch]);

  const routePagination = usePagination(filteredRoutes, 9);

  const openAddBus = () => {
    setEditingBus(null);
    setBusForm(EMPTY_BUS);
    setBusModalOpen(true);
  };

  const openEditBus = (bus) => {
    setEditingBus(bus);
    setBusForm({
      operator: 'BUSGO Travels',
      busName: bus.busName,
      busNumber: bus.busNumber || '',
      type: bus.type,
      source: bus.source,
      destination: bus.destination,
      departureTime: bus.departureTime,
      arrivalTime: bus.arrivalTime,
      duration: bus.duration,
      price: bus.price,
      rating: bus.rating,
    });
    setBusModalOpen(true);
  };

  const handleSaveBus = (e) => {
    e.preventDefault();
    if (!busForm.source.trim() || !busForm.destination.trim()) return;
    const payload = { ...busForm, operator: 'BUSGO Travels', tagline: 'Apni Bus, Apna Safar' };
    if (editingBus) {
      updateBus(editingBus.id, payload);
    } else {
      addBus(payload);
    }
    setBusModalOpen(false);
  };

  const openAddRoute = () => {
    setEditingRoute(null);
    setRouteForm(EMPTY_ROUTE);
    setRouteModalOpen(true);
  };

  const openEditRoute = (route) => {
    setEditingRoute(route);
    setRouteForm({
      source: route.source,
      destination: route.destination,
      distance: route.distance,
      duration: route.duration,
      startingFare: route.startingFare,
      status: route.status,
    });
    setRouteModalOpen(true);
  };

  const handleSaveRoute = (e) => {
    e.preventDefault();
    if (!routeForm.source.trim() || !routeForm.destination.trim()) return;
    if (editingRoute) {
      updateRoute(editingRoute.id, routeForm);
    } else {
      addRoute(routeForm);
    }
    setRouteModalOpen(false);
  };

  const stats = [
    { label: 'Total Users', value: users.length, icon: <FiUsers className="h-5 w-5 text-indigo-600" /> },
    { label: 'Total Bookings', value: bookings.length, icon: <FiBookmark className="h-5 w-5 text-rose-600" /> },
    { label: 'Total Revenue', value: formatCurrency(totalRevenue), icon: <FiTrendingUp className="h-5 w-5 text-emerald-600" /> },
    { label: 'Active Buses', value: buses.length, icon: <FaBus className="h-5 w-5 text-amber-600" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Admin Control Center
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            BusGo Management Panel
          </h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={openAddBus} className="btn-primary">
            <FiPlus /> Add Bus
          </button>
          <button type="button" onClick={openAddRoute} className="btn-secondary">
            <FiPlus /> Add Route
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">{s.label}</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">{s.value}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
              {s.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'buses', label: `Bus Management (${buses.length})`, icon: <FaBus /> },
          { id: 'bookings', label: `Booking Management (${bookings.length})`, icon: <FiBookmark /> },
          { id: 'routes', label: `Route Management (${routes.length})`, icon: <FiMap /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Bus Management */}
      {activeTab === 'buses' && (
        <div className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={busSearch}
                onChange={(e) => {
                  setBusSearch(e.target.value);
                  busPagination.setCurrentPage(1);
                }}
                placeholder="Search by ID, operator, route..."
                className="input-field pl-10"
              />
            </div>
            <button type="button" onClick={openAddBus} className="btn-primary">
              <FiPlus /> New Bus
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">ID &amp; Bus No.</th>
                  <th className="px-4 py-3">Operator &amp; Coach</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Timing</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Fare</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {busPagination.paginatedItems.map((bus) => (
                  <tr key={bus.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs font-bold">
                      <p>{bus.id}</p>
                      {bus.busNumber && (
                        <span className="mt-1 inline-block rounded bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900 dark:text-amber-200">
                          {bus.busNumber}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">{bus.operator}</p>
                      <p className="text-xs text-slate-400">{bus.busName}</p>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {bus.source} to {bus.destination}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {bus.departureTime} – {bus.arrivalTime} ({bus.duration})
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {bus.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold">{formatCurrency(bus.price)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditBus(bus)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600"
                          title="Edit bus"
                        >
                          <FiEdit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBus(bus.id)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600"
                          title="Delete bus"
                        >
                          <FiTrash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={busPagination.currentPage}
            totalPages={busPagination.totalPages}
            totalItems={busPagination.totalItems}
            onPageChange={busPagination.goToPage}
          />
        </div>
      )}

      {/* Booking Management */}
      {activeTab === 'bookings' && (
        <div className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={bookingSearch}
                onChange={(e) => {
                  setBookingSearch(e.target.value);
                  bookingPagination.setCurrentPage(1);
                }}
                placeholder="Search PNR, email, route..."
                className="input-field pl-10"
              />
            </div>

            <select
              value={bookingStatusFilter}
              onChange={(e) => {
                setBookingStatusFilter(e.target.value);
                bookingPagination.setCurrentPage(1);
              }}
              className="input-field w-44"
            >
              <option value="All">All Statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">PNR</th>
                  <th className="px-4 py-3">Passenger / Email</th>
                  <th className="px-4 py-3">Route &amp; Date</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ticket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {bookingPagination.paginatedItems.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs font-bold">{b.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{b.passengers?.[0]?.name || 'Guest'}</p>
                      <p className="text-xs text-slate-400">{b.userEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        {b.source} to {b.destination}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatDate(b.travelDate)} • {b.operator}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-bold">{b.seats?.join(', ')}</td>
                    <td className="px-4 py-3 font-bold">{formatCurrency(b.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <select
                        value={b.status}
                        onChange={(e) => updateBookingStatus(b.id, e.target.value)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-bold"
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/ticket/${b.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                      >
                        <FiEye /> View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={bookingPagination.currentPage}
            totalPages={bookingPagination.totalPages}
            totalItems={bookingPagination.totalItems}
            onPageChange={bookingPagination.goToPage}
          />
        </div>
      )}

      {/* Route Management */}
      {activeTab === 'routes' && (
        <div className="space-y-4">
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={routeSearch}
                onChange={(e) => {
                  setRouteSearch(e.target.value);
                  routePagination.setCurrentPage(1);
                }}
                placeholder="Search routes by city or region..."
                className="input-field pl-10"
              />
            </div>
            <button type="button" onClick={openAddRoute} className="btn-primary">
              <FiPlus /> Add Route
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {routePagination.paginatedItems.map((route) => (
              <div key={route.id} className="card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400">{route.id}</span>
                    {route.region && (
                      <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {route.region}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateRoute(route.id, {
                        status: route.status === 'Active' ? 'Paused' : 'Active',
                      })
                    }
                    className={`badge cursor-pointer ${
                      route.status === 'Active'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {route.status}
                  </button>
                </div>
                <h3 className="text-lg font-extrabold">
                  {route.source} to {route.destination}
                </h3>
                <p className="text-xs text-slate-500">
                  {route.distance} • {route.duration} • From {formatCurrency(route.startingFare)}
                </p>
                <div className="flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditRoute(route)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <FiEdit2 /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteRoute(route.id)}
                    className="rounded-xl border border-rose-200 dark:border-rose-900 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="card px-5 pb-4">
            <Pagination
              currentPage={routePagination.currentPage}
              totalPages={routePagination.totalPages}
              totalItems={routePagination.totalItems}
              onPageChange={routePagination.goToPage}
            />
          </div>
        </div>
      )}

      {/* Add/Edit Bus Modal */}
      <Modal
        isOpen={busModalOpen}
        onClose={() => setBusModalOpen(false)}
        title={editingBus ? `Edit Bus (${editingBus.id})` : 'Add New Bus'}
      >
        <form onSubmit={handleSaveBus} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Operator Name</label>
              <input
                type="text"
                readOnly
                value="BUSGO Travels"
                className="input-field bg-slate-100 dark:bg-slate-800 font-bold text-rose-600 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Bus Model</label>
              <input
                type="text"
                required
                value={busForm.busName}
                onChange={(e) => setBusForm((p) => ({ ...p, busName: e.target.value }))}
                placeholder="BUSGO BharatBenz Sleeper (1+2)"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
              Vehicle Bus No. (Optional — auto-generated e.g. BUSGO-450)
            </label>
            <input
              type="text"
              value={busForm.busNumber}
              onChange={(e) => setBusForm((p) => ({ ...p, busNumber: e.target.value.toUpperCase() }))}
              placeholder="e.g. BUSGO-450"
              className="input-field font-mono uppercase"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Source City</label>
              <input
                type="text"
                required
                value={busForm.source}
                onChange={(e) => setBusForm((p) => ({ ...p, source: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Destination City</label>
              <input
                type="text"
                required
                value={busForm.destination}
                onChange={(e) => setBusForm((p) => ({ ...p, destination: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Bus Type</label>
              <select
                value={busForm.type}
                onChange={(e) => setBusForm((p) => ({ ...p, type: e.target.value }))}
                className="input-field"
              >
                <option value="AC Sleeper">AC Sleeper</option>
                <option value="Sleeper">Sleeper</option>
                <option value="Volvo Multi-Axle">Volvo Multi-Axle</option>
                <option value="AC Seater">AC Seater</option>
                <option value="Non-AC Sleeper">Non-AC Sleeper</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Fare (Rs.)</label>
              <input
                type="number"
                required
                min={200}
                value={busForm.price}
                onChange={(e) => setBusForm((p) => ({ ...p, price: Number(e.target.value) }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Duration</label>
              <input
                type="text"
                value={busForm.duration}
                onChange={(e) => setBusForm((p) => ({ ...p, duration: e.target.value }))}
                placeholder="6h 30m"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Departure</label>
              <input
                type="time"
                value={busForm.departureTime}
                onChange={(e) => setBusForm((p) => ({ ...p, departureTime: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Arrival</label>
              <input
                type="time"
                value={busForm.arrivalTime}
                onChange={(e) => setBusForm((p) => ({ ...p, arrivalTime: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setBusModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingBus ? 'Update Bus' : 'Create Bus'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Route Modal */}
      <Modal
        isOpen={routeModalOpen}
        onClose={() => setRouteModalOpen(false)}
        title={editingRoute ? `Edit Route (${editingRoute.id})` : 'Add New Route'}
      >
        <form onSubmit={handleSaveRoute} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Source</label>
              <input
                type="text"
                required
                value={routeForm.source}
                onChange={(e) => setRouteForm((p) => ({ ...p, source: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Destination</label>
              <input
                type="text"
                required
                value={routeForm.destination}
                onChange={(e) => setRouteForm((p) => ({ ...p, destination: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Distance</label>
              <input
                type="text"
                value={routeForm.distance}
                onChange={(e) => setRouteForm((p) => ({ ...p, distance: e.target.value }))}
                placeholder="280 km"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Duration</label>
              <input
                type="text"
                value={routeForm.duration}
                onChange={(e) => setRouteForm((p) => ({ ...p, duration: e.target.value }))}
                placeholder="5h 30m"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Min Fare</label>
              <input
                type="number"
                value={routeForm.startingFare}
                onChange={(e) => setRouteForm((p) => ({ ...p, startingFare: Number(e.target.value) }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setRouteModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingRoute ? 'Update Route' : 'Add Route'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
