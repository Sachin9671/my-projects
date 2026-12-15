import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  FiSearch,
  FiNavigation,
  FiClock,
  FiPhone,
  FiPlay,
  FiPause,
  FiShare2,
  FiCheckCircle,
  FiArrowRight,
  FiLock,
  FiCopy,
  FiCrosshair,
  FiShield,
  FiAlertTriangle,
  FiUsers,
  FiLogIn,
} from 'react-icons/fi';
import { FaBus, FaWhatsapp } from 'react-icons/fa';
import RouteMap from '../components/map/RouteMap';
import DeliveryModal from '../components/ticket/DeliveryModal';
import { BusGoBrandBadge } from '../components/bus/FacilityIcons';
import { CITY_COORDS } from '../data';
import { useApp } from '../context/AppContext';
import {
  addMinutesFormatted,
  buildLiveTrackMessage,
  calcRoadDistanceKm,
  getWhatsAppUrl,
  makeCrewAvatar,
  parseDistanceKm,
  parseDurationMinutes,
} from '../utils';
import {
  expireShareRecord,
  getBookingShareToken,
  getOrCreateShareRecord,
  getShareStats,
  isBookingExpired,
  issueShareLink,
  MAX_SHARE_VIEWERS,
  registerShareViewer,
  SHARE_LIMIT_MESSAGE,
  TRACK_CHANNEL_NAME,
  updateShareTripStart,
} from '../utils/liveShareSecurity';

function formatClockFromNow(addMinutes) {
  const target = new Date(Date.now() + Math.max(0, addMinutes) * 60000);
  return target.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getDefaultProgressSeed(seedStr = '') {
  let acc = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    acc = (acc * 31 + seedStr.charCodeAt(i)) % 40;
  }
  return 22 + acc;
}

