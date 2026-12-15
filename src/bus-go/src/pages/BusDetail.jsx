import React, { useState, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { FiArrowLeft, FiMapPin, FiClock, FiArrowRight, FiNavigation, FiBriefcase } from 'react-icons/fi';
import SeatSelector from '../components/seat/SeatSelector';
import RouteMap from '../components/map/RouteMap';
import StarRating from '../components/ui/StarRating';
import { BusGoBrandBadge, FacilityBadge } from '../components/bus/FacilityIcons';
import CrewAndVehicleCard from '../components/bus/CrewAndVehicleCard';
import { LUGGAGE_RULES } from '../data';
import { useApp } from '../context/AppContext';
import { calcSeatsTotal, formatCurrency, formatDate, getSeatPrice, getTodayISO } from '../utils';

export default function BusDetail() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { buses, bookingDraft, setBookingDraft, toast } = useApp();

  const bus = useMemo(() => buses.find((b) => b.id === id), [buses, id]);

  const travelDate = searchParams.get('date') || bookingDraft?.travelDate || getTodayISO();
  const requestedSeats = Math.min(6, Math.max(1, Number(searchParams.get('passengers')) || 1));

  const [maxSeats, setMaxSeats] = useState(Math.max(requestedSeats, 4));
  const [selectedSeats, setSelectedSeats] = useState(() => {
    if (!bus || bookingDraft?.busId !== bus.id || !Array.isArray(bookingDraft?.selectedSeats)) {
      return [];
    }
    const availableSet = new Set(
      (bus.seats || []).filter((s) => s.status === 'available').map((s) => s.number)
    );
    return bookingDraft.selectedSeats.filter((num) => availableSet.has(num));
  });
  const [boardingPoint, setBoardingPoint] = useState(
    bus?.boardingPoints?.[0]?.location || `${bus?.source} Main Bus Stand`
  );
  const [droppingPoint, setDroppingPoint] = useState(
    bus?.droppingPoints?.[0]?.location || `${bus?.destination} Central Bus Stand`
  );

  if (!bus) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Bus Not Found</h1>
        <p className="text-sm text-slate-500">The selected bus schedule could not be found.</p>
        <Link to="/search" className="btn-primary">
          Back to Search
        </Link>
      </div>
    );
  }

  const isSleeper = /sleeper/i.test(bus.type);

  const handleToggleSeat = (seatNumber) => {
    setSelectedSeats((prev) => {
      if (prev.includes(seatNumber)) {
        return prev.filter((s) => s !== seatNumber);
      }
      if (prev.length >= maxSeats) {
        toast.warning(`You can select up to ${maxSeats} ${isSleeper ? 'berths' : 'seats'}. Increase seat limit if needed.`);
        return prev;
      }
      return [...prev, seatNumber];
    });
  };

  const baseFare = calcSeatsTotal(bus, selectedSeats);

  const handleProceed = () => {
    if (selectedSeats.length === 0) {
      toast.error(`Please select at least 1 ${isSleeper ? 'berth' : 'seat'} to continue.`);
      return;
    }

    setBookingDraft({
      busId: bus.id,
      travelDate,
      selectedSeats,
      boardingPoint: boardingPoint || bus.boardingPoints?.[0]?.location,
      droppingPoint: droppingPoint || bus.droppingPoints?.[0]?.location,
      promoCode: '',
    });

    navigate(`/booking/${bus.id}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Breadcrumb Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600"
        >
          <FiArrowLeft /> Back to Search Results
        </button>
        <span className="text-xs font-semibold text-slate-500">
          Journey Date: <span className="text-slate-900 dark:text-white">{formatDate(travelDate, true)}</span>
        </span>
      </div>

      {/* Bus Summary Header */}
      <div className="card p-6 space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <BusGoBrandBadge size="lg" showTagline />
              {bus.busNumber && (
                <span className="inline-flex items-center rounded-lg border border-slate-900/20 bg-amber-300 px-2.5 py-0.5 font-mono text-xs font-extrabold text-slate-950">
                  BUS NO: {bus.busNumber}
                </span>
              )}
              <StarRating rating={bus.rating} reviewCount={bus.reviewCount} />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {bus.busName} • <strong className="text-rose-600">{bus.type}</strong> • Plate: <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{bus.numberPlate}</span> • Gate: {bus.gateNumber || 'Platform 4 • Gate A'}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(bus.amenities || []).map((a) => (
                <FacilityBadge key={a} name={a} />
              ))}
              <Link
                to={`/track/${encodeURIComponent(bus.busNumber || bus.id)}`}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
              >
                <FiNavigation className="h-3 w-3" /> Track Live Bus
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-6 rounded-2xl bg-slate-50 dark:bg-slate-800/70 px-5 py-4 shrink-0">
            <div>
              <p className="text-xl font-extrabold">{bus.departureTime}</p>
              <p className="text-xs text-slate-500">{bus.source}</p>
            </div>
            <div className="text-center">
              <p className="inline-flex items-center gap-1 text-xs text-slate-400">
                <FiClock className="h-3 w-3" /> {bus.duration}
              </p>
              <div className="my-1 h-0.5 w-16 bg-rose-500/40" />
              <p className="text-[10px] font-semibold text-slate-400">{bus.distance}</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-extrabold">{bus.arrivalTime}</p>
              <p className="text-xs text-slate-500">{bus.destination}</p>
            </div>
          </div>
        </div>

        {/* Driver + Conductor Full Profile + Bus Vehicle Specs */}
        <CrewAndVehicleCard bus={bus} />
      </div>

      {/* Seat Map & Summary Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Seat Selector */}
        <div className="card p-6 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {isSleeper ? 'Select Your Sleeper Berths (Lower & Upper Deck)' : 'Select Your Seats'}
              </h2>
              <p className="text-xs text-slate-500">
                {isSleeper
                  ? 'Single sleeper on left, double sleeper on right • Privacy curtains included'
                  : 'Click on available seats to add or remove them'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="seatLimit" className="text-xs font-semibold text-slate-500">
                Max {isSleeper ? 'Berths' : 'Seats'}:
              </label>
              <select
                id="seatLimit"
                value={maxSeats}
                onChange={(e) => {
                  const limit = Number(e.target.value);
                  setMaxSeats(limit);
                  setSelectedSeats((prev) => prev.slice(0, limit));
                }}
                className="input-field py-1.5 px-3 w-20 text-xs font-bold"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <SeatSelector
            seats={bus.seats}
            selectedSeats={selectedSeats}
            onToggleSeat={handleToggleSeat}
            maxSeats={maxSeats}
            busType={bus.type}
          />
        </div>

        {/* Boarding / Dropping, Luggage Note & Fare Box */}
        <div className="lg:col-span-5 space-y-5">
          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Boarding &amp; Dropping Points
            </h3>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                <FiMapPin className="text-rose-500" /> Boarding Point
              </label>
              <select
                value={boardingPoint}
                onChange={(e) => setBoardingPoint(e.target.value)}
                className="input-field"
              >
                {(bus.boardingPoints || []).map((bp, i) => (
                  <option key={i} value={bp.location}>
                    {bp.time} — {bp.location} ({bp.landmark})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                <FiMapPin className="text-emerald-500" /> Dropping Point
              </label>
              <select
                value={droppingPoint}
                onChange={(e) => setDroppingPoint(e.target.value)}
                className="input-field"
              >
                {(bus.droppingPoints || []).map((dp, i) => (
                  <option key={i} value={dp.location}>
                    {dp.time} — {dp.location} ({dp.landmark})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Luggage Allowance Preview */}
          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
              <FiBriefcase className="h-5 w-5" />
            </div>
            <div className="text-xs space-y-1">
              <p className="font-extrabold text-amber-950 dark:text-amber-200">
                Luggage Allowed: {LUGGAGE_RULES.freeKg} KG per passenger free
              </p>
              <p className="text-amber-800 dark:text-amber-300">
                {LUGGAGE_RULES.summary}
              </p>
            </div>
          </div>

          {/* Selection Summary */}
          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Fare Summary</h3>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Selected {isSleeper ? 'Berths' : 'Seats'}</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}
                </span>
              </div>
              {selectedSeats.length > 0 && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 space-y-1 text-xs">
                  {selectedSeats.map((num) => (
                    <div key={num} className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>{isSleeper ? `Berth ${num}` : `Seat ${num}`}</span>
                      <span className="font-bold">{formatCurrency(getSeatPrice(bus, num))}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-base">
                <span className="font-bold">Base Total</span>
                <span className="text-xl font-extrabold text-rose-600">{formatCurrency(baseFare)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleProceed}
              disabled={selectedSeats.length === 0}
              className="btn-primary w-full py-3"
            >
              Proceed to Passenger Details
              <FiArrowRight className="h-4 w-4" />
            </button>

            <p className="text-center text-[11px] text-slate-400">
              Select extra luggage weight &amp; apply promo codes like FIRST50 in the next step!
            </p>
          </div>

          {/* Route Corridor Map Preview */}
          <RouteMap
            mode="track"
            trackBus={bus}
            trackProgress={35}
            checkpoints={bus.routeCheckpoints || []}
            heightClass="h-[220px]"
          />
        </div>
      </div>
    </div>
  );
}
