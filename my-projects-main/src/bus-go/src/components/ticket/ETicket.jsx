import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiCheckCircle,
  FiMapPin,
  FiClock,
  FiNavigation,
  FiShield,
  FiBriefcase,
  FiDownload,
  FiExternalLink,
  FiShare2,
} from 'react-icons/fi';
import { FaBus, FaWhatsapp } from 'react-icons/fa';
import { MdRestaurantMenu } from 'react-icons/md';
import DeliveryModal from './DeliveryModal';
import TicketQRCode from './TicketQRCode';
import { useApp } from '../../context/AppContext';
import {
  buildBoardingPassMessage,
  formatCurrency,
  formatDate,
  generateBoardingPin,
  getBoardingTime,
  getWhatsAppUrl,
} from '../../utils';
import {
  getShareStats,
  issueShareLink,
  SHARE_LIMIT_MESSAGE,
  TRACK_CHANNEL_NAME,
} from '../../utils/liveShareSecurity';

function BoardingBarcode({ value = 'BG000000' }) {
  const bars = Array.from({ length: 32 }, (_, idx) => {
    const code = value.charCodeAt(idx % value.length) || 65;
    const width = ((code + idx) % 3) + 1;
    return { idx, width };
  });

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex h-6 items-stretch gap-[2px] rounded bg-white px-2 py-1 border border-slate-200">
        {bars.map((b) => (
          <span
            key={b.idx}
            className="bg-slate-900"
            style={{ width: `${b.width}px` }}
          />
        ))}
      </div>
      <span className="font-mono text-[9px] tracking-[0.2em] text-slate-400">
        {value}
      </span>
    </div>
  );
}

import { BRAND_NAME, BRAND_TAGLINE } from '../../data';
import { BusGoBrandBadge } from '../bus/FacilityIcons';

