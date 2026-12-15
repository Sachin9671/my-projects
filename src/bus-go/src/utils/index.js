/**
 * Format numeric amount into Indian Rupee currency string.
 */
export function formatCurrency(amount) {
  const value = Number(amount) || 0;
  return `Rs. ${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

/**
 * Get today's date as YYYY-MM-DD in local time.
 */
export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Get tomorrow's date as YYYY-MM-DD in local time.
 */
export function getTomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Format YYYY-MM-DD date string to readable display format.
 */
export function formatDate(dateStr, withWeekday = false) {
  if (!dateStr) return 'Flexible Date';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    weekday: withWeekday ? 'short' : undefined,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Convert "HH:MM" time string into minutes from midnight.
 */
export function parseTimeMinutes(timeStr = '00:00') {
  const [hh, mm] = String(timeStr).split(':').map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

/**
 * Convert duration string like "6h 30m" into total minutes.
 */
export function parseDurationMinutes(durationStr = '0h 0m') {
  const hMatch = String(durationStr).match(/(\d+)\s*h/i);
  const mMatch = String(durationStr).match(/(\d+)\s*m/i);
  const hours = hMatch ? Number(hMatch[1]) : 0;
  const mins = mMatch ? Number(mMatch[1]) : 0;
  return hours * 60 + mins;
}

/**
 * Determine time slot bucket from "HH:MM" departure time.
 */
export function getDepartureSlot(timeStr) {
  const hour = Number(String(timeStr || '00:00').split(':')[0]);
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

/**
 * Calculate 5% GST tax on base fare after discount.
 */
export function calcTax(amount) {
  return Math.round(Math.max(0, Number(amount) || 0) * 0.05);
}

/**
 * Calculate convenience fee (Rs. 20 per seat).
 */
export function calcConvenienceFee(seatCount) {
  return Math.max(0, Number(seatCount) || 0) * 20;
}

/**
 * Validate and apply promo code against available offers.
 */
export function applyPromo(code, subtotal, offers = []) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discount: 0, offer: null, message: 'Please enter a promo code.' };
  }

  const offer = offers.find((o) => o.code.toUpperCase() === normalized && o.active !== false);
  if (!offer) {
    return { valid: false, discount: 0, offer: null, message: `Invalid or expired promo code "${normalized}".` };
  }

  if (subtotal < offer.minAmount) {
    return {
      valid: false,
      discount: 0,
      offer: null,
      message: `Minimum fare of ${formatCurrency(offer.minAmount)} required for ${offer.code}.`,
    };
  }

  let discount = 0;
  if (offer.discountType === 'percent') {
    discount = Math.round((subtotal * offer.discountValue) / 100);
    if (offer.maxDiscount) {
      discount = Math.min(discount, offer.maxDiscount);
    }
  } else {
    discount = offer.discountValue;
  }

  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    discount,
    offer,
    message: `Promo ${offer.code} applied! You saved ${formatCurrency(discount)}.`,
  };
}

/**
 * Generate unique BusGo booking ID / PNR reference.
 */
export function generatePNR() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `BG${num}`;
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validatePhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || '').replace(/\s+/g, ''));
}

export function validatePassword(password) {
  return String(password || '').length >= 6;
}

/**
 * Build deterministic seat layout for a bus (sleeper vs seater) with berth-level pricing.
 */
export function generateBusSeats(type = 'AC Sleeper', seed = 1, basePrice = 800) {
  const isSleeper = /sleeper/i.test(type);
  const seats = [];
  const base = Math.max(300, Number(basePrice) || 800);

  const calcBerthPrice = (deck, position) => {
    let delta = 0;
    if (deck === 'lower' && position === 'single') delta = 180;
    else if (deck === 'lower' && position === 'double') delta = 80;
    else if (deck === 'upper' && position === 'single') delta = 60;
    return Math.round((base + delta) / 10) * 10;
  };

  if (isSleeper) {
    // 18 Lower (6 rows x [1 Single Left + 2 Double Right]) + 18 Upper = 36 sleeper berths
    for (let i = 1; i <= 18; i++) {
      const hash = (seed * 17 + i * 31) % 19;
      const status = hash < 5 ? 'booked' : 'available';
      const seatType = status === 'available' && (i === 3 || i === 9 || i === 15) ? 'ladies' : 'regular';
      const position = (i - 1) % 3 === 0 ? 'single' : 'double';
      seats.push({
        id: `L${i}`,
        number: `L${i}`,
        deck: 'lower',
        position,
        price: calcBerthPrice('lower', position),
        hasCurtain: true,
        status,
        type: seatType,
      });
    }
    for (let i = 1; i <= 18; i++) {
      const hash = (seed * 23 + i * 29) % 17;
      const status = hash < 4 ? 'booked' : 'available';
      const seatType = status === 'available' && (i === 4 || i === 10) ? 'ladies' : 'regular';
      const position = (i - 1) % 3 === 0 ? 'single' : 'double';
      seats.push({
        id: `U${i}`,
        number: `U${i}`,
        deck: 'upper',
        position,
        price: calcBerthPrice('upper', position),
        hasCurtain: true,
        status,
        type: seatType,
      });
    }
  } else {
    // 40 seats (10 rows x 4 columns)
    for (let i = 1; i <= 40; i++) {
      const hash = (seed * 13 + i * 19) % 21;
      const status = hash < 6 ? 'booked' : 'available';
      const seatType = status === 'available' && (i === 2 || i === 6 || i === 14 || i === 22) ? 'ladies' : 'regular';
      seats.push({
        id: `S${i}`,
        number: `S${i}`,
        deck: 'lower',
        position: 'seater',
        price: base,
        hasCurtain: false,
        status,
        type: seatType,
      });
    }
  }

  return seats;
}

const SERIES_LETTERS = ['PB', 'HR', 'HP', 'DL', 'BG', 'SL'];

/**
 * Generate a deterministic commercial vehicle number plate.
 */
export function generateNumberPlate(stateCode = 'DL-01', seed = 1) {
  const prefix = stateCode.includes('-') ? stateCode : `${stateCode}-01`;
  const series = SERIES_LETTERS[Math.abs(seed) % SERIES_LETTERS.length];
  const digits = String(1000 + ((Math.abs(seed) * 733 + 219) % 8999)).padStart(4, '0');
  return `${prefix}-${series}-${digits}`;
}

/**
 * Generate sequential BUSGO fleet numbers like BUSGO-101, BUSGO-102.
 */
export function generateBusNumber(_source = 'Delhi', seed = 1) {
  const num = 100 + Math.max(1, Number(seed) || 1);
  return `BUSGO-${num}`;
}

/**
 * Build an offline SVG portrait avatar data URI for Driver & Conductor profiles.
 */
export function makeCrewAvatar(name = 'Driver', bg = '#e11d48') {
  const parts = String(name).trim().split(/\s+/);
  const initials = ((parts[0]?.[0] || 'B') + (parts[1]?.[0] || 'G')).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="20" fill="${bg}"/><circle cx="40" cy="28" r="13" fill="#ffffff" fill-opacity="0.28"/><path d="M18 68c2-13 12-20 22-20s20 7 22 20" fill="#ffffff" fill-opacity="0.28"/><text x="40" y="48" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="22" font-weight="800" fill="#ffffff">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Calculate road-adjusted distance (km) between two {lat, lng} points.
 */
export function calcRoadDistanceKm(c1, c2) {
  if (!c1 || !c2) return 240;
  const R = 6371;
  const dLat = ((c2.lat - c1.lat) * Math.PI) / 180;
  const dLng = ((c2.lng - c1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((c1.lat * Math.PI) / 180) *
      Math.cos((c2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const km = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.24;
  return Math.max(45, Math.round(km));
}

/**
 * Compute boarding gate open time (15 minutes prior to departure).
 */
export function getBoardingTime(departureTime = '22:00') {
  const mins = parseTimeMinutes(departureTime);
  const adjusted = (mins - 15 + 1440) % 1440;
  const hh = String(Math.floor(adjusted / 60)).padStart(2, '0');
  const mm = String(adjusted % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Add minutes to "HH:MM" time string, wrapping 24h.
 */
export function addMinutesFormatted(timeStr = '00:00', addMins = 0) {
  const total = (parseTimeMinutes(timeStr) + Math.round(addMins) + 1440) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Project Indian lat/lng coordinates onto a 600x660 SVG map viewport.
 */
export function projectIndiaCoords(lat, lng) {
  const minLat = 7.2;
  const maxLat = 35.8;
  const minLng = 67.8;
  const maxLng = 97.6;
  const padX = 42;
  const padY = 34;
  const width = 600 - padX * 2;
  const height = 660 - padY * 2;

  const x = padX + ((lng - minLng) / (maxLng - minLng)) * width;
  const y = padY + ((maxLat - lat) / (maxLat - minLat)) * height;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

/**
 * Normalize phone number to 10-digit Indian mobile string.
 */
export function normalizePhone10(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

/**
 * Format seat list and bus type into a readable summary (e.g. "L1, L2 - Sleeper Lower").
 */
export function formatSeatSummary(seats = [], busType = '') {
  const list = Array.isArray(seats) ? seats.filter(Boolean) : [];
  if (list.length === 0) return 'Confirmed Seat';

  const isSleeper = /sleeper/i.test(busType) || list.some((s) => /^[LU]\d+/i.test(s));
  if (!isSleeper) {
    return `${list.join(', ')} - Seater`;
  }

  const hasLower = list.some((s) => /^L/i.test(s));
  const hasUpper = list.some((s) => /^U/i.test(s));
  const deckLabel =
    hasLower && hasUpper
      ? 'Sleeper Lower & Upper'
      : hasLower
        ? 'Sleeper Lower'
        : hasUpper
          ? 'Sleeper Upper'
          : 'Sleeper';
  return `${list.join(', ')} - ${deckLabel}`;
}

/**
 * Build unique QR code JSON payload containing PNR + Seat + Name.
 */
export function buildTicketQrPayload(booking) {
  if (!booking) return '';
  const names = (booking.passengers || [])
    .map((p) => p?.name)
    .filter(Boolean)
    .join(', ');
  return JSON.stringify({
    pnr: booking.id,
    seat: (booking.seats || []).join(', '),
    name: names || 'Verified Passenger',
    from: booking.source || '',
    to: booking.destination || '',
    busNo: booking.busNumber || booking.busId || '',
  });
}

/**
 * Parse scanned QR text (JSON payload or plain PNR string).
 */
export function parseTicketQrPayload(rawText = '') {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && parsed.pnr) {
      return {
        pnr: String(parsed.pnr).trim().toUpperCase(),
        seat: parsed.seat ? String(parsed.seat) : '',
        name: parsed.name ? String(parsed.name) : '',
        from: parsed.from ? String(parsed.from) : '',
        to: parsed.to ? String(parsed.to) : '',
        busNo: parsed.busNo ? String(parsed.busNo) : '',
      };
    }
  } catch {
    // Not JSON — check for PNR pattern or plain code
  }

  const pnrMatch = trimmed.match(/\b(BUSGO\d+|BG\d+)\b/i);
  return {
    pnr: (pnrMatch ? pnrMatch[1] : trimmed.split(/[-\s|]/)[0]).toUpperCase(),
    seat: '',
    name: '',
    from: '',
    to: '',
    busNo: '',
  };
}

/**
 * Build formatted Digital Boarding Pass message for WhatsApp delivery.
 */
export function buildBoardingPassMessage(booking, trackUrl = '') {
  if (!booking) return '';
  const paxNames = (booking.passengers || [])
    .map((p) => p?.name)
    .filter(Boolean)
    .join(', ') || 'Passenger';
  const seatSummary = formatSeatSummary(booking.seats || [], booking.busType || '');
  const busNo = booking.busNumber || booking.busId || 'BUSGO-101';
  const dateText = formatDate(booking.travelDate, true);
  const timeText = booking.departureTime || '';
  const resolvedTrackUrl =
    trackUrl || `https://busgo.app/track/${encodeURIComponent(booking.id)}`;

  return [
    `BUSGO Travels - Ticket Confirmed ✅`,
    `Name: ${paxNames}`,
    `From: ${booking.source} To: ${booking.destination}`,
    `Date: ${dateText} Time: ${timeText}`,
    `Seat: ${seatSummary}`,
    booking.selectedMeal?.name
      ? `Meal: ${booking.selectedMeal.name} (x${booking.selectedMeal.quantity || 1})`
      : null,
    `Bus No: ${busNo}`,
    `PNR: ${booking.id}`,
    `Track Live Bus: ${resolvedTrackUrl}`,
    `Show this QR to conductor`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Parse route distance in KM from string ("312 km") or number.
 */
export function parseDistanceKm(distanceInput, fallbackKm = 240) {
  if (typeof distanceInput === 'number' && !Number.isNaN(distanceInput)) {
    return Math.max(20, Math.round(distanceInput));
  }
  const match = String(distanceInput || '').match(/(\d+(?:\.\d+)?)/);
  return match ? Math.max(20, Math.round(Number(match[1]))) : fallbackKm;
}

/**
 * Compute KM-based meal service surcharge (short routes = small charge, long routes = bigger charge).
 */
export function getDistanceMealTier(distanceKm = 240) {
  const km = parseDistanceKm(distanceKm);
  const kmSurcharge = Math.max(15, Math.round((km * 0.22) / 5) * 5);
  let tierLabel = 'Medium Route';
  if (km <= 150) tierLabel = 'Short Route';
  else if (km <= 320) tierLabel = 'Medium Route';
  else tierLabel = 'Long Route';
  return { km, kmSurcharge, tierLabel };
}

/**
 * Compute route-adjusted meal price in INR for a given route distance in KM.
 */
export function calcMealPrice(meal, distanceKm = 240) {
  if (!meal) return 0;
  const { kmSurcharge } = getDistanceMealTier(distanceKm);
  return Math.round((Number(meal.basePrice) || 0) + kmSurcharge);
}

/**
 * Build live bus tracking update message for WhatsApp & SMS sharing.
 */
export function buildLiveTrackMessage(info, trackUrl = '') {
  if (!info) return '';
  return [
    `*BUSGO Travels Live Tracking (Apni Bus, Apna Safar)*`,
    `Bus No.: *${info.busNumber}* (BUSGO Travels)`,
    `Route: ${info.source} -> ${info.destination}`,
    `Current Location: ${info.currentLocation}`,
    `Speed: ${info.speed} km/h | Progress: ${info.progress}%`,
    `Next Stop: ${info.nextStop} | ETA: ${info.eta}`,
    `Status: ${info.statusLabel}`,
    trackUrl ? `Track Live: ${trackUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Construct WhatsApp wa.me deep link for an Indian mobile number (or general share if empty).
 */
export function getWhatsAppUrl(phone, message) {
  const clean = normalizePhone10(phone);
  const target = clean ? `91${clean}` : '';
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

/**
 * Construct native SMS deep link for a mobile number.
 */
export function getSmsUrl(phone, message) {
  const clean = normalizePhone10(phone);
  const target = clean ? `+91${clean}` : '';
  return `sms:${target}?body=${encodeURIComponent(message)}`;
}

const UPI_HANDLES = {
  okaxis: { bank: 'Axis Bank', app: 'Google Pay' },
  okicici: { bank: 'ICICI Bank', app: 'Google Pay' },
  oksbi: { bank: 'State Bank of India', app: 'Google Pay' },
  okhdfcbank: { bank: 'HDFC Bank', app: 'Google Pay' },
  ybl: { bank: 'Yes Bank', app: 'PhonePe' },
  ibl: { bank: 'ICICI Bank', app: 'PhonePe' },
  axl: { bank: 'Axis Bank', app: 'PhonePe' },
  paytm: { bank: 'Paytm Payments Bank', app: 'Paytm' },
  upi: { bank: 'NPCI BHIM', app: 'BHIM UPI' },
  apl: { bank: 'Axis Bank', app: 'Amazon Pay' },
};

/**
 * Validate and resolve a UPI VPA (Virtual Payment Address) for verification cards.
 */
export function verifyUpiVpa(vpa = '', fallbackHolder = 'Verified Traveler') {
  const clean = String(vpa || '').trim().toLowerCase();
  const match = clean.match(/^([a-z0-9._-]{2,})@([a-z0-9]{2,})$/);
  if (!match) {
    return {
      valid: false,
      vpa: clean,
      holderName: '',
      bankName: '',
      appName: '',
      message: 'Enter a valid UPI ID (e.g. name@okaxis, name@ybl, name@paytm).',
    };
  }
  const [, prefix, handle] = match;
  const info = UPI_HANDLES[handle] || { bank: 'Partner UPI Bank', app: 'UPI App' };
  const prettyPrefix = prefix
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, '')
    .trim();
  const holderName =
    prettyPrefix.length >= 3
      ? prettyPrefix.replace(/\b\w/g, (c) => c.toUpperCase())
      : fallbackHolder;

  return {
    valid: true,
    vpa: clean,
    holderName,
    bankName: info.bank,
    appName: info.app,
    message: `Verified: ${holderName} (${info.bank})`,
  };
}

/**
 * Detect card network & validate card number (supports masked demo numbers).
 */
export function detectCardNetwork(rawNumber = '') {
  const str = String(rawNumber || '').trim();
  const digits = str.replace(/\D/g, '');
  if (str.includes('••••') && digits.length >= 8) {
    return { valid: true, network: 'VISA', last4: digits.slice(-4), bank: 'HDFC Bank' };
  }
  if (digits.length < 13 || digits.length > 19) {
    return { valid: false, network: 'CARD', last4: digits.slice(-4), bank: '' };
  }
  let network = 'RuPay';
  let bank = 'SBI Card';
  if (digits.startsWith('4')) {
    network = 'VISA';
    bank = 'HDFC Bank';
  } else if (/^(5[1-5]|2[2-7])/.test(digits)) {
    network = 'Mastercard';
    bank = 'ICICI Bank';
  } else if (/^(34|37)/.test(digits)) {
    network = 'Amex';
    bank = 'American Express';
  }
  return { valid: true, network, last4: digits.slice(-4), bank };
}

/**
 * Generate a 4-digit SmartBus Captain boarding verification PIN.
 */
export function generateBoardingPin(seedStr = 'BG') {
  let acc = 0;
  for (let i = 0; i < seedStr.length; i++) {
    acc = (acc * 31 + seedStr.charCodeAt(i)) % 9000;
  }
  return String(1000 + acc);
}

/**
 * Resolve exact fare for a specific seat/berth number on a bus.
 */
export function getSeatPrice(bus, seatNumber) {
  if (!bus) return 0;
  const found = (bus.seats || []).find((s) => s.number === seatNumber);
  return Number(found?.price ?? bus.price) || 0;
}

/**
 * Calculate total base fare for selected seats/berths on a bus.
 */
export function calcSeatsTotal(bus, selectedSeats = []) {
  return (selectedSeats || []).reduce((sum, num) => sum + getSeatPrice(bus, num), 0);
}

/**
 * Generate a simulated 12-digit UTR / Payment Verification reference.
 */
export function generateTxnRef(prefix = 'UTR') {
  const num = Math.floor(100000000000 + Math.random() * 899999999999);
  return `${prefix}${num}`;
}
