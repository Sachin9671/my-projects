import { getTodayISO, parseDurationMinutes, parseTimeMinutes } from './index';

export const MAX_SHARE_VIEWERS = 2;
export const SHARE_LIMIT_MESSAGE = 'You can share only with 2 people for safety.';
export const SHARE_REGISTRY_KEY = 'busgo_share_registry_v1';
export const TRACK_CHANNEL_NAME = 'busgo_live_track_security';

function readRegistry() {
  try {
    const raw = window.localStorage.getItem(SHARE_REGISTRY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeRegistry(reg) {
  try {
    window.localStorage.setItem(SHARE_REGISTRY_KEY, JSON.stringify(reg));
  } catch {
    // Ignore storage quota errors
  }
}

export function broadcastTrackUpdate(payload) {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(TRACK_CHANNEL_NAME);
    ch.postMessage(payload);
    ch.close();
  } catch {
    // Ignore channel errors
  }
}

/**
 * Deterministic token per booking ID so the same ticket shares one tracked limit.
 */
export function getBookingShareToken(bookingId = '') {
  const clean = String(bookingId || '').trim().toUpperCase();
  let acc = 0;
  for (let i = 0; i < clean.length; i += 1) {
    acc = (acc * 37 + clean.charCodeAt(i)) % 899999;
  }
  return `BGSH-${clean}-${100000 + acc}`;
}

/**
 * Compute timestamp (ms) when a booking's journey is over.
 */
export function getBookingExpiryMs(booking, bus = null) {
  if (!booking) return 0;
  if (booking.status === 'Completed' || booking.status === 'Cancelled') {
    return Date.now() - 60000;
  }

  const durationMins = Math.max(
    45,
    parseDurationMinutes(booking.duration || bus?.duration || '5h 00m')
  );
  const travelDate = booking.travelDate || getTodayISO();
  const depMins = parseTimeMinutes(booking.departureTime || bus?.departureTime || '21:30');
  const depDate = new Date(`${travelDate}T00:00:00`);

  if (Number.isNaN(depDate.getTime())) {
    return Date.now() + durationMins * 60000;
  }

  const scheduledDepMs = depDate.getTime() + depMins * 60000;
  const scheduledEndMs = scheduledDepMs + durationMins * 60000;

  // If booked today for testing and scheduled arrival already passed before booking,
  // allow the trip duration from bookedAt so the booker can still track their newly booked ride.
  const bookedAtMs = booking.bookedAt ? new Date(booking.bookedAt).getTime() : 0;
  const todayISO = getTodayISO();
  if (travelDate === todayISO && bookedAtMs > 0 && scheduledEndMs < bookedAtMs) {
    return bookedAtMs + durationMins * 60000;
  }

  return scheduledEndMs;
}

export function isBookingExpired(booking, bus = null) {
  if (!booking) return true;
  if (booking.status === 'Completed' || booking.status === 'Cancelled') return true;

  const reg = readRegistry();
  const token = booking.liveShareToken || getBookingShareToken(booking.id);
  const rec = reg[token];
  if (rec?.expiredManually) return true;
  if (rec?.expiresAt && Date.now() >= rec.expiresAt) return true;

  const expiryMs = getBookingExpiryMs(booking, bus);
  return Date.now() >= expiryMs;
}

export function getOrCreateShareRecord(booking, bus = null, tripStartMs = 0) {
  if (!booking) return null;
  const token = booking.liveShareToken || getBookingShareToken(booking.id);
  const reg = readRegistry();
  const existing = reg[token];
  const computedExp = getBookingExpiryMs(booking, bus);

  if (existing) {
    const updated = {
      ...existing,
      bookingId: booking.id,
      busNumber: booking.busNumber || bus?.busNumber || booking.busId,
      source: booking.source,
      destination: booking.destination,
      tripStartMs: tripStartMs || existing.tripStartMs || Date.now(),
      expiresAt: existing.expiredManually
        ? existing.expiresAt
        : Math.min(existing.expiresAt || computedExp, computedExp),
    };
    reg[token] = updated;
    writeRegistry(reg);
    return updated;
  }

  const record = {
    token,
    bookingId: booking.id,
    busNumber: booking.busNumber || bus?.busNumber || booking.busId,
    source: booking.source,
    destination: booking.destination,
    bookerId: booking.userId || '',
    maxViewers: MAX_SHARE_VIEWERS,
    sharesIssued: 0,
    sharedLabels: [],
    openedViewerIds: [],
    tripStartMs: tripStartMs || Date.now(),
    expiresAt: computedExp,
    expiredManually: false,
  };
  reg[token] = record;
  writeRegistry(reg);
  return record;
}

export function getShareStats(booking, bus = null) {
  if (!booking) {
    return { sharesUsed: 0, viewersUsed: 0, usedCount: 0, remaining: MAX_SHARE_VIEWERS, expired: true };
  }
  const token = booking.liveShareToken || getBookingShareToken(booking.id);
  const reg = readRegistry();
  const rec = reg[token];
  const expired = isBookingExpired(booking, bus);
  const sharesUsed = rec?.sharesIssued || 0;
  const viewersUsed = rec?.openedViewerIds?.length || 0;
  const usedCount = Math.min(MAX_SHARE_VIEWERS, Math.max(sharesUsed, viewersUsed));
  return {
    token,
    sharesUsed,
    viewersUsed,
    usedCount,
    remaining: Math.max(0, MAX_SHARE_VIEWERS - usedCount),
    sharedLabels: rec?.sharedLabels || [],
    expired,
    expiresAt: rec?.expiresAt || getBookingExpiryMs(booking, bus),
  };
}

/**
 * Issue a family share link for a booking, enforcing the 2-person safety limit and trip expiry.
 */
export function issueShareLink({ booking, bus = null, origin = '', tripStartMs = 0, label = '' }) {
  if (!booking) {
    return { allowed: false, reason: 'no_booking', message: 'Only a ticket booker can share live tracking.' };
  }
  if (isBookingExpired(booking, bus)) {
    return {
      allowed: false,
      reason: 'expired',
      message: 'This journey has ended. Live tracking link has expired.',
    };
  }

  const record = getOrCreateShareRecord(booking, bus, tripStartMs);
  const usedCount = Math.max(record.sharesIssued || 0, record.openedViewerIds?.length || 0);

  if (usedCount >= MAX_SHARE_VIEWERS) {
    return {
      allowed: false,
      reason: 'limit_reached',
      message: SHARE_LIMIT_MESSAGE,
      record,
    };
  }

  const reg = readRegistry();
  const nextCount = (record.sharesIssued || 0) + 1;
  const cleanLabel = label.trim() || `Person ${nextCount}`;
  const updated = {
    ...record,
    sharesIssued: nextCount,
    sharedLabels: [...(record.sharedLabels || []), cleanLabel],
    tripStartMs: tripStartMs || record.tripStartMs || Date.now(),
  };
  reg[record.token] = updated;
  writeRegistry(reg);
  broadcastTrackUpdate({ type: 'share_issued', token: record.token, record: updated });

  const resolvedOrigin =
    origin || (typeof window !== 'undefined' ? window.location.origin : 'https://busgo.app');
  const params = new URLSearchParams({
    share: '1',
    token: record.token,
    pnr: booking.id,
    bus: updated.busNumber,
    from: booking.source,
    to: booking.destination,
    t0: String(updated.tripStartMs),
    exp: String(updated.expiresAt),
  });

  return {
    allowed: true,
    url: `${resolvedOrigin}/track/${encodeURIComponent(booking.id)}?${params.toString()}`,
    record: updated,
    sharesUsed: nextCount,
    remaining: Math.max(0, MAX_SHARE_VIEWERS - Math.max(nextCount, updated.openedViewerIds.length)),
  };
}

function getOrCreateTabViewerId(token) {
  const key = `busgo_viewer_${token}`;
  try {
    let vid = window.sessionStorage.getItem(key);
    if (!vid) {
      vid = `VW-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      window.sessionStorage.setItem(key, vid);
    }
    return vid;
  } catch {
    return `VW-${Math.random().toString(36).slice(2, 9)}`;
  }
}

/**
 * Validate and register a viewer opening a shared live tracking link.
 * Allows max 2 unique people/tabs and blocks once journey expires.
 */
export function registerShareViewer({
  token,
  booking = null,
  bus = null,
  urlMeta = {},
}) {
  if (!token) {
    return {
      status: 'unauthorized',
      message: 'Valid tracking permission required. Only the ticket booker or invited family can view this bus.',
    };
  }

  const reg = readRegistry();
  let record = reg[token];

  if (!record) {
    const fallbackExp = Number(urlMeta.exp) || (booking ? getBookingExpiryMs(booking, bus) : 0);
    if (!fallbackExp) {
      return {
        status: 'unauthorized',
        message: 'Invalid or unrecognized tracking link.',
      };
    }
    record = {
      token,
      bookingId: booking?.id || urlMeta.pnr || 'SHARED',
      busNumber: booking?.busNumber || bus?.busNumber || urlMeta.bus || '',
      source: booking?.source || urlMeta.from || '',
      destination: booking?.destination || urlMeta.to || '',
      bookerId: booking?.userId || '',
      maxViewers: MAX_SHARE_VIEWERS,
      sharesIssued: 1,
      sharedLabels: [],
      openedViewerIds: [],
      tripStartMs: Number(urlMeta.t0) || Date.now(),
      expiresAt: fallbackExp,
      expiredManually: false,
    };
  }

  const urlExp = Number(urlMeta.exp) || 0;
  const effectiveExp = urlExp > 0 ? Math.min(record.expiresAt || urlExp, urlExp) : record.expiresAt;

  if (
    record.expiredManually ||
    booking?.status === 'Completed' ||
    booking?.status === 'Cancelled' ||
    (effectiveExp && Date.now() >= effectiveExp)
  ) {
    return {
      status: 'expired',
      message: 'Tracking link has expired because the journey is over.',
      record,
    };
  }

  const viewerId = getOrCreateTabViewerId(token);
  const existingIndex = (record.openedViewerIds || []).indexOf(viewerId);
  if (existingIndex !== -1) {
    return {
      status: 'allowed',
      viewerNumber: existingIndex + 1,
      viewersUsed: record.openedViewerIds.length,
      record,
    };
  }

  if ((record.openedViewerIds || []).length >= MAX_SHARE_VIEWERS) {
    return {
      status: 'limit_reached',
      message: SHARE_LIMIT_MESSAGE,
      record,
    };
  }

  const updated = {
    ...record,
    openedViewerIds: [...(record.openedViewerIds || []), viewerId],
  };
  reg[token] = updated;
  writeRegistry(reg);
  broadcastTrackUpdate({ type: 'viewer_joined', token, record: updated });

  return {
    status: 'allowed',
    viewerNumber: updated.openedViewerIds.length,
    viewersUsed: updated.openedViewerIds.length,
    record: updated,
  };
}

export function expireShareRecord(token, bookingId = '') {
  if (!token && !bookingId) return;
  const resolvedToken = token || getBookingShareToken(bookingId);
  const reg = readRegistry();
  const existing = reg[resolvedToken] || {
    token: resolvedToken,
    bookingId,
    openedViewerIds: [],
    sharesIssued: 0,
    maxViewers: MAX_SHARE_VIEWERS,
  };
  const updated = {
    ...existing,
    expiredManually: true,
    expiresAt: Date.now() - 1000,
  };
  reg[resolvedToken] = updated;
  writeRegistry(reg);
  broadcastTrackUpdate({ type: 'trip_expired', token: resolvedToken, bookingId });
}

export function updateShareTripStart(token, tripStartMs) {
  if (!token || !tripStartMs) return;
  const reg = readRegistry();
  if (!reg[token]) return;
  reg[token] = { ...reg[token], tripStartMs };
  writeRegistry(reg);
}
