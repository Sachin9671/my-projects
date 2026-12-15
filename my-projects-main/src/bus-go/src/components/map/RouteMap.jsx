import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiZoomIn,
  FiZoomOut,
  FiMaximize2,
  FiNavigation,
  FiArrowRight,
  FiClock,
  FiMapPin,
  FiRepeat,
  FiLayers,
} from 'react-icons/fi';
import { CITY_COORDS } from '../../data';
import { useApp } from '../../context/AppContext';
import { formatCurrency, getTodayISO, projectIndiaCoords } from '../../utils';
import { isBookingExpired } from '../../utils/liveShareSecurity';

// Simplified accurate mainland India border coordinates (lat, lng)
const INDIA_OUTLINE_COORDS = [
  [35.4, 74.4],
  [35.1, 77.6],
  [33.8, 79.1],
  [32.1, 78.7],
  [31.1, 79.1],
  [30.1, 80.6],
  [28.7, 80.1],
  [27.5, 83.6],
  [26.7, 88.0],
  [27.9, 88.6],
  [27.1, 89.8],
  [27.8, 92.2],
  [29.0, 95.4],
  [28.0, 97.1],
  [26.4, 95.3],
  [24.5, 94.6],
  [22.9, 93.1],
  [23.7, 91.4],
  [25.1, 92.2],
  [25.2, 89.8],
  [26.4, 88.3],
  [24.4, 88.5],
  [22.0, 88.9],
  [21.4, 87.3],
  [19.8, 86.0],
  [17.7, 83.3],
  [15.8, 80.8],
  [13.1, 80.3],
  [10.8, 79.8],
  [9.2, 79.2],
  [8.1, 77.5],
  [8.5, 76.8],
  [10.2, 76.1],
  [12.9, 74.8],
  [15.4, 73.8],
  [19.0, 72.8],
  [20.8, 72.7],
  [21.7, 72.2],
  [20.7, 70.4],
  [22.4, 69.0],
  [23.5, 68.5],
  [24.2, 71.0],
  [25.5, 70.5],
  [27.2, 69.6],
  [29.8, 73.8],
  [31.5, 74.6],
  [32.7, 74.5],
  [34.3, 73.8],
];

// Delhi Metro inspired vibrant line palette (keep red reserved exclusively for the live moving bus dot)
const METRO_LINES = [
  { name: 'Blue Line', color: '#2563eb' },
  { name: 'Yellow Line', color: '#eab308' },
  { name: 'Green Line', color: '#16a34a' },
  { name: 'Orange Line', color: '#f97316' },
  { name: 'Violet Line', color: '#9333ea' },
  { name: 'Magenta Line', color: '#db2777' },
  { name: 'Aqua Line', color: '#06b6d4' },
  { name: 'Pink Line', color: '#ec4899' },
];

const CITY_METRO_LINE = {
  Ludhiana: { name: 'Blue Line', color: '#2563eb' },
  Amritsar: { name: 'Green Line', color: '#16a34a' },
  Jalandhar: { name: 'Orange Line', color: '#f97316' },
  Barnala: { name: 'Violet Line', color: '#9333ea' },
  Shimla: { name: 'Yellow Line', color: '#eab308' },
  Manali: { name: 'Magenta Line', color: '#db2777' },
  Hisar: { name: 'Aqua Line', color: '#06b6d4' },
  Rohtak: { name: 'Pink Line', color: '#ec4899' },
  Chandigarh: { name: 'Yellow Line', color: '#eab308' },
  Dharamshala: { name: 'Aqua Line', color: '#06b6d4' },
};

const INTERCHANGE_HUBS = new Set([
  'Delhi',
  'Ludhiana',
  'Amritsar',
  'Jalandhar',
  'Patiala',
  'Bathinda',
  'Chandigarh',
  'Ambala',
  'Karnal',
  'Panipat',
  'Rohtak',
  'Hisar',
  'Sirsa',
  'Shimla',
  'Manali',
  'Dharamshala',
]);

function getMetroLineInfo(route, toCity = '') {
  if (!route) return METRO_LINES[0];
  const target = toCity || route.destination;
  if (CITY_METRO_LINE[target]) return CITY_METRO_LINE[target];
  if (CITY_METRO_LINE[route.destination]) return CITY_METRO_LINE[route.destination];
  if (CITY_METRO_LINE[route.source]) return CITY_METRO_LINE[route.source];

  const key = `${route.source}-${route.destination}`;
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  return METRO_LINES[hash % METRO_LINES.length];
}

// Compute curved Bezier control point with clean parallel Metro corridor separation
function getCurvePoints(p1, p2, laneSlot = 1) {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;

  const sign = laneSlot >= 0 ? 1 : -1;
  const magnitude = Math.abs(laneSlot);
  const baseCurve = Math.max(4.5, Math.min(18, dist * 0.14));
  const laneGap = (magnitude - 1) * 3.2;
  const offset = sign * (baseCurve + laneGap);

  return {
    cx: mx + nx * offset,
    cy: my + ny * offset,
  };
}

function pointOnQuadratic(p1, c, p2, t) {
  const inv = 1 - t;
  return {
    x: inv * inv * p1.x + 2 * inv * t * c.x + t * t * p2.x,
    y: inv * inv * p1.y + 2 * inv * t * c.y + t * t * p2.y,
  };
}

