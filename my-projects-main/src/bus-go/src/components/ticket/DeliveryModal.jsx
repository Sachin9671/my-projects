import React, { useEffect, useState } from 'react';
import {
  FiSend,
  FiCheckCircle,
  FiExternalLink,
} from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import Modal from '../ui/Modal';
import { useApp } from '../../context/AppContext';
import {
  buildBoardingPassMessage,
  getWhatsAppUrl,
  normalizePhone10,
} from '../../utils';

export default function DeliveryModal({
  isOpen,
  onClose,
  booking,
  customMessage = '',
  title = 'Send Ticket on WhatsApp',
}) {
  const { currentUser, deliveryLogs, deliverTicket } = useApp();

  const [phone, setPhone] = useState(
    normalizePhone10(booking?.whatsappNumber || booking?.contactPhone || currentUser?.phone || '9876543210')
  );
  const [messageText, setMessageText] = useState('');
  const [lastReceipt, setLastReceipt] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setLastReceipt(null);
    setPhone(
      normalizePhone10(
        booking?.whatsappNumber || booking?.contactPhone || currentUser?.phone || '9876543210'
      )
    );
    if (customMessage) {
      setMessageText(customMessage);
    } else if (booking) {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const trackRef = booking.id || booking.busNumber;
      const trackUrl = origin
        ? `${origin}/track/${encodeURIComponent(trackRef)}`
        : `https://busgo.app/track/${encodeURIComponent(trackRef)}`;
      setMessageText(buildBoardingPassMessage(booking, trackUrl));
    }
  }, [isOpen, booking, customMessage, currentUser]);

  const recentForBooking = deliveryLogs
    .filter((log) => log.channel === 'WhatsApp' && (booking?.id ? log.bookingId === booking.id : true))
    .slice(0, 3);

  const handleDeliver = (openNative = false) => {
    const res = deliverTicket({
      booking,
      channel: 'WhatsApp',
      phone,
      customMessage: messageText,
      openNative,
    });
    if (res.success) {
      setLastReceipt(res.receipts[0]);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-xl">
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          <FaWhatsapp className="h-4 w-4 text-emerald-600 shrink-0" />
          WhatsApp Instant Ticket &amp; Live Tracking Delivery
        </div>

        {/* Recipient WhatsApp Number */}
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
            WhatsApp Mobile Number (+91)
          </label>
          <div className="flex items-center gap-2">
            <span className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300">
              +91
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="9876543210"
              className="input-field font-mono"
            />
          </div>
        </div>

        {/* Editable WhatsApp Message Preview */}
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
            WhatsApp Ticket Message Preview
          </label>
          <textarea
            rows={8}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="input-field font-mono text-xs leading-relaxed"
          />
        </div>

        {/* Delivery Receipt Confirmation */}
        {lastReceipt && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-3 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
            <FiCheckCircle className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Ticket Sent on WhatsApp • Receipt #{lastReceipt.id}
              </p>
              <p className="mt-0.5 text-emerald-700 dark:text-emerald-300">
                {lastReceipt.summary}
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => handleDeliver(false)}
            className="btn-primary flex-1"
          >
            <FiSend className="h-4 w-4" />
            Send on WhatsApp
          </button>

          <a
            href={getWhatsAppUrl(phone, messageText)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              deliverTicket({ booking, channel: 'WhatsApp', phone, customMessage: messageText })
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            <FaWhatsapp className="h-4 w-4" />
            Open WhatsApp <FiExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Recent Delivery Logs */}
        {recentForBooking.length > 0 && (
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5">
            <p className="text-[11px] font-bold uppercase text-slate-400">
              Recent WhatsApp Delivery Receipts
            </p>
            {recentForBooking.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs"
              >
                <span className="text-slate-700 dark:text-slate-200 truncate pr-2">
                  <strong>WhatsApp</strong> to +91 {item.phone}
                </span>
                <span className="font-semibold text-emerald-600 shrink-0">
                  ✓✓ {item.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
