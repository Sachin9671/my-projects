import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { FiDownload } from 'react-icons/fi';
import { buildTicketQrPayload } from '../../utils';

export default function TicketQRCode({ booking, size = 124, showDownload = false }) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  const payload = useMemo(() => buildTicketQrPayload(booking), [booking]);

  useEffect(() => {
    let active = true;
    if (!payload) return undefined;

    QRCode.toDataURL(payload, {
      width: 260,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [payload]);

  const handleDownloadQr = () => {
    if (!qrDataUrl || !booking?.id) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `BUSGO-QR-${booking.id}.png`;
    link.click();
  };

  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white p-3 text-slate-900">
      {qrDataUrl ? (
        <img
          src={qrDataUrl}
          alt={`QR Code for PNR ${booking?.id || ''}`}
          style={{ width: size, height: size }}
          className="rounded-lg"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="flex items-center justify-center rounded-lg bg-slate-100 text-[10px] font-bold text-slate-400"
        >
          Generating QR...
        </div>
      )}
      <span className="mt-1.5 font-mono text-[10px] font-extrabold tracking-widest text-slate-700">
        {booking?.id} • {(booking?.seats || []).join(',')}
      </span>
      <span className="text-[9px] font-semibold text-slate-400">
        Show this QR to conductor
      </span>
      {showDownload && qrDataUrl && (
        <button
          type="button"
          onClick={handleDownloadQr}
          className="no-print mt-1.5 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-200"
        >
          <FiDownload className="h-3 w-3" /> Save QR
        </button>
      )}
    </div>
  );
}