// Derive realistic intermediate station stops along the Metro corridor
function buildRouteStopDots(route, p1, ctrl, p2, cityPoints, buses) {
  const stops = [{ name: route.source, t: 0, isTerminal: true, role: 'Origin Station' }];

  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const segLenSq = dx * dx + dy * dy || 1;
  const segLen = Math.sqrt(segLenSq);

  const candidates = [];
  Object.values(cityPoints).forEach((city) => {
    if (city.name === route.source || city.name === route.destination) return;
    const t = ((city.x - p1.x) * dx + (city.y - p1.y) * dy) / segLenSq;
    if (t < 0.14 || t > 0.86) return;

    const projX = p1.x + t * dx;
    const projY = p1.y + t * dy;
    const perpDist = Math.hypot(city.x - projX, city.y - projY);
    const maxCorridorWidth = Math.max(4.2, segLen * 0.14);
    if (perpDist <= maxCorridorWidth) {
      candidates.push({ name: city.name, t, perpDist });
    }
  });

  candidates.sort((a, b) => a.t - b.t);

  const picked = [];
  candidates.forEach((cand) => {
    const lastT = picked.length > 0 ? picked[picked.length - 1].t : 0;
    if (cand.t - lastT >= 0.17 && 1 - cand.t >= 0.14 && picked.length < 4) {
      picked.push(cand);
    }
  });

  if (picked.length >= 2) {
    picked.forEach((stop) => {
      stops.push({ name: stop.name, t: stop.t, isTerminal: false, role: 'Station' });
    });
  } else {
    const matchingBus = buses.find(
      (b) =>
        (b.source === route.source && b.destination === route.destination) ||
        (b.source === route.destination && b.destination === route.source)
    );
    const midCheckpoints = (matchingBus?.routeCheckpoints || [])
      .filter((cp) => !cp.isTerminal && cp.progress > 10 && cp.progress < 90)
      .slice(0, 3);

    if (midCheckpoints.length > 0) {
      midCheckpoints.forEach((cp) => {
        stops.push({
          name: cp.name,
          t: cp.progress / 100,
          isTerminal: false,
          role: 'Station',
        });
      });
    } else {
      stops.push(
        { name: `${route.source} Bypass`, t: 0.28, isTerminal: false, role: 'Station' },
        { name: 'Midway Halt', t: 0.55, isTerminal: false, role: 'Station' },
        { name: `${route.destination} Stand`, t: 0.82, isTerminal: false, role: 'Station' }
      );
    }
  }

  stops.push({ name: route.destination, t: 1, isTerminal: true, role: 'Destination Station' });

  return stops.map((s) => ({
    ...s,
    pos: pointOnQuadratic(p1, ctrl, p2, s.t),
  }));
}