export default function LiveTrack() {
  const { query: paramQuery } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { buses, bookings, currentUser, updateBookingStatus, toast } = useApp();

  const isShareMode = searchParams.get('share') === '1';
  const urlToken = searchParams.get('token') || '';
  const urlPnr = searchParams.get('pnr') || '';
  const urlBus = searchParams.get('bus') || '';
  const urlFrom = searchParams.get('from') || '';
  const urlTo = searchParams.get('to') || '';
  const urlT0 = Number(searchParams.get('t0')) || 0;
  const urlExp = Number(searchParams.get('exp')) || 0;

  const [lookupInput, setLookupInput] = useState(paramQuery || '');
  const [shareVersion, setShareVersion] = useState(0);
  const [viewerAuth, setViewerAuth] = useState(null);

  const [tripStartMs, setTripStartMs] = useState(() => urlT0 || 0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [tripExpiredNow, setTripExpiredNow] = useState(false);

  const [deviceGpsOn, setDeviceGpsOn] = useState(false);
  const [deviceGps, setDeviceGps] = useState(null);
  const gpsWatchRef = useRef(null);

  const [recipientLabel, setRecipientLabel] = useState('');
  const [deliveryModal, setDeliveryModal] = useState({ open: false, channel: 'WhatsApp', customMsg: '' });

  // Listen to storage & BroadcastChannel updates across tabs (expiry, share limit, live progress)
  useEffect(() => {
    const refresh = () => setShareVersion((v) => v + 1);
    window.addEventListener('storage', refresh);
    let ch;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(TRACK_CHANNEL_NAME);
      ch.onmessage = (ev) => {
        const data = ev.data || {};
        if (data.type === 'trip_expired') {
          setTripExpiredNow(true);
        }
        if (data.type === 'progress_sync' && data.tripStartMs) {
          setTripStartMs(data.tripStartMs);
        }
        refresh();
      };
    }
    return () => {
      window.removeEventListener('storage', refresh);
      if (ch) ch.close();
    };
  }, []);

  // Only bookings owned by the logged-in user
  const myBookings = useMemo(() => {
    if (!currentUser) return [];
    return bookings.filter(
      (b) =>
        b.userId === currentUser.id ||
        (b.userEmail && b.userEmail.toLowerCase() === currentUser.email.toLowerCase())
    );
  }, [bookings, currentUser]);

  const myActiveBookings = useMemo(
    () => myBookings.filter((b) => !isBookingExpired(b, buses.find((bus) => bus.id === b.busId))),
    [myBookings, buses, shareVersion]
  );

  // Resolve target booking & bus strictly under Security Rule 1
  const resolution = useMemo(() => {
    const q = decodeURIComponent(paramQuery || '').trim().toLowerCase();

    // Case A: Family Share Link (?share=1&token=...)
    if (isShareMode) {
      const targetPnr = (urlPnr || paramQuery || '').trim().toLowerCase();
      const matchedBooking =
        bookings.find(
          (b) =>
            b.id.toLowerCase() === targetPnr ||
            (urlToken && b.liveShareToken === urlToken) ||
            (urlToken && getBookingShareToken(b.id) === urlToken)
        ) || null;

      const matchedBus =
        buses.find(
          (b) =>
            (matchedBooking && b.id === matchedBooking.busId) ||
            (urlBus && b.busNumber.toLowerCase() === urlBus.toLowerCase()) ||
            (urlFrom &&
              urlTo &&
              b.source.toLowerCase() === urlFrom.toLowerCase() &&
              b.destination.toLowerCase() === urlTo.toLowerCase())
        ) ||
        (urlFrom && urlTo
          ? {
              id: urlBus || 'SHARED-BUS',
              busNumber: urlBus || 'BUSGO-LIVE',
              busName: 'BUSGO Travels Coach',
              type: 'AC Sleeper',
              source: urlFrom,
              destination: urlTo,
              departureTime: '21:30',
              arrivalTime: '05:30',
              duration: '6h 00m',
              distance: '280 km',
            }
          : null);

      return {
        mode: 'share',
        allowed: Boolean(urlToken && matchedBus),
        booking: matchedBooking,
        bus: matchedBus,
      };
    }

    // Case B: Direct Access — MUST be logged in as Ticket Booker
    if (!currentUser) {
      return { mode: 'direct', reason: 'not_logged_in', allowed: false, booking: null, bus: null };
    }

    if (q) {
      const ownMatch = myBookings.find(
        (b) =>
          b.id.toLowerCase() === q ||
          (b.busNumber || '').toLowerCase() === q ||
          b.busId.toLowerCase() === q
      );

      if (!ownMatch) {
        return { mode: 'direct', reason: 'not_booker', allowed: false, booking: null, bus: null };
      }

      const busForOwn = buses.find((b) => b.id === ownMatch.busId) || null;
      if (isBookingExpired(ownMatch, busForOwn)) {
        return { mode: 'direct', reason: 'expired', allowed: false, booking: ownMatch, bus: busForOwn };
      }

      return { mode: 'direct', allowed: true, booking: ownMatch, bus: busForOwn };
    }

    // No query param: pick user's first active booking
    if (myActiveBookings.length > 0) {
      const firstActive = myActiveBookings[0];
      const busForFirst = buses.find((b) => b.id === firstActive.busId) || null;
      return { mode: 'direct', allowed: true, booking: firstActive, bus: busForFirst };
    }

    if (myBookings.length > 0) {
      const latest = myBookings[0];
      const busForLatest = buses.find((b) => b.id === latest.busId) || null;
      return { mode: 'direct', reason: 'expired', allowed: false, booking: latest, bus: busForLatest };
    }

    return { mode: 'direct', reason: 'no_bookings', allowed: false, booking: null, bus: null };
  }, [
    paramQuery,
    isShareMode,
    urlToken,
    urlPnr,
    urlBus,
    urlFrom,
    urlTo,
    bookings,
    buses,
    currentUser,
    myBookings,
    myActiveBookings,
    shareVersion,
  ]);

  // Register & validate family share viewer when opening a shared link (enforces max 2 people + expiry)
  useEffect(() => {
    if (!isShareMode) {
      setViewerAuth(null);
      return;
    }
    const res = registerShareViewer({
      token: urlToken,
      booking: resolution.booking,
      bus: resolution.bus,
      urlMeta: {
        pnr: urlPnr || paramQuery,
        bus: urlBus,
        from: urlFrom,
        to: urlTo,
        t0: urlT0,
        exp: urlExp,
      },
    });
    setViewerAuth(res);
  }, [
    isShareMode,
    urlToken,
    urlPnr,
    paramQuery,
    urlBus,
    urlFrom,
    urlTo,
    urlT0,
    urlExp,
    resolution.booking,
    resolution.bus,
    shareVersion,
  ]);

  const activeBooking = resolution.booking;
  const activeBus = resolution.bus;
  const shareToken = activeBooking
    ? activeBooking.liveShareToken || getBookingShareToken(activeBooking.id)
    : urlToken;

  const totalDurationMins = useMemo(
    () => Math.max(45, parseDurationMinutes(activeBooking?.duration || activeBus?.duration) || 240),
    [activeBooking, activeBus]
  );

  // Initialize synchronized trip start timestamp & share record
  useEffect(() => {
    if (!activeBus || !resolution.allowed) return;

    if (urlT0 > 0) {
      setTripStartMs(urlT0);
      return;
    }

    if (activeBooking) {
      const rec = getOrCreateShareRecord(activeBooking, activeBus);
      if (rec?.tripStartMs) {
        setTripStartMs(rec.tripStartMs);
        return;
      }
      const seedPct = getDefaultProgressSeed(activeBooking.id);
      const start = Date.now() - (seedPct / 100) * totalDurationMins * 60000;
      setTripStartMs(start);
      updateShareTripStart(rec?.token, start);
    }
  }, [activeBooking?.id, activeBus?.id, resolution.allowed, urlT0, totalDurationMins]);

  // Real-time ticker
  useEffect(() => {
    if (!isPlaying || !resolution.allowed || tripExpiredNow) return undefined;
    const timer = setInterval(() => {
      if (simSpeed === 1) {
        setNowMs(Date.now());
      } else {
        setTripStartMs((prev) => prev - 500 * (simSpeed - 1));
        setNowMs(Date.now());
      }
    }, 500);
    return () => clearInterval(timer);
  }, [isPlaying, resolution.allowed, tripExpiredNow, simSpeed]);

  // Real Device GPS watch toggle (only available to Ticket Booker)
  useEffect(() => {
    if (!deviceGpsOn || isShareMode) {
      if (gpsWatchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
        gpsWatchRef.current = null;
      }
      return undefined;
    }

    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser.');
      setDeviceGpsOn(false);
      return undefined;
    }

    gpsWatchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setDeviceGps({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          speedKmh:
            typeof pos.coords.speed === 'number' && !Number.isNaN(pos.coords.speed)
              ? Math.round(pos.coords.speed * 3.6)
              : null,
        });
      },
      () => {
        toast.warning('Location permission denied — continuing with route GPS.');
        setDeviceGpsOn(false);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => {
      if (gpsWatchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
        gpsWatchRef.current = null;
      }
    };
  }, [deviceGpsOn, isShareMode, toast]);

  // Calculate live journey progress (stops at 100% and expires!)
  const progress = useMemo(() => {
    if (tripExpiredNow) return 100;

    if (deviceGpsOn && deviceGps && activeBus) {
      const c1 = CITY_COORDS[activeBus.source];
      const c2 = CITY_COORDS[activeBus.destination];
      if (c1 && c2) {
        const dx = c2.lng - c1.lng;
        const dy = c2.lat - c1.lat;
        const lenSq = dx * dx + dy * dy || 1;
        const proj = ((deviceGps.lng - c1.lng) * dx + (deviceGps.lat - c1.lat) * dy) / lenSq;
        return Number(Math.min(100, Math.max(2, proj * 100)).toFixed(2));
      }
    }

    if (!tripStartMs) return 35;
    const elapsedMins = (nowMs - tripStartMs) / 60000;
    const rawPct = (elapsedMins / totalDurationMins) * 100;
    return Number(Math.min(100, Math.max(2, rawPct)).toFixed(2));
  }, [tripExpiredNow, deviceGpsOn, deviceGps, activeBus, tripStartMs, nowMs, totalDurationMins]);

  // Rule 3: Automatically expire tracking link when journey reaches 100% or scheduled expiry passes
  useEffect(() => {
    if (!resolution.allowed || tripExpiredNow) return;
    if (progress >= 100 || (urlExp > 0 && nowMs >= urlExp)) {
      setTripExpiredNow(true);
      expireShareRecord(shareToken, activeBooking?.id || '');
      if (activeBooking && activeBooking.status === 'Confirmed' && !isShareMode) {
        updateBookingStatus(activeBooking.id, 'Completed');
      }
    }
  }, [progress, nowMs, urlExp, resolution.allowed, tripExpiredNow, shareToken, activeBooking, isShareMode, updateBookingStatus]);

  const checkpoints = useMemo(() => {
    if (!activeBus) return [];
    const baseStops = activeBus.routeCheckpoints?.length
      ? activeBus.routeCheckpoints
      : [
          { name: activeBus.source, progress: 0, isTerminal: true, haltMins: 0 },
          { name: `${activeBus.source} Bypass`, progress: 25, isTerminal: false, haltMins: 5 },
          { name: 'Midway Dhaba & Food Court', progress: 55, isTerminal: false, haltMins: 15 },
          { name: `${activeBus.destination} Outer Stand`, progress: 82, isTerminal: false, haltMins: 5 },
          { name: activeBus.destination, progress: 100, isTerminal: true, haltMins: 0 },
        ];
    return baseStops.map((s) => ({
      ...s,
      etaTime: addMinutesFormatted(activeBus.departureTime, (totalDurationMins * s.progress) / 100),
    }));
  }, [activeBus, totalDurationMins]);

  const telemetry = useMemo(() => {
    if (!activeBus) return null;
    const c1 = CITY_COORDS[activeBus.source] || { lat: 28.6139, lng: 77.209, region: 'Delhi NCR' };
    const c2 = CITY_COORDS[activeBus.destination] || { lat: 30.901, lng: 75.8573, region: 'Punjab' };
    const ratio = progress / 100;

    const totalKm = parseDistanceKm(activeBus.distance, calcRoadDistanceKm(c1, c2));
    const coveredKm = Math.round(totalKm * ratio);
    const remainingKm = Math.max(0, totalKm - coveredKm);

    const lat =
      deviceGpsOn && deviceGps
        ? deviceGps.lat.toFixed(4)
        : (c1.lat + (c2.lat - c1.lat) * ratio).toFixed(4);
    const lng =
      deviceGpsOn && deviceGps
        ? deviceGps.lng.toFixed(4)
        : (c1.lng + (c2.lng - c1.lng) * ratio).toFixed(4);

    const nextCp = checkpoints.find((cp) => cp.progress > progress) || checkpoints[checkpoints.length - 1];
    const prevCp = [...checkpoints].reverse().find((cp) => cp.progress <= progress) || checkpoints[0];

    const isHill = c1.region === 'Himachal Pradesh' || c2.region === 'Himachal Pradesh';
    const isHalted = Math.abs(progress - prevCp.progress) < 1.5 && !prevCp.isTerminal;
    const wave = Math.sin(nowMs / 3500 + progress) * 5;
    const baseHighwaySpeed = isHill ? 40 : 68;
    const computedSpeed = progress >= 100 ? 0 : isHalted ? 0 : Math.round(baseHighwaySpeed + wave);

    const speed =
      deviceGpsOn && deviceGps && deviceGps.speedKmh !== null ? deviceGps.speedKmh : computedSpeed;

    const effectiveSpeed = Math.max(isHill ? 35 : 52, speed || baseHighwaySpeed);
    const remainingMins = progress >= 100 ? 0 : Math.max(1, Math.round((remainingKm / effectiveSpeed) * 60));
    const remH = Math.floor(remainingMins / 60);
    const remM = remainingMins % 60;
    const arrivalClock = formatClockFromNow(remainingMins);

    return {
      lat,
      lng,
      speed,
      totalKm,
      coveredKm,
      remainingKm,
      currentLocation: isHalted
        ? `${prevCp.name} (Scheduled Halt)`
        : `Between ${prevCp.name} & ${nextCp.name}`,
      nextStop: nextCp.name,
      eta: remainingMins === 0 ? 'Arrived' : `${remH}h ${remM}m (${arrivalClock})`,
      statusLabel:
        progress >= 100
          ? 'Journey Ended'
          : isHalted
            ? `Halted at ${prevCp.name}`
            : deviceGpsOn
              ? 'Live Phone GPS Active'
              : 'On Time • Live Moving',
      liveTimestamp: new Date(nowMs).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
  }, [activeBus, progress, checkpoints, nowMs, deviceGpsOn, deviceGps]);

  const shareStats = useMemo(
    () => (activeBooking ? getShareStats(activeBooking, activeBus) : { usedCount: 0, remaining: 2, sharedLabels: [], expired: false }),
    [activeBooking, activeBus, shareVersion]
  );

  const handleScrubProgress = (newPct) => {
    if (isShareMode) return; // Family viewers cannot manipulate bus progress
    const clamped = Math.min(100, Math.max(0, Number(newPct) || 0));
    const newStart = Date.now() - (clamped / 100) * totalDurationMins * 60000;
    setTripStartMs(newStart);
    if (shareToken) updateShareTripStart(shareToken, newStart);
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(TRACK_CHANNEL_NAME);
      ch.postMessage({ type: 'progress_sync', token: shareToken, tripStartMs: newStart });
      ch.close();
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    const q = lookupInput.trim();
    if (!q) return;
    navigate(`/track/${encodeURIComponent(q)}`);
  };

  const handleShareViaWhatsApp = () => {
    if (!activeBooking || !activeBus || !telemetry) return;
    const res = issueShareLink({
      booking: activeBooking,
      bus: activeBus,
      tripStartMs,
      label: recipientLabel,
    });
    setShareVersion((v) => v + 1);
    if (!res.allowed) {
      toast.error(res.message || SHARE_LIMIT_MESSAGE);
      return;
    }
    const msg = buildLiveTrackMessage(
      {
        busNumber: activeBus.busNumber,
        operator: activeBus.operator,
        source: activeBus.source,
        destination: activeBus.destination,
        currentLocation: telemetry.currentLocation,
        speed: telemetry.speed,
        progress: Math.round(progress),
        nextStop: telemetry.nextStop,
        eta: telemetry.eta,
        statusLabel: telemetry.statusLabel,
      },
      res.url
    );
    setRecipientLabel('');
    window.open(getWhatsAppUrl('', msg), '_blank', 'noopener,noreferrer');
    toast.success(`Live link shared (${res.sharesUsed}/${MAX_SHARE_VIEWERS}). ${SHARE_LIMIT_MESSAGE}`);
  };

  const handleCopyFamilyLink = async () => {
    if (!activeBooking || !activeBus) return;
    const res = issueShareLink({
      booking: activeBooking,
      bus: activeBus,
      tripStartMs,
      label: recipientLabel,
    });
    setShareVersion((v) => v + 1);
    if (!res.allowed) {
      toast.error(res.message || SHARE_LIMIT_MESSAGE);
      return;
    }
    setRecipientLabel('');
    try {
      await navigator.clipboard.writeText(res.url);
      toast.success(`Family link copied (${res.sharesUsed}/${MAX_SHARE_VIEWERS}). ${SHARE_LIMIT_MESSAGE}`);
    } catch {
      toast.info(`Share link generated (${res.sharesUsed}/${MAX_SHARE_VIEWERS}).`);
    }
  };

  const handleEndTripNow = () => {
    if (!activeBooking) return;
    setTripExpiredNow(true);
    expireShareRecord(shareToken, activeBooking.id);
    if (activeBooking.status === 'Confirmed') {
      updateBookingStatus(activeBooking.id, 'Completed');
    }
    toast.info('Journey ended — live tracking link has expired for everyone.');
  };

  // ==================== SECURITY LOCK SCREENS ====================

  // 1. Shared Link Expired or 3rd Person Limit Blocked
  if (isShareMode && viewerAuth && viewerAuth.status !== 'allowed') {
    const isLimit = viewerAuth.status === 'limit_reached';
    const isExpired = viewerAuth.status === 'expired';
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="card p-8 text-center space-y-5 border-2 border-rose-200 dark:border-rose-900/60">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600">
            {isLimit ? <FiUsers className="h-8 w-8" /> : <FiAlertTriangle className="h-8 w-8" />}
          </div>
          <div className="space-y-2">
            <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              {isLimit
                ? 'Share Limit Reached (2 / 2)'
                : isExpired
                  ? 'Tracking Link Expired'
                  : 'Access Restricted'}
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {isLimit
                ? SHARE_LIMIT_MESSAGE
                : isExpired
                  ? 'Journey Ended — Tracking Link Expired'
                  : 'Live Tracking Access Denied'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {isLimit
                ? '2 family members have already opened this live tracking link. For bus security, this link has stopped working for a 3rd person.'
                : isExpired
                  ? 'This trip has finished. For bus and passenger security, live tracking automatically stops working after the journey is over.'
                  : viewerAuth.message}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs font-semibold text-slate-500">
            BUSGO Security Policy: Only the ticket booker and up to 2 invited family members can track a live bus during an active trip.
          </div>
          <Link to="/" className="btn-primary inline-flex">
            Back to BUSGO Home
          </Link>
        </div>
      </div>
    );
  }

  // 2. Journey Expired (either on direct access or live session reached 100%)
  if (tripExpiredNow || (!isShareMode && resolution.reason === 'expired')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="card p-8 text-center space-y-5 border-2 border-amber-200 dark:border-amber-900/60">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600">
            <FiClock className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Journey Over • Link Expired
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Tracking Link Expired
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {activeBooking
                ? `Journey for PNR ${activeBooking.id} (${activeBooking.source} to ${activeBooking.destination}) has ended. `
                : 'This bus journey has ended. '}
              For bus security, no one can view the bus location after the trip is over.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/dashboard" className="btn-secondary">
              My Bookings
            </Link>
            <Link to="/search" className="btn-primary">
              Book Next Trip
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Direct Access Blocked (Not Logged In / Not Ticket Booker / No Active Bookings)
  if (!resolution.allowed || !activeBus || !telemetry) {
    const notLoggedIn = resolution.reason === 'not_logged_in';
    const notBooker = resolution.reason === 'not_booker';
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="card p-8 text-center space-y-5 border-2 border-rose-200 dark:border-rose-900/60">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600">
            <FiLock className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              BUSGO Security Lock
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {notLoggedIn
                ? 'Only Ticket Booker Can See Live Tracking'
                : notBooker
                  ? 'Access Denied — Not Your Ticket'
                  : 'No Active Ticket Found to Track'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {notLoggedIn
                ? 'For bus security, strangers cannot track any bus. Please log in with the account that booked the ticket, or open a valid family share link (max 2 people).'
                : notBooker
                  ? 'You can only track buses for tickets booked from your own account. Strangers cannot view other buses.'
                  : 'Book a BUSGO ticket first to unlock real-time live bus tracking and share it with up to 2 family members.'}
            </p>
          </div>

          {currentUser && myActiveBookings.length > 0 && (
            <div className="space-y-2 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 text-left">
              <p className="text-xs font-bold uppercase text-slate-400">Your Active Tickets</p>
              <div className="flex flex-wrap gap-2">
                {myActiveBookings.map((bk) => (
                  <button
                    key={bk.id}
                    type="button"
                    onClick={() => navigate(`/track/${encodeURIComponent(bk.id)}`)}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    Track {bk.id} ({bk.source} to {bk.destination})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            {notLoggedIn ? (
              <Link to="/login" className="btn-primary">
                <FiLogIn /> Login as Ticket Booker
              </Link>
            ) : (
              <Link to="/search" className="btn-primary">
                Book a Bus Ticket
              </Link>
            )}
            <Link to="/" className="btn-secondary">
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==================== AUTHORIZED LIVE TRACKING VIEW ====================

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Security Status Banner */}
      {isShareMode ? (
        <div className="rounded-2xl border-2 border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-3 w-3 rounded-full bg-red-500 animate-ping" />
            <div className="text-xs sm:text-sm">
              <p className="font-extrabold text-emerald-950 dark:text-emerald-100">
                Family Live View (Person {viewerAuth?.viewerNumber || 1} of {MAX_SHARE_VIEWERS}) • No App Required
              </p>
              <p className="text-emerald-800 dark:text-emerald-300">
                {SHARE_LIMIT_MESSAGE} Link automatically expires when the journey finishes.
              </p>
            </div>
          </div>
          <span className="badge bg-emerald-600 text-white">PROTECTED LINK ✓</span>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
            <FiShield className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              Ticket Booker Verified ({currentUser?.name}) • PNR {activeBooking?.id} • Only you and max 2 shared family members can see this bus.
            </span>
          </div>
          <span className="font-bold text-amber-700 dark:text-amber-300">
            Shared: {shareStats.usedCount} / {MAX_SHARE_VIEWERS} people
          </span>
        </div>
      )}

      {/* Header + PNR Lookup (Booker only) + SHARE LIVE LOCATION */}
      <div className="card p-6 bg-gradient-to-r from-slate-900 via-slate-900 to-rose-950 text-white border-0 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-red-500/20 border border-red-400/40 px-3 py-1 text-xs font-bold text-red-200">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />
                LIVE GPS • Updated {telemetry.liveTimestamp}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                <FiLock className="h-3 w-3" /> Private Ticket-Only Tracking
              </span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Live Bus Tracking ({activeBus.busNumber})
            </h1>
            <p className="text-sm text-slate-300">
              {activeBus.source} to {activeBus.destination} • {SHARE_LIMIT_MESSAGE}
            </p>
          </div>

          {!isShareMode && (
            <form onSubmit={handleLookup} className="flex w-full sm:w-auto gap-2">
              <div className="relative flex-1 sm:w-64">
                <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="Enter your PNR..."
                  className="w-full rounded-xl border border-white/20 bg-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-rose-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary whitespace-nowrap">
                <FiNavigation /> Track
              </button>
            </form>
          )}
        </div>

        {/* Booker's Own Active Tickets + 2-Person Share Bar */}
        {!isShareMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {myActiveBookings.map((bk) => (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() => navigate(`/track/${encodeURIComponent(bk.id)}`)}
                  className={`rounded-xl border px-3 py-1.5 font-semibold transition-all ${
                    activeBooking?.id === bk.id
                      ? 'border-rose-400 bg-rose-600 text-white'
                      : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  My PNR {bk.id}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={recipientLabel}
                onChange={(e) => setRecipientLabel(e.target.value)}
                placeholder="Name (e.g. Maa / Papa)"
                disabled={shareStats.usedCount >= MAX_SHARE_VIEWERS}
                className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none w-40 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={handleShareViaWhatsApp}
                disabled={shareStats.usedCount >= MAX_SHARE_VIEWERS}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${
                  shareStats.usedCount >= MAX_SHARE_VIEWERS
                    ? 'bg-slate-700 text-slate-300 cursor-not-allowed'
                    : 'bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-600'
                }`}
              >
                <FaWhatsapp className="h-4 w-4" />
                {shareStats.usedCount >= MAX_SHARE_VIEWERS
                  ? `Limit Reached (${MAX_SHARE_VIEWERS}/${MAX_SHARE_VIEWERS})`
                  : `SHARE LIVE LOCATION (${shareStats.usedCount}/${MAX_SHARE_VIEWERS})`}
              </button>
              <button
                type="button"
                onClick={handleCopyFamilyLink}
                disabled={shareStats.usedCount >= MAX_SHARE_VIEWERS}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiCopy className="h-3.5 w-3.5" /> Copy Link
              </button>
            </div>
          </div>
        )}

        {!isShareMode && shareStats.usedCount >= MAX_SHARE_VIEWERS && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-200 flex items-center gap-2">
            <FiAlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {SHARE_LIMIT_MESSAGE} (Shared with: {shareStats.sharedLabels.join(', ') || '2 family members'})
            </span>
          </div>
        )}
      </div>

      {/* Bus Identity & Live Telemetry + Delhi Metro Map */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-900 bg-amber-400 px-2.5 py-0.5 font-mono text-xs font-extrabold tracking-wider text-slate-950 shadow-sm">
                  <FaBus className="h-3 w-3" /> {activeBus.busNumber}
                </span>
                <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {telemetry.statusLabel}
                </span>
              </div>
              <div className="mt-2">
                <BusGoBrandBadge size="md" showTagline />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {activeBus.busName} • {activeBus.type}
              </p>
            </div>
            {!isShareMode && (
              <button
                type="button"
                onClick={() => setDeviceGpsOn((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors shrink-0 ${
                  deviceGpsOn
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <FiCrosshair className="h-3 w-3" />
                {deviceGpsOn ? 'My GPS: ON' : 'Use My GPS'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs">
            <div>
              <p className="text-slate-400">Live Speed</p>
              <p className="mt-0.5 text-xl font-extrabold text-rose-600">
                {telemetry.speed} <span className="text-xs font-semibold text-slate-500">km/h</span>
              </p>
            </div>
            <div>
              <p className="text-slate-400">Live ETA to {activeBus.destination}</p>
              <p className="mt-0.5 text-sm font-extrabold text-emerald-600">
                {telemetry.eta}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Distance Progress</p>
              <p className="mt-0.5 font-bold text-slate-800 dark:text-slate-200">
                {telemetry.coveredKm} / {telemetry.totalKm} km ({telemetry.remainingKm} km left)
              </p>
            </div>
            <div>
              <p className="text-slate-400">Next Station</p>
              <p className="mt-0.5 font-bold text-slate-800 dark:text-slate-200">
                {telemetry.nextStop}
              </p>
            </div>
            <div className="col-span-2 border-t border-slate-200/70 dark:border-slate-700/60 pt-2 flex items-center justify-between">
              <span className="text-slate-400">Live GPS Coordinates</span>
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                {telemetry.lat}°N, {telemetry.lng}°E
              </span>
            </div>
          </div>

          {/* Driver Profile */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 text-xs">
            <div className="flex items-center gap-3">
              <img
                src={
                  activeBus.driver?.photo ||
                  makeCrewAvatar(activeBus.driver?.name || activeBus.driverName || 'Driver', '#e11d48')
                }
                alt={activeBus.driver?.name || activeBus.driverName || 'Bus Driver'}
                className="h-11 w-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  Driver: {activeBus.driver?.name || activeBus.driverName || 'Rajesh Kumar'}
                </p>
                <p className="font-mono font-semibold text-slate-600 dark:text-slate-300">
                  +91 {activeBus.driver?.phone || activeBus.driverPhone || '9811245601'}
                </p>
              </div>
            </div>
            <a
              href={`tel:+91${activeBus.driver?.phone || activeBus.driverPhone || '9811245601'}`}
              className="btn-secondary py-1.5 px-3 text-xs shrink-0"
            >
              <FiPhone className="h-3.5 w-3.5" /> Call Driver
            </a>
          </div>

          {/* Booker-only Share Safety Box */}
          {!isShareMode && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between font-bold text-amber-900 dark:text-amber-200">
                <span className="inline-flex items-center gap-1.5">
                  <FiUsers className="h-3.5 w-3.5" /> Family Share Safety Limit
                </span>
                <span>{shareStats.usedCount} / {MAX_SHARE_VIEWERS} used</span>
              </div>
              <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                {SHARE_LIMIT_MESSAGE} Link auto-expires when the journey completes.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleShareViaWhatsApp}
                  disabled={shareStats.usedCount >= MAX_SHARE_VIEWERS}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
                    shareStats.usedCount >= MAX_SHARE_VIEWERS
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  <FaWhatsapp className="h-4 w-4" />
                  {shareStats.usedCount >= MAX_SHARE_VIEWERS ? 'Limit 2/2 Reached' : 'SHARE LIVE LOCATION'}
                </button>
                <button
                  type="button"
                  onClick={handleEndTripNow}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  End Trip &amp; Expire Link
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Delhi Metro Style Live Map & Controls */}
        <div className="lg:col-span-7 space-y-3">
          <RouteMap
            mode="track"
            trackBus={activeBus}
            trackProgress={progress}
            liveSpeed={telemetry.speed}
            checkpoints={checkpoints}
            heightClass="h-[380px]"
          />

          {!isShareMode && (
            <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="btn-primary py-1.5 px-3 text-xs"
                >
                  {isPlaying ? <FiPause /> : <FiPlay />}
                  {isPlaying ? 'Pause' : 'Resume Live'}
                </button>
                <select
                  value={simSpeed}
                  onChange={(e) => setSimSpeed(Number(e.target.value))}
                  className="input-field py-1.5 px-2.5 w-24 text-xs font-bold"
                  aria-label="Live tracking speed"
                >
                  <option value={1}>1× Real</option>
                  <option value={15}>15× Fast</option>
                  <option value={45}>45× Demo</option>
                </select>
              </div>

              <div className="flex-1 min-w-[180px] flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => handleScrubProgress(e.target.value)}
                  className="w-full accent-red-600"
                  aria-label="Bus journey progress"
                />
                <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200 w-10 text-right">
                  {Math.round(progress)}%
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Metro-Style Station Timeline */}
      <div className="card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Route Stations &amp; Stop ETAs
            </h3>
            <p className="text-xs text-slate-500">
              Current Position: <strong>{telemetry.currentLocation}</strong>
            </p>
          </div>
          {!isShareMode && (
            <Link to={`/ticket/${activeBooking?.id}`} className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline">
              View Boarding Pass <FiArrowRight />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {checkpoints.map((cp) => {
            const passed = progress >= cp.progress;
            const isCurrent = Math.abs(progress - cp.progress) < 12;
            return (
              <button
                key={cp.name}
                type="button"
                disabled={isShareMode}
                onClick={() => handleScrubProgress(cp.progress)}
                className={`rounded-2xl border p-3.5 text-left transition-all ${
                  isCurrent
                    ? 'border-red-500 bg-red-50/80 dark:bg-red-950/30 shadow-sm'
                    : passed
                      ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-500">{cp.etaTime}</span>
                  {passed ? (
                    <FiCheckCircle className="text-emerald-600 h-4 w-4" />
                  ) : (
                    <FiClock className="text-slate-400 h-4 w-4" />
                  )}
                </div>
                <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                  {cp.name}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {cp.isTerminal
                    ? cp.progress === 0
                      ? 'Origin Station'
                      : 'Final Station'
                    : cp.haltMins > 0
                      ? `Halt: ${cp.haltMins} mins`
                      : 'Station Pass'}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <DeliveryModal
        isOpen={deliveryModal.open}
        onClose={() => setDeliveryModal((p) => ({ ...p, open: false }))}
        booking={activeBooking}
        customMessage={deliveryModal.customMsg}
        title={`Share Live Location (${activeBus.busNumber})`}
      />
    </div>
  );
}
