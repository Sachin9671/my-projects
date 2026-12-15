import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  DATA_VERSION,
  INITIAL_BUSES,
  INITIAL_BOOKINGS,
  INITIAL_DELIVERY_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ROUTES,
  INITIAL_USERS,
  OFFERS,
  OPERATORS,
} from '../data';
import { useLocalStorage } from '../hooks';
import {
  buildBoardingPassMessage,
  generateBoardingPin,
  generateBusNumber,
  generateBusSeats,
  generatePNR,
  generateTxnRef,
  getBoardingTime,
  getTodayISO,
  getWhatsAppUrl,
  makeCrewAvatar,
  normalizePhone10,
  validatePhone,
} from '../utils';
import {
  expireShareRecord,
  getBookingShareToken,
} from '../utils/liveShareSecurity';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('busgo_theme', 'light');
  const [users, setUsers] = useLocalStorage('busgo_users', INITIAL_USERS);
  const [currentUser, setCurrentUser] = useLocalStorage('busgo_current_user', null);
  const [buses, setBuses] = useLocalStorage('busgo_buses', INITIAL_BUSES);
  const [routes, setRoutes] = useLocalStorage('busgo_routes', INITIAL_ROUTES);
  const [bookings, setBookings] = useLocalStorage('busgo_bookings', INITIAL_BOOKINGS);
  const [deliveryLogs, setDeliveryLogs] = useLocalStorage(
    'busgo_delivery_logs',
    INITIAL_DELIVERY_LOGS
  );
  const [notifications, setNotifications] = useLocalStorage(
    'busgo_notifications',
    INITIAL_NOTIFICATIONS
  );
  const [bookingDraft, setBookingDraft] = useLocalStorage('busgo_booking_draft', null);
  const [toasts, setToasts] = useState([]);

  // Replace/refresh routes, buses & bookings when dataset version bumps (clears old metro cities & old operators)
  useEffect(() => {
    try {
      const savedVersion = window.localStorage.getItem('busgo_data_version');
      if (savedVersion !== DATA_VERSION) {
        setRoutes(INITIAL_ROUTES);
        setBuses(INITIAL_BUSES);
        setBookings((prev) => {
          const defaultMap = new Map(INITIAL_BOOKINGS.map((b) => [b.id, b]));
          const normalizedPrev = (prev || [])
            .filter((bk) => !defaultMap.has(bk.id))
            .map((bk) => ({
              ...bk,
              operator: BRAND_NAME,
              tagline: BRAND_TAGLINE,
            }));
          return [...INITIAL_BOOKINGS, ...normalizedPrev];
        });
        window.localStorage.setItem('busgo_data_version', DATA_VERSION);
      }
    } catch {
      // Ignore storage access issues
    }
  }, [setRoutes, setBuses, setBookings]);

  // Sync Tailwind dark class immediately when theme changes
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, [setTheme]);

  // Toast queue helpers
  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 3500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = useMemo(
    () => ({
      success: (msg) => addToast(msg, 'success'),
      error: (msg) => addToast(msg, 'error'),
      info: (msg) => addToast(msg, 'info'),
      warning: (msg) => addToast(msg, 'warning'),
    }),
    [addToast]
  );

  // Notification helpers
  const addNotification = useCallback(
    ({ userId, type = 'system', title, message }) => {
      const item = {
        id: `NOT${Date.now()}`,
        userId: userId || currentUser?.id || 'USR101',
        type,
        title,
        message,
        time: 'Just now',
        read: false,
      };
      setNotifications((prev) => [item, ...prev]);
    },
    [currentUser, setNotifications]
  );

  const markNotificationRead = useCallback(
    (id) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    },
    [setNotifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((n) =>
        !currentUser || n.userId === currentUser.id ? { ...n, read: true } : n
      )
    );
  }, [currentUser, setNotifications]);

  const deleteNotification = useCallback(
    (id) => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    },
    [setNotifications]
  );

  // Auth actions
  const login = useCallback(
    (email, password) => {
      const normalized = String(email || '').trim().toLowerCase();
      const found = users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      );
      if (!found) {
        return { success: false, message: 'Invalid email or password.' };
      }
      const { password: _pwd, ...safeUser } = found;
      setCurrentUser(safeUser);
      return { success: true, user: safeUser, message: `Welcome back, ${safeUser.name}!` };
    },
    [users, setCurrentUser]
  );

  const register = useCallback(
    ({ name, email, password, phone = '', city = 'Delhi' }) => {
      const normalized = String(email || '').trim().toLowerCase();
      const exists = users.some((u) => u.email.toLowerCase() === normalized);
      if (exists) {
        return { success: false, message: 'An account with this email already exists.' };
      }
      const newUser = {
        id: `USR${Date.now().toString().slice(-4)}`,
        name: name.trim(),
        email: normalized,
        password,
        role: 'user',
        phone: phone.trim() || '9800000000',
        city: city.trim() || 'Delhi',
        joinedAt: getTodayISO(),
      };
      setUsers((prev) => [...prev, newUser]);
      const { password: _pwd, ...safeUser } = newUser;
      setCurrentUser(safeUser);
      setNotifications((prev) => [
        {
          id: `NOT${Date.now()}`,
          userId: safeUser.id,
          type: 'offer',
          title: 'Welcome Gift: Use FIRST50!',
          message: 'Get 50% off (up to Rs. 300) on your first bus booking with BusGo.',
          time: 'Just now',
          read: false,
        },
        ...prev,
      ]);
      return { success: true, user: safeUser, message: 'Account created successfully!' };
    },
    [users, setUsers, setCurrentUser, setNotifications]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    setBookingDraft(null);
    toast.info('Logged out successfully.');
  }, [setCurrentUser, setBookingDraft, toast]);

  const updateProfile = useCallback(
    (updates) => {
      if (!currentUser) return;
      const updatedUser = { ...currentUser, ...updates };
      setCurrentUser(updatedUser);
      setUsers((prev) =>
        prev.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u))
      );
      toast.success('Profile updated successfully.');
    },
    [currentUser, setCurrentUser, setUsers, toast]
  );

  // WhatsApp & SMS delivery helper
  const deliverTicket = useCallback(
    ({ booking, channel = 'WhatsApp', phone, customMessage, openNative = false }) => {
      const targetPhone = normalizePhone10(phone || booking?.contactPhone || currentUser?.phone);
      if (!validatePhone(targetPhone)) {
        toast.error('Please enter a valid 10-digit mobile number for delivery.');
        return { success: false };
      }

      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const trackPath = booking?.id || booking?.busNumber || '';
      const trackUrl =
        origin && trackPath
          ? `${origin}/track/${encodeURIComponent(trackPath)}`
          : trackPath
            ? `https://busgo.app/track/${encodeURIComponent(trackPath)}`
            : '';
      const message = customMessage || buildBoardingPassMessage(booking, trackUrl);

      const createdReceipts = [
        {
          id: `DLV${Date.now().toString().slice(-4)}0`,
          bookingId: booking?.id || 'LIVE-TRACK',
          busNumber: booking?.busNumber || '',
          channel: 'WhatsApp',
          phone: targetPhone,
          status: 'Delivered',
          sentAt: new Date().toISOString(),
          summary: `${booking?.id ? `Ticket (${booking.id})` : 'Live bus alert'} sent on WhatsApp to +91 ${targetPhone}`,
        },
      ];

      setDeliveryLogs((prev) => [...createdReceipts, ...prev]);

      addNotification({
        userId: booking?.userId || currentUser?.id,
        type: 'booking',
        title: `WhatsApp Ticket Sent — ${booking?.id || booking?.busNumber || 'BusGo'}`,
        message: `Sent to +91 ${targetPhone} on WhatsApp.`,
      });

      toast.success(`Ticket sent on WhatsApp to +91 ${targetPhone}!`);

      if (openNative && typeof window !== 'undefined') {
        window.open(getWhatsAppUrl(targetPhone, message), '_blank', 'noopener,noreferrer');
      }

      return { success: true, receipts: createdReceipts, message };
    },
    [currentUser, setDeliveryLogs, addNotification, toast]
  );

  // Booking actions
  const createBooking = useCallback(
    (bookingPayload) => {
      const pnr = generatePNR();
      const matchedBus = buses.find((b) => b.id === bookingPayload.busId);
      const busNumber =
        bookingPayload.busNumber ||
        matchedBus?.busNumber ||
        generateBusNumber(bookingPayload.source, bookings.length + 31);
      const gateNumber = bookingPayload.gateNumber || matchedBus?.gateNumber || 'Platform 4 • Gate A';
      const boardingTime =
        bookingPayload.boardingTime || getBoardingTime(bookingPayload.departureTime);

      const primaryPassengerName = bookingPayload.passengers?.[0]?.name || 'Passenger';
      const whatsappNum = normalizePhone10(
        bookingPayload.whatsappNumber || bookingPayload.contactPhone || ''
      );

      const newBooking = {
        id: pnr,
        userId: currentUser?.id || 'GUEST',
        userEmail: currentUser?.email || bookingPayload.contactEmail || '',
        liveShareToken: getBookingShareToken(pnr),
        busNumber,
        gateNumber,
        boardingTime,
        boardingPin: bookingPayload.boardingPin || generateBoardingPin(`${pnr}${busNumber}`),
        paymentRef: bookingPayload.paymentRef || generateTxnRef('UTR'),
        paymentVerified: bookingPayload.paymentVerified ?? true,
        loungeAccess: bookingPayload.loungeAccess || 'BUSGO Smart Lounge',
        operator: BRAND_NAME,
        tagline: BRAND_TAGLINE,
        status: 'Confirmed',
        bookedAt: new Date().toISOString(),
        boarded: false,
        boardedAt: null,
        ...bookingPayload,
        whatsappNumber: whatsappNum,
        contactPhone: whatsappNum,
        passengerPhoto:
          bookingPayload.passengerPhoto || makeCrewAvatar(primaryPassengerName, '#e11d48'),
      };

      setBookings((prev) => [newBooking, ...prev]);

      // Mark booked seats on that bus
      setBuses((prev) =>
        prev.map((bus) => {
          if (bus.id !== bookingPayload.busId) return bus;
          return {
            ...bus,
            seats: bus.seats.map((seat) =>
              bookingPayload.seats.includes(seat.number)
                ? { ...seat, status: 'booked' }
                : seat
            ),
          };
        })
      );

      addNotification({
        userId: currentUser?.id,
        type: 'booking',
        title: `Ticket Confirmed — ${pnr} (${busNumber})`,
        message: `${bookingPayload.operator} (${bookingPayload.source} to ${bookingPayload.destination}) on ${bookingPayload.travelDate}. Seats: ${bookingPayload.seats.join(', ')}.`,
      });

      // Auto-deliver digital ticket on WhatsApp only (no SMS)
      if (whatsappNum && bookingPayload.whatsappOptIn !== false) {
        const autoReceipt = {
          id: `DLV${Date.now().toString().slice(-4)}0`,
          bookingId: pnr,
          busNumber,
          channel: 'WhatsApp',
          phone: whatsappNum,
          status: 'Delivered',
          sentAt: new Date().toISOString(),
          summary: `Ticket & QR (${pnr} • ${busNumber}) sent on WhatsApp to +91 ${whatsappNum}`,
        };
        setDeliveryLogs((prev) => [autoReceipt, ...prev]);
      }

      setBookingDraft(null);
      return newBooking;
    },
    [
      buses,
      bookings.length,
      currentUser,
      setBookings,
      setBuses,
      addNotification,
      setDeliveryLogs,
      setBookingDraft,
    ]
  );

  const cancelBooking = useCallback(
    (bookingId) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target || target.status === 'Cancelled') return null;

      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? { ...b, status: 'Cancelled', cancelledAt: new Date().toISOString() }
            : b
        )
      );
      expireShareRecord(target.liveShareToken, bookingId);

      // Release seats back to available
      setBuses((prev) =>
        prev.map((bus) => {
          if (bus.id !== target.busId) return bus;
          return {
            ...bus,
            seats: bus.seats.map((seat) =>
              target.seats.includes(seat.number) ? { ...seat, status: 'available' } : seat
            ),
          };
        })
      );

      addNotification({
        userId: target.userId,
        type: 'booking',
        title: `Booking Cancelled — ${bookingId}`,
        message: `Refund of Rs. ${target.totalAmount} for ${target.source} to ${target.destination} has been initiated (3–5 business days).`,
      });

      toast.info(`Booking ${bookingId} cancelled. Refund of Rs. ${target.totalAmount} initiated.`);
      return target;
    },
    [bookings, setBookings, setBuses, addNotification, toast]
  );

  const updateBookingStatus = useCallback(
    (bookingId, status) => {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
      if (status === 'Completed' || status === 'Cancelled') {
        expireShareRecord(null, bookingId);
      }
      toast.success(`Booking ${bookingId} status updated to ${status}.`);
    },
    [setBookings, toast]
  );

  const markPassengerBoarded = useCallback(
    (bookingId) => {
      const now = new Date().toISOString();
      setBookings((prev) =>
        prev.map((b) =>
          b.id.toUpperCase() === String(bookingId || '').toUpperCase()
            ? { ...b, boarded: true, boardedAt: now }
            : b
        )
      );
      toast.success(`Passenger PNR ${bookingId} marked as Boarded!`);
    },
    [setBookings, toast]
  );

  // Admin Bus CRUD
  const addBus = useCallback(
    (busInput) => {
      const id = `BUS${1001 + buses.length + Math.floor(Math.random() * 90)}`;
      const seats = generateBusSeats(busInput.type, buses.length + 5);
      const busNumber =
        busInput.busNumber?.trim().toUpperCase() ||
        generateBusNumber(busInput.source, buses.length + 17);
      const gateNumber = busInput.gateNumber?.trim() || 'Platform 1 • Gate A';
      const newBus = {
        id,
        busNumber,
        gateNumber,
        driverName: busInput.driverName?.trim() || 'Rajesh Kumar',
        driverPhone: busInput.driverPhone?.trim() || '9811223344',
        operator: BRAND_NAME,
        tagline: BRAND_TAGLINE,
        busName: busInput.busName || 'BUSGO Sleeper Coach (1+2)',
        busAge: busInput.busAge || '1.5 yrs',
        numberPlate: busInput.numberPlate || 'DL-01-BG-4821',
        lastServiceDate: busInput.lastServiceDate || '18 Nov 2026',
        totalKm: busInput.totalKm || '82,400 km',
        type: busInput.type,
        source: busInput.source,
        destination: busInput.destination,
        date: getTodayISO(),
        operatingDays: 'Daily',
        departureTime: busInput.departureTime,
        arrivalTime: busInput.arrivalTime,
        duration: busInput.duration || '6h 00m',
        price: Number(busInput.price) || 750,
        rating: Number(busInput.rating) || 4.5,
        reviewCount: 45,
        amenities: busInput.amenities?.length
          ? busInput.amenities
          : ['Charging Point', 'Water Bottle', 'Live GPS'],
        totalSeats: seats.length,
        seats,
        boardingPoints: [
          { time: busInput.departureTime, location: `${busInput.source} Main Bus Stand`, landmark: gateNumber },
        ],
        droppingPoints: [
          { time: busInput.arrivalTime, location: `${busInput.destination} Central Terminal`, landmark: 'Main Gate' },
        ],
      };
      setBuses((prev) => [newBus, ...prev]);
      toast.success(`Bus ${newBus.busNumber} (${newBus.operator}) added.`);
      return newBus;
    },
    [buses.length, setBuses, toast]
  );

  const updateBus = useCallback(
    (busId, updates) => {
      setBuses((prev) =>
        prev.map((b) =>
          b.id === busId
            ? {
                ...b,
                ...updates,
                operator: BRAND_NAME,
                tagline: BRAND_TAGLINE,
                price: Number(updates.price ?? b.price),
              }
            : b
        )
      );
      toast.success(`Bus ${busId} updated.`);
    },
    [setBuses, toast]
  );

  const deleteBus = useCallback(
    (busId) => {
      setBuses((prev) => prev.filter((b) => b.id !== busId));
      toast.info(`Bus ${busId} removed.`);
    },
    [setBuses, toast]
  );

  // Admin Route CRUD
  const addRoute = useCallback(
    (routeInput) => {
      const newRoute = {
        id: `RT${String(routes.length + 1).padStart(2, '0')}`,
        status: 'Active',
        busesCount: 2,
        ...routeInput,
        startingFare: Number(routeInput.startingFare) || 499,
      };
      setRoutes((prev) => [newRoute, ...prev]);
      toast.success(`Route ${newRoute.source} to ${newRoute.destination} added.`);
    },
    [routes.length, setRoutes, toast]
  );

  const updateRoute = useCallback(
    (routeId, updates) => {
      setRoutes((prev) => prev.map((r) => (r.id === routeId ? { ...r, ...updates } : r)));
      toast.success(`Route ${routeId} updated.`);
    },
    [setRoutes, toast]
  );

  const deleteRoute = useCallback(
    (routeId) => {
      setRoutes((prev) => prev.filter((r) => r.id !== routeId));
      toast.info(`Route ${routeId} deleted.`);
    },
    [setRoutes, toast]
  );

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter((n) => n.userId === currentUser.id);
  }, [notifications, currentUser]);

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications]
  );

  const value = {
    theme,
    toggleTheme,
    users,
    currentUser,
    login,
    register,
    logout,
    updateProfile,
    buses,
    addBus,
    updateBus,
    deleteBus,
    routes,
    addRoute,
    updateRoute,
    deleteRoute,
    bookings,
    createBooking,
    cancelBooking,
    updateBookingStatus,
    markPassengerBoarded,
    deliveryLogs,
    deliverTicket,
    offers: OFFERS,
    operators: OPERATORS,
    notifications: userNotifications,
    unreadCount,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    toasts,
    toast,
    removeToast,
    bookingDraft,
    setBookingDraft,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