export default function RouteMap({
  mode = 'network', // 'network' | 'track'
  routes = [],
  buses = [],
  selectedRoute = null,
  onSelectRoute = null,
  selectedCity = '',
  onSelectCity = null,
  trackBus = null,
  trackProgress = 42,
  liveSpeed = 68,
  checkpoints = [],
  heightClass = 'h-[460px]',
}) {
  const navigate = useNavigate();
  const { currentUser, bookings } = useApp();
  const [zoom, setZoom] = useState(1);
  const [showAllRoutes, setShowAllRoutes] = useState(false);
  const [showLiveFleet, setShowLiveFleet] = useState(true);
  const [fromCity, setFromCity] = useState('Delhi');
  const [toCity, setToCity] = useState('Ludhiana');
  const [livePhase, setLivePhase] = useState(() => (Date.now() % 60000) / 60000);

  // Only show live bus dots in network preview for buses booked by the logged-in user (security rule)
  const myActiveBookedBuses = useMemo(() => {
    if (!currentUser) return [];
    return (bookings || []).filter(
      (b) =>
        (b.userId === currentUser.id ||
          b.userEmail?.toLowerCase() === currentUser.email?.toLowerCase()) &&
        !isBookingExpired(b)
    );
  }, [currentUser, bookings]);

  // Smooth real-time ticker so authorized Red Bus Dots move continuously along Metro lines
  useEffect(() => {
    if (mode !== 'network' || !showLiveFleet || myActiveBookedBuses.length === 0) return undefined;
    const id = setInterval(() => {
      setLivePhase((Date.now() % 60000) / 60000);
    }, 150);
    return () => clearInterval(id);
  }, [mode, showLiveFleet, myActiveBookedBuses.length]);

  const indiaPath = useMemo(() => {
    const pts = INDIA_OUTLINE_COORDS.map(([lat, lng]) => projectIndiaCoords(lat, lng));
    return (
      pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ') + ' Z'
    );
  }, []);

  const cityPoints = useMemo(() => {
    const map = {};
    Object.entries(CITY_COORDS).forEach(([name, info]) => {
      map[name] = {
        ...info,
        name,
        ...projectIndiaCoords(info.lat, info.lng),
      };
    });
    return map;
  }, []);

  const fromOptions = useMemo(() => {
    const set = new Set();
    routes.forEach((r) => {
      if (cityPoints[r.source] && cityPoints[r.destination]) {
        set.add(r.source);
        set.add(r.destination);
      }
    });
    const arr = Array.from(set);
    arr.sort((a, b) => {
      if (a === 'Delhi') return -1;
      if (b === 'Delhi') return 1;
      return a.localeCompare(b);
    });
    return arr;
  }, [routes, cityPoints]);

  const toOptions = useMemo(() => {
    const set = new Set();
    routes.forEach((r) => {
      if (r.source === fromCity && cityPoints[r.destination]) {
        set.add(r.destination);
      } else if (r.destination === fromCity && cityPoints[r.source]) {
        set.add(r.source);
      }
    });
    const priority = ['Ludhiana', 'Amritsar', 'Jalandhar', 'Barnala', 'Shimla', 'Manali', 'Hisar', 'Rohtak'];
    return Array.from(set).sort((a, b) => {
      const ia = priority.indexOf(a);
      const ib = priority.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [routes, fromCity, cityPoints]);

  useEffect(() => {
    if (selectedRoute?.source && selectedRoute?.destination) {
      setFromCity(selectedRoute.source);
      setToCity(selectedRoute.destination);
    }
  }, [selectedRoute]);

  useEffect(() => {
    if (mode !== 'network' || routes.length === 0) return;

    const hasDelhiLudhiana = routes.some(
      (r) =>
        (r.source === 'Delhi' && r.destination === 'Ludhiana') ||
        (r.source === 'Ludhiana' && r.destination === 'Delhi')
    );

    if (!fromOptions.includes(fromCity)) {
      if (hasDelhiLudhiana) {
        setFromCity('Delhi');
        setToCity('Ludhiana');
      } else if (routes[0]) {
        setFromCity(routes[0].source);
        setToCity(routes[0].destination);
      }
      return;
    }

    if (toOptions.length > 0 && !toOptions.includes(toCity)) {
      setToCity(toOptions.includes('Ludhiana') ? 'Ludhiana' : toOptions[0]);
    }
  }, [mode, routes, fromOptions, toOptions, fromCity, toCity]);

  const activeRoute = useMemo(() => {
    if (routes.length === 0) return null;
    const match = routes.find(
      (r) =>
        (r.source === fromCity && r.destination === toCity) ||
        (r.source === toCity && r.destination === fromCity)
    );
    const chosen = match || routes[0];
    if (chosen.source === toCity && chosen.destination === fromCity) {
      return {
        ...chosen,
        source: fromCity,
        destination: toCity,
      };
    }
    return chosen;
  }, [routes, fromCity, toCity]);

  const mappedRoutes = useMemo(() => {
    const bearingBuckets = new Map();

    return routes
      .map((r) => {
        const oriented =
          activeRoute && r.id === activeRoute.id
            ? activeRoute
            : r;
        const p1 = cityPoints[oriented.source];
        const p2 = cityPoints[oriented.destination];
        if (!p1 || !p2) return null;

        const angleBucket = Math.round(
          ((Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI) / 14
        );
        const bucketKey = `${oriented.source}-${angleBucket}`;
        const countInBucket = bearingBuckets.get(bucketKey) || 0;
        bearingBuckets.set(bucketKey, countInBucket + 1);

        const step = Math.floor(countInBucket / 2) + 1;
        const laneSlot = countInBucket % 2 === 0 ? step : -step;

        const ctrl = getCurvePoints(p1, p2, laneSlot);
        const lineInfo = getMetroLineInfo(oriented, oriented.destination);

        return {
          ...oriented,
          p1,
          p2,
          ctrl,
          color: lineInfo.color,
          lineName: lineInfo.name,
          pathD: `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${ctrl.cx.toFixed(1)} ${ctrl.cy.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
        };
      })
      .filter(Boolean);
  }, [routes, cityPoints, activeRoute]);

  const activeMappedRoute = useMemo(() => {
    if (!activeRoute) return mappedRoutes[0] || null;
    return mappedRoutes.find((r) => r.id === activeRoute.id) || mappedRoutes[0] || null;
  }, [mappedRoutes, activeRoute]);

  // Curated colourful Delhi-Metro trunk lines always visible in network mode (plus full 168+ when toggled)
  const visibleNetworkLines = useMemo(() => {
    if (mode !== 'network') return [];
    if (showAllRoutes) {
      return mappedRoutes.filter((r) => r.id !== activeMappedRoute?.id);
    }
    // Always show 12 iconic colourful trunk lines across Delhi, Punjab, Haryana & HP so it looks like a Metro map
    const trunkPairs = [
      ['Delhi', 'Ludhiana'],
      ['Delhi', 'Amritsar'],
      ['Delhi', 'Jalandhar'],
      ['Delhi', 'Barnala'],
      ['Delhi', 'Shimla'],
      ['Delhi', 'Manali'],
      ['Delhi', 'Hisar'],
      ['Delhi', 'Rohtak'],
      ['Ludhiana', 'Shimla'],
      ['Amritsar', 'Dharamshala'],
      ['Patiala', 'Ambala'],
      ['Bathinda', 'Sirsa'],
    ];
    const picked = [];
    const seen = new Set();
    trunkPairs.forEach(([a, b]) => {
      const found = mappedRoutes.find(
        (r) =>
          r.id !== activeMappedRoute?.id &&
          !seen.has(r.id) &&
          ((r.source === a && r.destination === b) || (r.source === b && r.destination === a))
      );
      if (found) {
        seen.add(found.id);
        picked.push(found);
      }
    });
    if (picked.length < 6) {
      mappedRoutes.slice(0, 10).forEach((r) => {
        if (r.id !== activeMappedRoute?.id && !seen.has(r.id)) {
          seen.add(r.id);
          picked.push(r);
        }
      });
    }
    return picked;
  }, [mode, showAllRoutes, mappedRoutes, activeMappedRoute]);

  const activeRouteStops = useMemo(() => {
    if (mode !== 'network' || !activeMappedRoute) return [];
    return buildRouteStopDots(
      activeMappedRoute,
      activeMappedRoute.p1,
      activeMappedRoute.ctrl,
      activeMappedRoute.p2,
      cityPoints,
      buses
    );
  }, [mode, activeMappedRoute, cityPoints, buses]);

  // Round station dots for all cities connected to visible Metro lines
  const networkStationDots = useMemo(() => {
    if (mode !== 'network') return [];
    const used = new Map();
    const lines = showAllRoutes
      ? mappedRoutes
      : [activeMappedRoute, ...visibleNetworkLines].filter(Boolean);

    lines.forEach((r) => {
      if (!used.has(r.source) && cityPoints[r.source]) {
        used.set(r.source, { ...cityPoints[r.source], lineColor: r.color });
      }
      if (!used.has(r.destination) && cityPoints[r.destination]) {
        used.set(r.destination, { ...cityPoints[r.destination], lineColor: r.color });
      }
    });

    return Array.from(used.values());
  }, [mode, showAllRoutes, mappedRoutes, activeMappedRoute, visibleNetworkLines, cityPoints]);

  // Live moving RED DOT buses: strictly restricted to the logged-in Ticket Booker's active bookings
  const fleetDots = useMemo(() => {
    if (mode !== 'network' || !showLiveFleet || myActiveBookedBuses.length === 0) return [];
    return myActiveBookedBuses
      .map((bk, idx) => {
        const matchedRoute = mappedRoutes.find(
          (r) =>
            (r.source === bk.source && r.destination === bk.destination) ||
            (r.source === bk.destination && r.destination === bk.source)
        );
        if (!matchedRoute) return null;
        const offset = (idx * 0.19) % 1;
        const t = 0.08 + ((livePhase + offset) % 1) * 0.84;
        const pos = pointOnQuadratic(matchedRoute.p1, matchedRoute.ctrl, matchedRoute.p2, t);
        return {
          id: `${bk.id}-${bk.busNumber}`,
          bookingId: bk.id,
          busNumber: bk.busNumber || bk.busId,
          route: matchedRoute,
          pos,
          isPrimary: true,
        };
      })
      .filter(Boolean);
  }, [mode, showLiveFleet, myActiveBookedBuses, mappedRoutes, livePhase]);

  const viewBox = useMemo(() => {
    if (mode === 'track' && trackBus) {
      const p1 = cityPoints[trackBus.source] || { x: 205, y: 183 };
      const p2 = cityPoints[trackBus.destination] || { x: 182, y: 135 };
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const span = Math.max(maxX - minX, maxY - minY, 48);
      const pad = span * 0.45;
      const boxW = (span + pad * 2) / zoom;
      const boxH = boxW * 0.72;
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      return `${(cx - boxW / 2).toFixed(1)} ${(cy - boxH / 2).toFixed(1)} ${boxW.toFixed(1)} ${boxH.toFixed(1)}`;
    }

    if (!showAllRoutes && activeMappedRoute) {
      const { p1, p2, ctrl } = activeMappedRoute;
      const minX = Math.min(p1.x, p2.x, ctrl.cx);
      const maxX = Math.max(p1.x, p2.x, ctrl.cx);
      const minY = Math.min(p1.y, p2.y, ctrl.cy);
      const maxY = Math.max(p1.y, p2.y, ctrl.cy);
      const spanX = Math.max(maxX - minX, 55);
      const spanY = Math.max(maxY - minY, 55);
      const baseW = Math.max(spanX + 68, (spanY + 54) * 1.35);
      const boxW = baseW / zoom;
      const boxH = boxW * 0.72;
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      return `${(cx - boxW / 2).toFixed(1)} ${(cy - boxH / 2).toFixed(1)} ${boxW.toFixed(1)} ${boxH.toFixed(1)}`;
    }

    const boxW = 148 / zoom;
    const boxH = 122 / zoom;
    const cx = 182;
    const cy = 151;
    return `${(cx - boxW / 2).toFixed(1)} ${(cy - boxH / 2).toFixed(1)} ${boxW.toFixed(1)} ${boxH.toFixed(1)}`;
  }, [mode, trackBus, showAllRoutes, activeMappedRoute, cityPoints, zoom]);

  const trackGeometry = useMemo(() => {
    if (mode !== 'track' || !trackBus) return null;
    const p1 = cityPoints[trackBus.source] || projectIndiaCoords(28.6139, 77.209);
    const p2 = cityPoints[trackBus.destination] || projectIndiaCoords(30.901, 75.8573);
    const ctrl = getCurvePoints(p1, p2, 1);
    const lineInfo = getMetroLineInfo(trackBus, trackBus.destination);
    const t = Math.min(1, Math.max(0, trackProgress / 100));
    const busPos = pointOnQuadratic(p1, ctrl, p2, t);

    const steps = 28;
    const traveledPts = [];
    for (let i = 0; i <= steps; i += 1) {
      const st = (i / steps) * t;
      const pt = pointOnQuadratic(p1, ctrl, p2, st);
      traveledPts.push(`${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
    }

    const stopMarkers = (checkpoints || []).map((cp) => ({
      ...cp,
      pos: pointOnQuadratic(p1, ctrl, p2, cp.progress / 100),
    }));

    return {
      p1,
      p2,
      ctrl,
      lineInfo,
      busPos,
      traveledPath: traveledPts.join(' '),
      stopMarkers,
    };
  }, [mode, trackBus, cityPoints, trackProgress, checkpoints]);

  const handleRoutePick = (r) => {
    setFromCity(r.source);
    setToCity(r.destination);
    if (onSelectRoute) onSelectRoute(r);
  };

  const handleCityPick = (cityName) => {
    if (onSelectCity) onSelectCity(cityName);
  };

  const handleSwapFromTo = () => {
    setFromCity(toCity);
    setToCity(fromCity);
  };

  const goSearchRoute = (src, dst) => {
    const params = new URLSearchParams({
      source: src,
      destination: dst,
      date: getTodayISO(),
      passengers: '1',
    });
    navigate(`/search?${params.toString()}`);
  };

  const activeRouteKey = activeMappedRoute
    ? `${activeMappedRoute.id}-${activeMappedRoute.source}-${activeMappedRoute.destination}`
    : 'none';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white shadow-soft">
      {/* Top Metro Map Toolbar */}
      <div className="border-b border-white/10 bg-slate-950/75 px-4 py-3 backdrop-blur space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-red-500 animate-ping" />
            {mode === 'track' && trackBus && trackGeometry ? (
              <span className="flex items-center gap-2 flex-wrap">
                <span>
                  Delhi Metro Style Corridor: {trackBus.source} to {trackBus.destination}
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: trackGeometry.lineInfo.color }}
                >
                  {trackGeometry.lineInfo.name}
                </span>
                <span className="font-mono text-amber-300">{trackBus.busNumber}</span>
              </span>
            ) : activeMappedRoute ? (
              <span className="flex items-center gap-2 flex-wrap">
                <span>
                  BUSGO Metro Map: {activeMappedRoute.source} to {activeMappedRoute.destination}
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: activeMappedRoute.color }}
                >
                  {activeMappedRoute.lineName} • {activeRouteStops.length} Stations • {activeMappedRoute.distance}
                </span>
              </span>
            ) : (
              <span>BUSGO Delhi Metro Style Route Map</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {mode === 'network' && (
              <>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showAllRoutes}
                  onClick={() => setShowAllRoutes((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all border ${
                    showAllRoutes
                      ? 'bg-sky-500/25 text-sky-200 border-sky-400/50'
                      : 'bg-white/10 text-slate-300 border-white/10 hover:bg-white/15'
                  }`}
                >
                  <FiLayers className="h-3 w-3" />
                  All 168 Lines: {showAllRoutes ? 'ON' : 'Trunk'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowLiveFleet((v) => !v)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    showLiveFleet
                      ? 'bg-red-500/25 text-red-200 border border-red-400/50'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {showLiveFleet ? 'Live Red Buses: ON' : 'Live Red Buses: OFF'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.3).toFixed(1))))}
              title="Zoom in"
              className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20 transition-colors"
            >
              <FiZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.3).toFixed(1))))}
              title="Zoom out"
              className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20 transition-colors"
            >
              <FiZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setShowAllRoutes(false);
                setFromCity('Delhi');
                setToCity('Ludhiana');
              }}
              title="Reset to Delhi to Ludhiana"
              className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20 transition-colors"
            >
              <FiMaximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* From - To Station Filter Bar (Network Mode) */}
        {mode === 'network' && fromOptions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-2.5 py-1.5">
              <label htmlFor="map-from-select" className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                From
              </label>
              <select
                id="map-from-select"
                value={fromCity}
                onChange={(e) => setFromCity(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer"
              >
                {fromOptions.map((city) => (
                  <option key={city} value={city} className="bg-slate-900 text-white">
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSwapFromTo}
              title="Swap From and To"
              className="rounded-lg border border-white/15 bg-white/10 p-1.5 text-slate-200 hover:bg-white/20 transition-colors"
            >
              <FiRepeat className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-2.5 py-1.5">
              <label htmlFor="map-to-select" className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                To
              </label>
              <select
                id="map-to-select"
                value={toCity}
                onChange={(e) => setToCity(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer"
              >
                {toOptions.map((city) => (
                  <option key={city} value={city} className="bg-slate-900 text-white">
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Metro Line Chips */}
            <div className="hidden md:flex items-center gap-1.5 ml-auto">
              {[
                { city: 'Ludhiana', color: '#2563eb' },
                { city: 'Amritsar', color: '#16a34a' },
                { city: 'Jalandhar', color: '#f97316' },
                { city: 'Barnala', color: '#9333ea' },
                { city: 'Shimla', color: '#eab308' },
              ]
                .filter((item) => toOptions.includes(item.city))
                .map((item) => {
                  const isActive = toCity === item.city;
                  return (
                    <button
                      key={item.city}
                      type="button"
                      onClick={() => setToCity(item.city)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
                        isActive
                          ? 'border-white/70 bg-white/20 text-white shadow-sm'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/80"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.city}
                    </button>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* SVG Delhi Metro Style Map Canvas */}
      <div className={`relative w-full ${heightClass} select-none`}>
        <svg
          viewBox={viewBox}
          className="h-full w-full transition-all duration-500"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <radialGradient id="metroBgGlow" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#16213e" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#070b14" stopOpacity="1" />
            </radialGradient>
            <filter id="metroGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="1.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="-200" y="-200" width="1000" height="1100" fill="url(#metroBgGlow)" />

          {/* Delhi Metro Schematic Grid */}
          {[25, 50, 75, 100, 125, 150, 175, 200, 225, 250, 275, 300, 350, 400, 450, 500].map((pos) => (
            <g key={pos} opacity="0.12">
              <line x1={pos} y1="0" x2={pos} y2="660" stroke="#64748b" strokeDasharray="1.5 3" strokeWidth="0.4" />
              <line x1="0" y1={pos} x2="600" y2={pos} stroke="#64748b" strokeDasharray="1.5 3" strokeWidth="0.4" />
            </g>
          ))}

          {/* India Region Map Silhouette */}
          <path
            d={indiaPath}
            fill="#0d1526"
            stroke="#334155"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />

          {/* NETWORK MODE — DELHI METRO STYLE */}
          {mode === 'network' && (
            <>
              {/* Colourful Metro Network Lines */}
              {visibleNetworkLines.map((r) => (
                <g
                  key={r.id}
                  className="cursor-pointer"
                  onClick={() => handleRoutePick(r)}
                >
                  <path d={r.pathD} fill="none" stroke="transparent" strokeWidth="6" />
                  <path
                    d={r.pathD}
                    fill="none"
                    stroke={r.color}
                    strokeWidth={showAllRoutes ? '1.1' : '1.75'}
                    strokeOpacity={showAllRoutes ? '0.45' : '0.78'}
                    strokeLinecap="round"
                  />
                </g>
              ))}

              {/* Round Station Dots for Every Connected City */}
              {networkStationDots.map((city) => {
                const isOnActiveRoute = activeRouteStops.some((s) => s.name === city.name);
                if (isOnActiveRoute) return null;
                const isHub = INTERCHANGE_HUBS.has(city.name);
                return (
                  <g
                    key={city.name}
                    className="cursor-pointer"
                    onClick={() => handleCityPick(city.name)}
                    opacity={showAllRoutes ? '0.68' : '0.92'}
                  >
                    {isHub && (
                      <circle
                        cx={city.x}
                        cy={city.y}
                        r="2.8"
                        fill="none"
                        stroke={city.lineColor || '#ffffff'}
                        strokeWidth="0.65"
                      />
                    )}
                    <circle
                      cx={city.x}
                      cy={city.y}
                      r={isHub ? '1.75' : '1.3'}
                      fill="#ffffff"
                      stroke={city.lineColor || '#0f172a'}
                      strokeWidth="0.8"
                    />
                    {!showAllRoutes && isHub && (
                      <text
                        x={city.x}
                        y={city.y - 3.2}
                        textAnchor="middle"
                        fontSize="2.8"
                        fontWeight="700"
                        fill="#cbd5e1"
                        stroke="#070b14"
                        strokeWidth="0.9"
                        paintOrder="stroke"
                        style={{ pointerEvents: 'none' }}
                      >
                        {city.name}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Highlighted Selected Metro Line */}
              <AnimatePresence mode="wait">
                {activeMappedRoute && (
                  <motion.g
                    key={activeRouteKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {/* Outer Glow */}
                    <motion.path
                      d={activeMappedRoute.pathD}
                      fill="none"
                      stroke={activeMappedRoute.color}
                      strokeWidth="5.4"
                      strokeOpacity="0.28"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.6, ease: 'easeInOut' }}
                    />

                    {/* Main Vibrant Metro Line */}
                    <motion.path
                      d={activeMappedRoute.pathD}
                      fill="none"
                      stroke={activeMappedRoute.color}
                      strokeWidth="3.0"
                      strokeOpacity="1"
                      strokeLinecap="round"
                      filter="url(#metroGlow)"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.6, ease: 'easeInOut' }}
                    />

                    {/* Crisp Metro Inner Rail */}
                    <motion.path
                      d={activeMappedRoute.pathD}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="0.7"
                      strokeOpacity="0.45"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.6, ease: 'easeInOut' }}
                    />

                    {/* Round Metro Station Dots along Selected Line */}
                    {activeRouteStops.map((stop, idx) => {
                      const isOrigin = idx === 0;
                      const isDest = idx === activeRouteStops.length - 1;
                      const labelOffsetY = stop.isTerminal ? -5.4 : idx % 2 === 0 ? -4.5 : 6.6;
                      const labelAnchor = isOrigin ? 'start' : isDest ? 'end' : 'middle';
                      const labelX = isOrigin
                        ? stop.pos.x + 2.2
                        : isDest
                          ? stop.pos.x - 2.2
                          : stop.pos.x;

                      return (
                        <motion.g
                          key={`${activeRouteKey}-${stop.name}`}
                          className="cursor-pointer"
                          onClick={() => {
                            if (stop.isTerminal) handleCityPick(stop.name);
                          }}
                          initial={{ opacity: 0, scale: 0.4 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.1 + idx * 0.06, duration: 0.22 }}
                        >
                          {/* Interchange Double Ring */}
                          {stop.isTerminal && (
                            <circle
                              cx={stop.pos.x}
                              cy={stop.pos.y}
                              r="4.8"
                              fill="none"
                              stroke="#ffffff"
                              strokeWidth="0.9"
                              strokeOpacity="0.85"
                            />
                          )}

                          {/* Metro Round Station Dot (White center + Bold Colored Ring) */}
                          <circle
                            cx={stop.pos.x}
                            cy={stop.pos.y}
                            r={stop.isTerminal ? 3.1 : 2.1}
                            fill="#ffffff"
                            stroke={activeMappedRoute.color}
                            strokeWidth={stop.isTerminal ? 1.5 : 1.15}
                          />

                          <text
                            x={labelX}
                            y={stop.pos.y + labelOffsetY}
                            textAnchor={labelAnchor}
                            fontSize={stop.isTerminal ? '4.4' : '3.2'}
                            fontWeight={stop.isTerminal ? '800' : '600'}
                            fill="#ffffff"
                            stroke="#070b14"
                            strokeWidth="1.2"
                            paintOrder="stroke"
                            style={{ pointerEvents: 'none' }}
                          >
                            {stop.name}
                          </text>
                        </motion.g>
                      );
                    })}
                  </motion.g>
                )}
              </AnimatePresence>

              {/* Moving RED DOTS for Live Buses (Visible only to Ticket Booker) */}
              {fleetDots.map((dot) => (
                <g
                  key={dot.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/track/${encodeURIComponent(dot.bookingId || dot.busNumber)}`)}
                >
                  <circle
                    cx={dot.pos.x}
                    cy={dot.pos.y}
                    r={dot.isPrimary ? '5.4' : '3.2'}
                    fill="#ef4444"
                    fillOpacity={dot.isPrimary ? '0.35' : '0.24'}
                  >
                    <animate
                      attributeName="r"
                      values={dot.isPrimary ? '3.5;7.2;3.5' : '2.2;4.4;2.2'}
                      dur="1.6s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle
                    cx={dot.pos.x}
                    cy={dot.pos.y}
                    r={dot.isPrimary ? '2.6' : '1.7'}
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth="0.75"
                  />
                  {dot.isPrimary && (
                    <g transform={`translate(${dot.pos.x}, ${dot.pos.y - 6.5})`}>
                      <rect
                        x="-15"
                        y="-6"
                        width="30"
                        height="6.2"
                        rx="2"
                        fill="#ef4444"
                        stroke="#ffffff"
                        strokeWidth="0.45"
                      />
                      <text
                        x="0"
                        y="-1.7"
                        textAnchor="middle"
                        fontSize="3.1"
                        fontWeight="800"
                        fill="#ffffff"
                        fontFamily="monospace"
                      >
                        {dot.busNumber}
                      </text>
                    </g>
                  )}
                </g>
              ))}
            </>
          )}

          {/* LIVE TRACKING CORRIDOR MODE — DELHI METRO LINE + MOVING RED DOT */}
          {mode === 'track' && trackGeometry && trackBus && (
            <>
              {/* Soft Colored Metro Glow */}
              <path
                d={`M ${trackGeometry.p1.x} ${trackGeometry.p1.y} Q ${trackGeometry.ctrl.cx} ${trackGeometry.ctrl.cy} ${trackGeometry.p2.x} ${trackGeometry.p2.y}`}
                fill="none"
                stroke={trackGeometry.lineInfo.color}
                strokeWidth="5.2"
                strokeOpacity="0.22"
                strokeLinecap="round"
              />

              {/* Full Colourful Metro Line */}
              <path
                d={`M ${trackGeometry.p1.x} ${trackGeometry.p1.y} Q ${trackGeometry.ctrl.cx} ${trackGeometry.ctrl.cy} ${trackGeometry.p2.x} ${trackGeometry.p2.y}`}
                fill="none"
                stroke={trackGeometry.lineInfo.color}
                strokeWidth="2.8"
                strokeOpacity="0.48"
                strokeLinecap="round"
              />

              {/* Completed Distance Segment (Bright Solid Metro Line) */}
              <path
                d={trackGeometry.traveledPath}
                fill="none"
                stroke={trackGeometry.lineInfo.color}
                strokeWidth="3.2"
                strokeLinecap="round"
                filter="url(#metroGlow)"
              />

              {/* Crisp Inner Track Line */}
              <path
                d={`M ${trackGeometry.p1.x} ${trackGeometry.p1.y} Q ${trackGeometry.ctrl.cx} ${trackGeometry.ctrl.cy} ${trackGeometry.p2.x} ${trackGeometry.p2.y}`}
                fill="none"
                stroke="#ffffff"
                strokeWidth="0.6"
                strokeOpacity="0.35"
                strokeLinecap="round"
              />

              {/* Round Station Dots along the Metro Line */}
              {trackGeometry.stopMarkers.map((stop, idx) => {
                const passed = trackProgress >= stop.progress;
                return (
                  <g key={stop.name}>
                    {stop.isTerminal && (
                      <circle
                        cx={stop.pos.x}
                        cy={stop.pos.y}
                        r="5.3"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="0.9"
                        strokeOpacity="0.85"
                      />
                    )}
                    <circle
                      cx={stop.pos.x}
                      cy={stop.pos.y}
                      r={stop.isTerminal ? 3.5 : 2.35}
                      fill={passed ? trackGeometry.lineInfo.color : '#ffffff'}
                      stroke={passed ? '#ffffff' : trackGeometry.lineInfo.color}
                      strokeWidth={stop.isTerminal ? 1.4 : 1.1}
                    />
                    <text
                      x={stop.pos.x + (idx % 2 === 0 ? 4.8 : -4.8)}
                      y={stop.pos.y + (stop.isTerminal ? -5.2 : 1.5)}
                      textAnchor={idx % 2 === 0 ? 'start' : 'end'}
                      fontSize={stop.isTerminal ? '5.0' : '3.8'}
                      fontWeight={stop.isTerminal ? '800' : '600'}
                      fill="#ffffff"
                      stroke="#070b14"
                      strokeWidth="1.2"
                      paintOrder="stroke"
                    >
                      {stop.name}
                    </text>
                  </g>
                );
              })}

              {/* Moving RED DOT for Live Bus */}
              <g transform={`translate(${trackGeometry.busPos.x}, ${trackGeometry.busPos.y})`}>
                <circle r="10" fill="#ef4444" fillOpacity="0.32">
                  <animate attributeName="r" values="6;12;6" dur="1.4s" repeatCount="indefinite" />
                </circle>
                <circle r="4.8" fill="#ef4444" stroke="#ffffff" strokeWidth="1.4" />
                <rect
                  x="-32"
                  y="-19"
                  width="64"
                  height="10.5"
                  rx="3"
                  fill="#ef4444"
                  stroke="#ffffff"
                  strokeWidth="0.7"
                />
                <text
                  x="0"
                  y="-12"
                  textAnchor="middle"
                  fontSize="4.5"
                  fontWeight="800"
                  fill="#ffffff"
                  fontFamily="monospace"
                >
                  {trackBus.busNumber} • {liveSpeed} km/h
                </text>
              </g>
            </>
          )}
        </svg>

        {/* Delhi Metro Style Legend Overlay */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-[11px] backdrop-blur">
          {METRO_LINES.slice(0, 5).map((line) => (
            <span key={line.name} className="inline-flex items-center gap-1.5 text-slate-200 font-semibold">
              <span className="h-2 w-4 rounded-full" style={{ backgroundColor: line.color }} />
              {line.name.replace(' Line', '')}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 text-slate-200 font-semibold">
            <span className="h-2.5 w-2.5 rounded-full bg-white border-2 border-blue-500" />
            City / Station
          </span>
          <span className="inline-flex items-center gap-1.5 text-red-300 font-bold">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500 border border-white animate-pulse" />
            Live Bus
          </span>
        </div>

        {/* Selected Route Quick Card Overlay (Network Mode) */}
        {mode === 'network' && activeMappedRoute && (
          <div className="hidden sm:block absolute bottom-3 right-3 z-10 w-72 rounded-2xl border border-white/15 bg-slate-950/90 p-3.5 text-xs shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 font-bold text-white"
                style={{ backgroundColor: activeMappedRoute.color }}
              >
                {activeMappedRoute.lineName} • {activeMappedRoute.region}
              </span>
              <span className="font-mono text-slate-400">{activeMappedRoute.id}</span>
            </div>
            <h4 className="mt-1.5 text-sm font-extrabold text-white flex items-center gap-1.5">
              <FiMapPin className="shrink-0" style={{ color: activeMappedRoute.color }} />
              {activeMappedRoute.source} to {activeMappedRoute.destination}
            </h4>
            <p className="mt-1 text-[11px] text-slate-400 truncate">
              Stations: {activeRouteStops.map((s) => s.name).join(' • ')}
            </p>
            <p className="mt-1.5 flex items-center justify-between text-slate-300">
              <span className="inline-flex items-center gap-1">
                <FiClock className="h-3 w-3" /> {activeMappedRoute.duration} • {activeMappedRoute.distance}
              </span>
              <span className="font-bold text-emerald-400">
                From {formatCurrency(activeMappedRoute.startingFare)}
              </span>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => goSearchRoute(activeMappedRoute.source, activeMappedRoute.destination)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1.5 font-bold text-white hover:bg-rose-700"
              >
                Book <FiArrowRight />
              </button>
              <button
                type="button"
                onClick={() => {
                  const busOnRoute = buses.find(
                    (b) =>
                      (b.source === activeMappedRoute.source &&
                        b.destination === activeMappedRoute.destination) ||
                      (b.source === activeMappedRoute.destination &&
                        b.destination === activeMappedRoute.source)
                  );
                  navigate(
                    busOnRoute
                      ? `/track/${encodeURIComponent(busOnRoute.busNumber)}`
                      : '/track'
                  );
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 font-bold text-white hover:bg-white/20"
              >
                <FiNavigation className="h-3 w-3 text-red-400" /> Track Live
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
