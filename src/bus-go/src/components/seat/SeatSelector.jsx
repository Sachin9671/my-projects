import React, { useState } from 'react';
import { GiSteeringWheel } from 'react-icons/gi';
import { FaFemale } from 'react-icons/fa';
import { formatCurrency } from '../../utils';

function CurtainIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 4h18" />
      <path d="M5 4c0 5 1 9 3 12l-2 4" />
      <path d="M9 4c0 4-.5 7.5-2 10" />
      <path d="M19 4c0 5-1 9-3 12l2 4" />
      <path d="M15 4c0 4 .5 7.5 2 10" />
    </svg>
  );
}

function SleeperBerth({ seat, isSelected, onToggleSeat }) {
  const isBooked = seat.status === 'booked';
  const isLadies = seat.type === 'ladies';

  let cardStyle =
    'bg-white dark:bg-slate-900 border-emerald-400/90 dark:border-emerald-700 text-slate-800 dark:text-slate-100 hover:border-rose-500 hover:shadow-sm';
  let pillowStyle = 'bg-emerald-100 dark:bg-emerald-950/60';

  if (isBooked) {
    cardStyle =
      'cursor-not-allowed bg-slate-200/90 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-500';
    pillowStyle = 'bg-slate-300 dark:bg-slate-700';
  } else if (isSelected) {
    cardStyle =
      'bg-rose-600 border-rose-700 text-white shadow-md shadow-rose-600/30 scale-[1.03]';
    pillowStyle = 'bg-rose-400/60';
  } else if (isLadies) {
    cardStyle =
      'bg-pink-50 dark:bg-pink-950/30 border-pink-400 dark:border-pink-700 text-pink-800 dark:text-pink-200 hover:bg-pink-100 dark:hover:bg-pink-900/40';
    pillowStyle = 'bg-pink-200 dark:bg-pink-900/60';
  }

  return (
    <button
      type="button"
      disabled={isBooked}
      onClick={() => onToggleSeat(seat.number)}
      title={`Berth ${seat.number} • ${seat.deck === 'lower' ? 'Lower' : 'Upper'} ${
        seat.position === 'single' ? 'Single' : 'Double'
      } • ${formatCurrency(seat.price)} (${seat.status})`}
      className={`relative flex h-20 w-[68px] flex-col items-center justify-between rounded-xl border-2 px-1.5 py-1.5 text-xs font-bold transition-all ${cardStyle}`}
    >
      {/* Top Curtain + Berth Type */}
      <div className="flex w-full items-center justify-between text-[9px]">
        <span className="inline-flex items-center gap-0.5 opacity-85" title="Privacy Curtain">
          <CurtainIcon className="h-3 w-3" />
        </span>
        {isLadies ? (
          <FaFemale className="h-3 w-3" title="Ladies Berth" />
        ) : (
          <span className="uppercase tracking-tighter opacity-70">
            {seat.position === 'single' ? '1×' : '2×'}
          </span>
        )}
      </div>

      {/* Berth Number & Price */}
      <div className="text-center leading-tight">
        <div className="text-xs font-extrabold">{seat.number}</div>
        <div
          className={`text-[10px] font-bold ${
            isSelected
              ? 'text-amber-200'
              : isBooked
                ? 'text-slate-400'
                : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {formatCurrency(seat.price)}
        </div>
      </div>

      {/* Pillow / Headrest Bar */}
      <div className={`h-1.5 w-10 rounded-full ${pillowStyle}`} />
    </button>
  );
}

export default function SeatSelector({
  seats = [],
  selectedSeats = [],
  onToggleSeat,
  maxSeats = 6,
  busType = 'AC Sleeper',
}) {
  const isSleeper = /sleeper/i.test(busType);
  const [deckView, setDeckView] = useState('both'); // 'both' | 'lower' | 'upper'

  const lowerSeats = seats.filter((s) => s.deck === 'lower');
  const upperSeats = seats.filter((s) => s.deck === 'upper');

  const getBerthRate = (deck, pos) =>
    seats.find((s) => s.deck === deck && s.position === pos)?.price;

  const lowerSinglePrice = getBerthRate('lower', 'single');
  const lowerDoublePrice = getBerthRate('lower', 'double');
  const upperSinglePrice = getBerthRate('upper', 'single');
  const upperDoublePrice = getBerthRate('upper', 'double');

  const getSeatStyles = (seat) => {
    const isSelected = selectedSeats.includes(seat.number);
    if (seat.status === 'booked') {
      return 'cursor-not-allowed bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-600';
    }
    if (isSelected) {
      return 'bg-rose-600 border-rose-600 text-white shadow-md shadow-rose-600/25 scale-[1.03]';
    }
    if (seat.type === 'ladies') {
      return 'bg-pink-50 dark:bg-pink-950/30 border-pink-400 dark:border-pink-700 text-pink-700 dark:text-pink-300 hover:bg-pink-100 dark:hover:bg-pink-900/40';
    }
    return 'bg-white dark:bg-slate-900 border-emerald-400 dark:border-emerald-700 text-slate-700 dark:text-slate-200 hover:border-rose-500 hover:text-rose-600';
  };

  const chunkSleeperRows = (list) => {
    const rows = [];
    for (let i = 0; i < list.length; i += 3) {
      rows.push(list.slice(i, i + 3));
    }
    return rows;
  };

  const renderSleeperDeck = (deckName, deckSeats) => {
    const rows = chunkSleeperRows(deckSeats);
    const isLower = deckName === 'lower';
    const availableCount = deckSeats.filter((s) => s.status === 'available').length;

    return (
      <div className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3">
        {/* Deck Header */}
        <div className="flex items-center justify-between border-b border-dashed border-slate-300 dark:border-slate-700 pb-2.5">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              {isLower ? 'Lower Deck' : 'Upper Deck'}
            </span>
            <p className="text-[10px] font-semibold text-slate-500">
              {availableCount} berths left • 1+2 IntrCity Layout
            </p>
          </div>
          {isLower ? (
            <div className="flex items-center gap-1 text-slate-400">
              <span className="text-[10px] font-bold uppercase">Driver</span>
              <GiSteeringWheel className="h-5 w-5" />
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
              <CurtainIcon className="h-3 w-3" /> Privacy Curtains
            </span>
          )}
        </div>

        {/* Column Labels: Single Left | Aisle | Double Right */}
        <div className="flex items-center justify-between px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span className="w-[68px] text-center">Single (L)</span>
          <span className="text-slate-300 dark:text-slate-700">Aisle</span>
          <span className="w-[144px] text-center">Double (R)</span>
        </div>

        {/* Berth Rows */}
        <div className="space-y-2.5">
          {rows.map((row, rIdx) => (
            <div key={rIdx} className="flex items-center justify-between gap-2">
              {row[0] && (
                <SleeperBerth
                  seat={row[0]}
                  isSelected={selectedSeats.includes(row[0].number)}
                  onToggleSeat={onToggleSeat}
                />
              )}

              <div className="flex flex-col items-center justify-center text-[10px] text-slate-300 dark:text-slate-700">
                <span>•</span>
              </div>

              <div className="flex gap-2">
                {[row[1], row[2]].map(
                  (seat) =>
                    seat && (
                      <SleeperBerth
                        key={seat.id}
                        seat={seat}
                        isSelected={selectedSeats.includes(seat.number)}
                        onToggleSeat={onToggleSeat}
                      />
                    )
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Seater rows (4 columns: 2 left + aisle + 2 right)
  const seaterRows = [];
  if (!isSleeper) {
    for (let i = 0; i < seats.length; i += 4) {
      seaterRows.push(seats.slice(i, i + 4));
    }
  }

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs font-medium">
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border-2 border-emerald-400 bg-white dark:bg-slate-900" />
          Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded bg-rose-600" />
          Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded bg-slate-300 dark:bg-slate-700" />
          Booked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border-2 border-pink-400 bg-pink-100 dark:bg-pink-950" />
          Ladies
        </span>
        {isSleeper && (
          <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold">
            <CurtainIcon className="h-3.5 w-3.5" /> Curtain Berth
          </span>
        )}
        <span className="ml-auto text-slate-500 dark:text-slate-400">
          Max {maxSeats} seats
        </span>
      </div>

      {/* Sleeper Berth Price Matrix & Deck View Switcher */}
      {isSleeper && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
              <p className="text-slate-400 font-semibold">Lower Single (L)</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(lowerSinglePrice)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
              <p className="text-slate-400 font-semibold">Lower Double (R)</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(lowerDoublePrice)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
              <p className="text-slate-400 font-semibold">Upper Single (L)</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(upperSinglePrice)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
              <p className="text-slate-400 font-semibold">Upper Double (R)</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(upperDoublePrice)}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            {[
              { id: 'both', label: 'Both Decks (Lower + Upper)' },
              { id: 'lower', label: 'Lower Deck (L1–L18)' },
              { id: 'upper', label: 'Upper Deck (U1–U18)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDeckView(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  deckView === tab.id
                    ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bus Layout Body */}
      {isSleeper ? (
        <div
          className={`grid gap-4 ${
            deckView === 'both' ? 'grid-cols-1 xl:grid-cols-2' : 'mx-auto max-w-md grid-cols-1'
          }`}
        >
          {(deckView === 'both' || deckView === 'lower') && renderSleeperDeck('lower', lowerSeats)}
          {(deckView === 'both' || deckView === 'upper') && renderSleeperDeck('upper', upperSeats)}
        </div>
      ) : (
        <div className="mx-auto max-w-md rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/50 p-5">
          <div className="mb-5 flex items-center justify-between border-b border-dashed border-slate-300 dark:border-slate-700 pb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Front / Entry Door
            </span>
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="text-[11px] font-semibold">Driver</span>
              <GiSteeringWheel className="h-6 w-6" />
            </div>
          </div>

          <div className="space-y-3">
            {seaterRows.map((row, rIdx) => (
              <div key={rIdx} className="flex items-center justify-between gap-2">
                <div className="flex gap-2">
                  {[row[0], row[1]].map(
                    (seat) =>
                      seat && (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={seat.status === 'booked'}
                          onClick={() => onToggleSeat(seat.number)}
                          title={`Seat ${seat.number} • ${formatCurrency(seat.price)} (${seat.status})`}
                          className={`relative flex h-12 w-12 flex-col items-center justify-center rounded-xl border-2 text-xs font-bold transition-all ${getSeatStyles(
                            seat
                          )}`}
                        >
                          <span>{seat.number}</span>
                          {seat.type === 'ladies' && <FaFemale className="h-2.5 w-2.5" />}
                        </button>
                      )
                  )}
                </div>

                <div className="w-6 text-center text-[10px] text-slate-300 dark:text-slate-700">
                  |
                </div>

                <div className="flex gap-2">
                  {[row[2], row[3]].map(
                    (seat) =>
                      seat && (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={seat.status === 'booked'}
                          onClick={() => onToggleSeat(seat.number)}
                          title={`Seat ${seat.number} • ${formatCurrency(seat.price)} (${seat.status})`}
                          className={`relative flex h-12 w-12 flex-col items-center justify-center rounded-xl border-2 text-xs font-bold transition-all ${getSeatStyles(
                            seat
                          )}`}
                        >
                          <span>{seat.number}</span>
                          {seat.type === 'ladies' && <FaFemale className="h-2.5 w-2.5" />}
                        </button>
                      )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
