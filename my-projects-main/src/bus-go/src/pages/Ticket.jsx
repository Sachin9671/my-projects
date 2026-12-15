import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import ETicket from '../components/ticket/ETicket';
import { useApp } from '../context/AppContext';

export default function Ticket() {
  const { id } = useParams();
  const { bookings } = useApp();

  const booking = bookings.find((b) => b.id === id);

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Ticket Not Found</h1>
        <p className="text-sm text-slate-500">We could not locate booking reference {id}.</p>
        <Link to="/dashboard" className="btn-primary">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-5">
      <Link
        to="/dashboard"
        className="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600"
      >
        <FiArrowLeft /> Back to My Bookings
      </Link>
      <ETicket booking={booking} />
    </div>
  );
}