export default function ETicket({ booking }) {
  const { toast, buses, deliveryLogs } = useApp();
  const [deliveryModal, setDeliveryModal] = useState({ open: false, channel: 'WhatsApp' });
  const [shareVersion, setShareVersion] = useState(0);

  React.useEffect(() => {
    const refresh = () => setShareVersion((v) => v + 1);
    window.addEventListener('storage', refresh);
    let ch;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(TRACK_CHANNEL_NAME);
      ch.onmessage = refresh;
    }
    return () => {
      window.removeEventListener('storage', refresh);
      if (ch) ch.close();
    };
  }, []);

  const matchedBus = useMemo(
    () => (booking ? buses.find((b) => b.id === booking.busId) : null),
    [buses, booking]
  );
  const shareStats = useMemo(
    () => getShareStats(booking, matchedBus),
    [booking, matchedBus, shareVersion]
  );

  if (!booking) return null;

  const handleShareLiveLocation = () => {
    const res = issueShareLink({ booking, bus: matchedBus });
    setShareVersion((v) => v + 1);
    if (!res.allowed) {
      toast.error(res.message || SHARE_LIMIT_MESSAGE);
      return;
    }
    const msg = `Track my BUSGO bus (${busNumber}) live (${booking.source} to ${booking.destination}): ${res.url}\n(Link valid only for 2 family members until journey ends)`;
    window.open(getWhatsAppUrl('', msg), '_blank', 'noopener,noreferrer');
    toast.success(`Live location shared (${res.sharesUsed}/2). ${SHARE_LIMIT_MESSAGE}`);
  };
  const busNumber = booking.busNumber || matchedBus?.busNumber || booking.busId;
  const numberPlate = booking.numberPlate || matchedBus?.numberPlate || 'DL-01-BG-1010';
  const gateNumber = booking.gateNumber || matchedBus?.gateNumber || 'Platform 4 • Gate A';
  const boardingTime = booking.boardingTime || getBoardingTime(booking.departureTime);
  const boardingPin = booking.boardingPin || generateBoardingPin(`${booking.id}${busNumber}`);
  const loungeAccess = booking.loungeAccess || 'BUSGO Smart Lounge';
  const driverName = matchedBus?.driver?.name || matchedBus?.driverName || 'Rajesh Kumar';
  const driverPhone = matchedBus?.driver?.phone || matchedBus?.driverPhone || '9811245601';
  const conductorName = matchedBus?.conductor?.name || 'Manoj Kashyap';
  const conductorPhone = matchedBus?.conductor?.phone || '9811998801';
  const extraLuggageKg = Number(booking.extraLuggageKg) || 0;
  const luggageCharge = Number(booking.luggageCharge) || 0;
  const mealCharge = Number(booking.mealCharge ?? booking.selectedMeal?.totalPrice) || 0;
  const selectedMeal = booking.selectedMeal || null;

  const deliveryReceipts = deliveryLogs.filter(
    (d) => d.bookingId === booking.id && d.channel === 'WhatsApp'
  );

  const whatsappNumber = booking.whatsappNumber || booking.contactPhone || '';
  const whatsappMessage = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const trackUrl = origin
      ? `${origin}/track/${encodeURIComponent(booking.id)}`
      : `https://busgo.app/track/${encodeURIComponent(booking.id)}`;
    return buildBoardingPassMessage(
      { ...booking, busNumber, gateNumber, boardingTime },
      trackUrl
    );
  }, [booking, busNumber, gateNumber, boardingTime]);

  const handleDownloadPdf = () => {
    const prevTitle = document.title;
    document.title = `BUSGO-Ticket-${booking.id}`;
    toast.info('Select "Save as PDF" in the print dialog to download your ticket.');
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  const statusColors =
    booking.status === 'Confirmed'
      ? 'bg-emerald-500 text-white'
      : booking.status === 'Cancelled'
        ? 'bg-rose-500 text-white'
        : 'bg-sky-500 text-white';

  return (
    <>
      {/* Intercity SmartBus Two-Part Perforated Boarding Pass */}
      <div className="print-ticket card overflow-hidden border-2 border-slate-200 dark:border-slate-800">
        {/* Top SmartBus Banner */}
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-rose-700 px-6 py-4 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <FaBus className="h-5 w-5 text-amber-300" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
                {BRAND_NAME} • {BRAND_TAGLINE}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                <h2 className="text-lg sm:text-xl font-extrabold">PNR: {booking.id}</h2>
                <span className="inline-flex items-center rounded-md border border-slate-900 bg-amber-400 px-2.5 py-0.5 font-mono text-xs font-extrabold tracking-wider text-slate-950 shadow-sm">
                  BUS NO: {busNumber}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white backdrop-blur">
              <FiShield className="h-3.5 w-3.5 text-emerald-300" />
              {loungeAccess}
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusColors}`}>
              <FiCheckCircle className="h-3.5 w-3.5" />
              {booking.status === 'Confirmed' ? 'BOARDING PASS READY' : booking.status}
            </span>
          </div>
        </div>

        {/* Two-Column Perforated Pass Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* MAIN PASS (Left 8 cols) */}
          <div className="lg:col-span-8 p-6 space-y-5 lg:border-r-2 lg:border-dashed border-slate-200 dark:border-slate-700 relative">
            {/* Perforation Notches on Desktop */}
            <span className="hidden lg:block absolute -right-3 -top-3 h-6 w-6 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" />
            <span className="hidden lg:block absolute -right-3 -bottom-3 h-6 w-6 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" />

            {/* Route & Timing Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4">
              <div>
                <p className="text-[11px] uppercase font-semibold text-slate-400">From</p>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white">{booking.source}</p>
                <p className="text-sm font-bold text-rose-600">{booking.departureTime}</p>
              </div>
              <div className="text-center">
                <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <FiClock className="h-3.5 w-3.5" /> {booking.duration}
                </p>
                <div className="my-1.5 h-0.5 w-28 bg-gradient-to-r from-rose-500 to-emerald-500" />
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  {formatDate(booking.travelDate, true)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase font-semibold text-slate-400">To</p>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white">{booking.destination}</p>
                <p className="text-sm font-bold text-emerald-600">{booking.arrivalTime}</p>
              </div>
            </div>

            {/* SmartBus Boarding Info Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Boarding Opens</p>
                <p className="mt-0.5 text-sm font-extrabold text-rose-600">{boardingTime}</p>
                <p className="text-[11px] text-slate-500">15 mins prior</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Gate / Bay</p>
                <p className="mt-0.5 font-bold text-slate-900 dark:text-white">{gateNumber}</p>
                <p className="text-[11px] text-emerald-600 font-semibold">Express Entry</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Captain PIN</p>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                  #{boardingPin}
                </p>
                <p className="text-[11px] text-slate-500">Show to Marshal</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Luggage</p>
                <p className="mt-0.5 font-bold text-slate-900 dark:text-white flex items-center gap-1">
                  <FiBriefcase className="h-3.5 w-3.5 text-amber-500" /> 15 KG Free
                  {extraLuggageKg > 0 && ` + ${extraLuggageKg} KG`}
                </p>
                <p className="text-[11px] text-slate-500">
                  {extraLuggageKg > 0
                    ? `Extra charge: ${formatCurrency(luggageCharge)}`
                    : '2–3 KG extra @ Rs. 50/KG'}
                </p>
              </div>
            </div>

            {/* Operator, Crew & Terminals */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <BusGoBrandBadge size="sm" showTagline />
                  <span className="font-mono text-[10px] font-bold text-slate-500">{numberPlate}</span>
                </div>
                <p className="text-xs text-slate-500 pt-1">
                  {booking.busName} • {booking.busType}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Driver: <strong>{driverName}</strong> (+91 {driverPhone})
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Conductor: <strong>{conductorName}</strong> (+91 {conductorPhone})
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-400">Boarding &amp; Dropping Terminals</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 text-xs mt-0.5">
                  <FiMapPin className="text-rose-500 shrink-0" /> {booking.boardingPoint}
                </p>
                <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 text-xs mt-1">
                  <FiMapPin className="text-emerald-500 shrink-0" /> {booking.droppingPoint}
                </p>
              </div>
            </div>

            {/* Passenger Table */}
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Passenger &amp; Seat Manifest
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2">Passenger</th>
                      <th className="px-4 py-2">Age / Gender</th>
                      <th className="px-4 py-2 text-right">Seat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(booking.passengers || []).map((p, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2 font-semibold text-slate-900 dark:text-white">{p.name}</td>
                        <td className="px-4 py-2 text-xs text-slate-600 dark:text-slate-300">
                          {p.age} yrs • {p.gender}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                            {p.seat || booking.seats?.[idx]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tax Invoice & Payment Verification */}
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-4 text-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/70 dark:border-emerald-800/60 pb-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
                  <FiCheckCircle className="text-emerald-600 h-4 w-4 shrink-0" />
                  <span>
                    <strong>{BRAND_NAME} Invoice</strong> • {booking.paymentMethod || 'UPI Verified'}
                    {booking.paymentRef && (
                      <span className="ml-1.5 font-mono text-[11px]">
                        • TXN: {booking.paymentRef}
                      </span>
                    )}
                  </span>
                </div>
                <span className="badge bg-emerald-600 text-white">PAID &amp; VERIFIED ✓</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <div>
                  <span className="text-slate-400 block">Base Fare</span>
                  <strong>{formatCurrency(booking.baseFare)}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Food / Meal</span>
                  <strong>
                    {selectedMeal
                      ? `${formatCurrency(mealCharge)} (${selectedMeal.name})`
                      : 'Rs. 0 (None)'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Extra Luggage</span>
                  <strong>{luggageCharge > 0 ? formatCurrency(luggageCharge) : 'Rs. 0 (15 KG Free)'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Promo Discount</span>
                  <strong className="text-emerald-600">- {formatCurrency(booking.discount || 0)}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">GST + Fee</span>
                  <strong>{formatCurrency((booking.tax || 0) + (booking.convenienceFee || 0))}</strong>
                </div>
                <div className="sm:text-right">
                  <span className="text-slate-400 block">Total Paid</span>
                  <strong className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(booking.totalAmount)}
                  </strong>
                </div>
              </div>
            </div>

            {deliveryReceipts.length > 0 && (
              <div className="no-print rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/60 dark:bg-sky-950/30 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-sky-800 dark:text-sky-300">
                  Delivered via {Array.from(new Set(deliveryReceipts.map((r) => r.channel))).join(' & ')} to +91{' '}
                  {deliveryReceipts[0].phone}
                </span>
                <span className="font-mono text-[11px] text-sky-700 dark:text-sky-400">
                  Receipt #{deliveryReceipts[0].id} ✓✓
                </span>
              </div>
            )}
          </div>

          {/* PERFORATED BOARDING STUB (Right 4 cols) */}
          <div className="lg:col-span-4 bg-slate-50/70 dark:bg-slate-900/60 p-6 flex flex-col justify-between gap-5 border-t-2 lg:border-t-0 border-dashed border-slate-200 dark:border-slate-700">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-600">
                  {BRAND_NAME} • Boarding Stub
                </span>
                <span className="font-mono text-xs font-bold text-slate-500">{booking.id}</span>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Operator</span>
                  <span className="font-extrabold text-rose-600">{BRAND_NAME}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Bus No.</span>
                  <span className="font-mono font-extrabold text-slate-900 dark:text-white">{busNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Seats</span>
                  <span className="font-extrabold text-rose-600">{(booking.seats || []).join(', ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Boarding</span>
                  <span className="font-bold">{boardingTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Captain PIN</span>
                  <span className="font-mono font-extrabold text-indigo-600 dark:text-indigo-400">#{boardingPin}</span>
                </div>
              </div>

              <div className="flex flex-col items-center gap-2.5 pt-1">
                <TicketQRCode booking={{ ...booking, busNumber }} showDownload />
                <BoardingBarcode value={`${booking.id}${booking.busId}`} />
                <p className="text-center text-[11px] text-slate-400">
                  Show this QR or PIN #{boardingPin} to Conductor
                </p>
              </div>
            </div>

            {/* Action Buttons (WhatsApp + PDF + Live Track) */}
            <div className="no-print grid grid-cols-2 gap-2 pt-2">
              <Link
                to={`/track/${encodeURIComponent(booking.id)}`}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
              >
                <FiNavigation className="h-3.5 w-3.5 text-rose-400" />
                Track Live Bus ({busNumber})
              </Link>
              <button
                type="button"
                onClick={handleShareLiveLocation}
                disabled={shareStats.expired || shareStats.usedCount >= 2}
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${
                  shareStats.expired || shareStats.usedCount >= 2
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                <FiShare2 className="h-3.5 w-3.5" />
                {shareStats.expired
                  ? 'Tracking Expired (Trip Over)'
                  : shareStats.usedCount >= 2
                    ? 'Share Limit Reached (2/2)'
                    : `SHARE LIVE LOCATION (${shareStats.usedCount}/2)`}
              </button>
              <p className="col-span-2 text-center text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                {SHARE_LIMIT_MESSAGE}
              </p>
              <a
                href={getWhatsAppUrl(whatsappNumber, whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors"
              >
                <FaWhatsapp className="h-3.5 w-3.5" /> Open WhatsApp <FiExternalLink className="h-3 w-3" />
              </a>
              <button
                type="button"
                onClick={() => setDeliveryModal({ open: true, channel: 'WhatsApp' })}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition-colors"
              >
                <FaWhatsapp className="h-3.5 w-3.5 text-emerald-600" /> Share Ticket
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="col-span-2 btn-primary py-2.5 px-3 text-xs"
              >
                <FiDownload className="h-3.5 w-3.5" /> Download Ticket as PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Meal Pass BELOW the Ticket (Show in Bus after payment) */}
      {selectedMeal && (
        <div className="print-ticket card overflow-hidden border-2 border-emerald-300 dark:border-emerald-800 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/70 dark:from-emerald-950/30 dark:via-slate-900 dark:to-amber-950/20 p-5">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-2xl border-2 border-white dark:border-slate-700 shadow-lg">
              <img
                src={selectedMeal.photo}
                alt={selectedMeal.name}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1.5 left-1.5 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white shadow">
                PAID ✓
              </span>
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                  <MdRestaurantMenu className="h-3.5 w-3.5" /> Bus Meal Pass
                </span>
                <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {selectedMeal.categoryLabel || 'Meal Included'}
                </span>
                {selectedMeal.quantity > 1 && (
                  <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Qty: {selectedMeal.quantity}
                  </span>
                )}
              </div>

              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                Your Meal: {selectedMeal.name}
                {selectedMeal.quantity > 1 ? ` (×${selectedMeal.quantity})` : ''}
              </h3>

              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Show this meal photo &amp; pass to the BUSGO bus staff / conductor onboard to receive your fresh meal.
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-xs">
                <span className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 font-mono font-bold text-slate-800 dark:text-slate-200">
                  PNR: {booking.id}
                </span>
                <span className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 font-mono font-bold text-slate-800 dark:text-slate-200">
                  Bus: {busNumber} • Seats: {(booking.seats || []).join(', ')}
                </span>
                <span className="rounded-lg bg-emerald-600/10 border border-emerald-300 dark:border-emerald-800 px-2.5 py-1 font-extrabold text-emerald-700 dark:text-emerald-300">
                  Meal Paid: {formatCurrency(mealCharge)} ({selectedMeal.distanceKm || 240} km)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <DeliveryModal
        isOpen={deliveryModal.open}
        onClose={() => setDeliveryModal((p) => ({ ...p, open: false }))}
        booking={{ ...booking, busNumber, gateNumber, boardingTime }}
        initialChannel={deliveryModal.channel}
      />
    </>
  );
}
