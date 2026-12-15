import React, { useState } from 'react';
import { FiBell, FiCheck, FiTrash2, FiTag, FiBookmark, FiInfo } from 'react-icons/fi';
import { useApp } from '../context/AppContext';

export default function Notifications() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  } = useApp();

  const [filter, setFilter] = useState('all');

  const visible =
    filter === 'all'
      ? notifications
      : notifications.filter((n) => n.type === filter);

  const getIcon = (type) => {
    if (type === 'booking') return <FiBookmark className="text-emerald-600" />;
    if (type === 'offer') return <FiTag className="text-rose-600" />;
    return <FiInfo className="text-sky-600" />;
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <FiBell className="text-rose-600" /> Notifications
            {unreadCount > 0 && (
              <span className="badge bg-rose-600 text-white">{unreadCount} unread</span>
            )}
          </h1>
          <p className="text-sm text-slate-500">
            Stay updated with booking confirmations, trip reminders, and promo alerts.
          </p>
        </div>

        {unreadCount > 0 && (
          <button type="button" onClick={markAllNotificationsRead} className="btn-secondary text-xs">
            <FiCheck /> Mark all read
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All' },
          { id: 'booking', label: 'Bookings' },
          { id: 'offer', label: 'Offers' },
          { id: 'reminder', label: 'Reminders' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
              filter === f.id
                ? 'bg-rose-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-500">
            No notifications to display.
          </div>
        ) : (
          visible.map((n) => (
            <div
              key={n.id}
              className={`card p-4 flex items-start justify-between gap-4 ${
                !n.read ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50/40 dark:bg-rose-950/20' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                  {getIcon(n.type)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</h3>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-rose-600" />}
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                  <p className="mt-1.5 text-xs text-slate-400">{n.time}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    title="Mark as read"
                    className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    <FiCheck className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteNotification(n.id)}
                  title="Delete notification"
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
