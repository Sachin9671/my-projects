import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiUser,
  FiFileText,
  FiCreditCard,
  FiCheckCircle,
  FiTag,
  FiArrowLeft,
  FiArrowRight,
  FiLock,
  FiNavigation,
  FiShield,
  FiBriefcase,
  FiDownload,
  FiExternalLink,
  FiShare2,
} from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import ETicket from '../components/ticket/ETicket';
import DeliveryModal from '../components/ticket/DeliveryModal';
import UpiPaymentModal from '../components/booking/UpiPaymentModal';
import MealSelector from '../components/booking/MealSelector';
import CrewAndVehicleCard from '../components/bus/CrewAndVehicleCard';
import { BusGoBrandBadge } from '../components/bus/FacilityIcons';
import { BRAND_NAME, LUGGAGE_RULES, MEAL_ITEMS } from '../data';
import { useApp } from '../context/AppContext';
import {
  applyPromo,
  buildBoardingPassMessage,
  calcConvenienceFee,
  calcMealPrice,
  calcSeatsTotal,
  calcTax,
  detectCardNetwork,
  formatCurrency,
  formatDate,
  getBoardingTime,
  getDistanceMealTier,
  getSeatPrice,
  getWhatsAppUrl,
  generateTxnRef,
  normalizePhone10,
  parseDistanceKm,
  validateEmail,
  validatePhone,
  verifyUpiVpa,
} from '../utils';
import { issueShareLink, SHARE_LIMIT_MESSAGE } from '../utils/liveShareSecurity';

const STEPS = [
  { num: 1, label: 'Passengers', icon: <FiUser /> },
  { num: 2, label: 'Summary', icon: <FiFileText /> },
  { num: 3, label: 'Payment', icon: <FiCreditCard /> },
  { num: 4, label: 'Confirmation', icon: <FiCheckCircle /> },
];

export default function Booking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    buses,
    offers,
    currentUser,
    bookingDraft,
    setBookingDraft,
    createBooking,
    toast,
  } = useApp();

  const bus = useMemo(
    () => buses.find((b) => b.id === (id || bookingDraft?.busId)),
    [buses, id, bookingDraft]
  );

  const [step, setStep] = useState(1);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const selectedSeats = useMemo(
    () => (bookingDraft?.busId === bus?.id ? bookingDraft?.selectedSeats || [] : []),
    [bookingDraft, bus]
  );

  const [passengers, setPassengers] = useState(() =>
    selectedSeats.map((seat, idx) => ({
      seat,
      name: idx === 0 && currentUser?.name ? currentUser.name : '',
      age: '',
      gender: 'Male',
    }))
  );

  const [extraLuggageKg, setExtraLuggageKg] = useState(0);
  const [selectedMealId, setSelectedMealId] = useState(null);
  const [mealQuantity, setMealQuantity] = useState(1);
  const [contactEmail, setContactEmail] = useState(currentUser?.email || '');
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || '');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [passengerErrors, setPassengerErrors] = useState({});
  const [deliveryModalOpen, setDeliveryModalOpen] = useState(false);

  const [promoInput, setPromoInput] = useState(bookingDraft?.promoCode || '');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoFeedback, setPromoFeedback] = useState(null);

  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('traveler@okaxis');
  const [upiMode, setUpiMode] = useState('vpa'); // 'vpa' | 'qr'
  const [upiVerifying, setUpiVerifying] = useState(false);
  const [upiVerification, setUpiVerification] = useState(null);
  const [upiFlowOpen, setUpiFlowOpen] = useState(false);

  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8841');
  const [cardHolder, setCardHolder] = useState(currentUser?.name || 'Sachin Yadav');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvv, setCardCvv] = useState('428');
  const [cardVerified, setCardVerified] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    if (selectedSeats.length > 0 && passengers.length !== selectedSeats.length) {
      setPassengers(
        selectedSeats.map((seat, idx) => ({
          seat,
          name: idx === 0 && currentUser?.name ? currentUser.name : '',
          age: '',
          gender: 'Male',
        }))
      );
    }
  }, [selectedSeats, passengers.length, currentUser]);

  const baseFare = useMemo(() => calcSeatsTotal(bus, selectedSeats), [bus, selectedSeats]);
  const luggageCharge = extraLuggageKg * LUGGAGE_RULES.extraRatePerKg;
  const distanceKm = useMemo(() => parseDistanceKm(bus?.distance, 240), [bus?.distance]);
  const mealTier = useMemo(() => getDistanceMealTier(distanceKm), [distanceKm]);
  const selectedMealObj = useMemo(
    () => MEAL_ITEMS.find((m) => m.id === selectedMealId) || null,
    [selectedMealId]
  );
  const mealUnitPrice = useMemo(
    () => (selectedMealObj ? calcMealPrice(selectedMealObj, distanceKm) : 0),
    [selectedMealObj, distanceKm]
  );
  const safeMealQty = selectedMealObj
    ? Math.min(Math.max(1, mealQuantity), Math.max(1, passengers.length))
    : 0;
  const mealCharge = selectedMealObj ? mealUnitPrice * safeMealQty : 0;

  const promoResult = useMemo(() => {
    if (!appliedPromo) return { valid: false, discount: 0 };
    return applyPromo(appliedPromo, baseFare, offers);
  }, [appliedPromo, baseFare, offers]);

  const discount = promoResult.valid ? promoResult.discount : 0;
  const discountedFare = Math.max(0, baseFare - discount);
  const tax = calcTax(discountedFare);
  const convenienceFee = calcConvenienceFee(selectedSeats.length);
  const totalAmount = discountedFare + luggageCharge + mealCharge + tax + convenienceFee;

  const finalizeBooking = useCallback(
    (paymentSummary, paymentRef) => {
      if (!bus) return;
      const mealPayload = selectedMealObj
        ? {
            id: selectedMealObj.id,
            name: selectedMealObj.name,
            category: selectedMealObj.category,
            categoryLabel: selectedMealObj.categoryLabel,
            photo: selectedMealObj.photo,
            quantity: safeMealQty,
            unitPrice: mealUnitPrice,
            totalPrice: mealCharge,
            distanceKm,
            kmSurcharge: mealTier.kmSurcharge,
          }
        : null;

      const booking = createBooking({
        busId: bus.id,
        busNumber: bus.busNumber,
        numberPlate: bus.numberPlate,
        gateNumber: bus.gateNumber || 'Platform 4 • Gate A',
        boardingTime: getBoardingTime(bus.departureTime),
        operator: BRAND_NAME,
        busName: bus.busName,
        busType: bus.type,
        source: bus.source,
        destination: bus.destination,
        travelDate: bookingDraft?.travelDate || bus.date,
        departureTime: bus.departureTime,
        arrivalTime: bus.arrivalTime,
        duration: bus.duration,
        distance: bus.distance,
        boardingPoint: bookingDraft?.boardingPoint || bus.boardingPoints?.[0]?.location,
        droppingPoint: bookingDraft?.droppingPoint || bus.droppingPoints?.[0]?.location,
        seats: selectedSeats,
        passengers,
        extraLuggageKg,
        luggageCharge,
        selectedMeal: mealPayload,
        mealCharge,
        contactEmail,
        contactPhone: normalizePhone10(contactPhone),
        whatsappNumber: normalizePhone10(contactPhone),
        whatsappOptIn,
        baseFare,
        discount,
        promoCode: appliedPromo || '',
        tax,
        convenienceFee,
        totalAmount,
        paymentMethod: paymentSummary,
        paymentRef,
        paymentVerified: true,
      });

      setConfirmedBooking(booking);
      setStep(4);
      toast.success(`Booking ${booking.id} confirmed! Digital Boarding Pass ready.`);
    },
    [
      bus,
      createBooking,
      bookingDraft,
      selectedSeats,
      passengers,
      extraLuggageKg,
      luggageCharge,
      selectedMealObj,
      safeMealQty,
      mealUnitPrice,
      mealCharge,
      distanceKm,
      mealTier.kmSurcharge,
      contactEmail,
      contactPhone,
      whatsappOptIn,
      baseFare,
      discount,
      appliedPromo,
      tax,
      convenienceFee,
      totalAmount,
      toast,
    ]
  );

  const handleUpiModalSuccess = useCallback(
    ({ upiId: verifiedVpa, appName, txnId, verification }) => {
      setUpiId(verifiedVpa);
      if (verification) setUpiVerification(verification);
      setUpiFlowOpen(false);
      finalizeBooking(`UPI Verified (${appName} • ${verifiedVpa})`, txnId);
    },
    [finalizeBooking]
  );

  const cardInfo = useMemo(() => detectCardNetwork(cardNumber), [cardNumber]);

  if (!bus || (selectedSeats.length === 0 && step < 4)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">No Seats Selected</h1>
        <p className="text-sm text-slate-500">
          Please choose a BUSGO Travels bus and select at least one seat or berth before entering the booking flow.
        </p>
        <Link to={bus ? `/bus/${bus.id}` : '/search'} className="btn-primary">
          {bus ? 'Select Seats on This Bus' : 'Search Buses'}
        </Link>
      </div>
    );
  }

  const isSleeper = /sleeper/i.test(bus.type);

  const handlePassengerChange = (idx, field, val) => {
    setPassengers((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: val } : p)));
    setPassengerErrors((prev) => {
      const next = { ...prev };
      delete next[`${idx}-${field}`];
      return next;
    });
  };

  const validateStep1 = () => {
    const errs = {};
    passengers.forEach((p, idx) => {
      if (!p.name.trim() || p.name.trim().length < 2) {
        errs[`${idx}-name`] = 'Enter full passenger name';
      }
      const ageNum = Number(p.age);
      if (!p.age || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 110) {
        errs[`${idx}-age`] = 'Valid age (1–110) required';
      }
    });
    if (!validateEmail(contactEmail)) {
      errs.contactEmail = 'Enter a valid email address';
    }
    if (!validatePhone(contactPhone)) {
      errs.contactPhone = 'Enter a valid 10-digit WhatsApp mobile number';
    }

    setPassengerErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error('Please fix the highlighted passenger details.');
      return false;
    }
    return true;
  };

  const handleApplyPromo = (codeOverride) => {
    const codeToTest = typeof codeOverride === 'string' ? codeOverride : promoInput;
    const res = applyPromo(codeToTest, baseFare, offers);
    setPromoFeedback(res);
    if (res.valid) {
      setAppliedPromo(res.offer.code);
      setPromoInput(res.offer.code);
      setBookingDraft((prev) => (prev ? { ...prev, promoCode: res.offer.code } : prev));
      toast.success(res.message);
    } else {
      setAppliedPromo(null);
      toast.error(res.message);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoFeedback(null);
    toast.info('Promo code removed.');
  };

  const handleVerifyUpi = () => {
    setUpiVerifying(true);
    setTimeout(() => {
      const res = verifyUpiVpa(upiId, currentUser?.name || passengers[0]?.name || 'Verified Traveler');
      setUpiVerification(res);
      setUpiVerifying(false);
      if (res.valid) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    }, 350);
  };

  const handleVerifyCard = () => {
    if (!cardInfo.valid) {
      toast.error('Please enter a valid 16-digit card number.');
      setCardVerified(false);
      return;
    }
    if (!cardHolder.trim() || cardHolder.trim().length < 2) {
      toast.error('Enter the cardholder name.');
      setCardVerified(false);
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
      toast.error('Enter valid expiry in MM/YY format.');
      setCardVerified(false);
      return;
    }
    if (cardCvv.trim().length < 3) {
      toast.error('Enter a valid 3 or 4 digit CVV.');
      setCardVerified(false);
      return;
    }
    setCardVerified(true);
    toast.success(`${cardInfo.network} •••• ${cardInfo.last4} verified for checkout!`);
  };

  const handleCompletePayment = () => {
    if (paymentMethod === 'UPI' && upiMode === 'vpa') {
      // Open PhonePe / Google Pay / Paytm UPI Payment Flow Modal
      setUpiFlowOpen(true);
      return;
    }

    if (paymentMethod === 'Credit / Debit Card') {
      if (!cardInfo.valid || cardCvv.trim().length < 3 || !/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        toast.error('Please verify your card details before completing payment.');
        return;
      }
    }

    setProcessingPayment(true);
    setTimeout(() => {
      const paymentRef =
        paymentMethod === 'UPI'
          ? generateTxnRef('UPI')
          : paymentMethod === 'Credit / Debit Card'
            ? generateTxnRef('CRD')
            : generateTxnRef('NBK');

      const paymentSummary =
        paymentMethod === 'UPI'
          ? 'UPI Verified (QR Scan)'
          : paymentMethod === 'Credit / Debit Card'
            ? `${cardInfo.network} •••• ${cardInfo.last4} Verified`
            : 'Net Banking Verified';

      setProcessingPayment(false);
      finalizeBooking(paymentSummary, paymentRef);
    }, 900);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Stepper */}
      <div className="no-print card p-4 sm:p-5">
        <div className="grid grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div key={s.num} className="flex flex-col sm:flex-row items-center justify-center gap-2 text-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-all ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : active
                        ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  {done ? <FiCheckCircle /> : s.icon}
                </div>
                <span
                  className={`text-xs sm:text-sm font-semibold ${
                    active || done
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-400'
                  }`}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 1: Passengers, Crew Details & Luggage Rules */}
      {step === 1 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <BusGoBrandBadge size="md" showTagline />
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white pt-1">
                Step 1: Passenger &amp; Luggage Details
              </h1>
              <p className="text-sm text-slate-500">
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{bus.busNumber || bus.id}</span> • {bus.source} to {bus.destination} ({formatDate(bookingDraft?.travelDate)})
              </p>
            </div>
            <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              {bus.type}
            </span>
          </div>

          {/* Driver + Conductor Full Profile & Bus Specs on Booking Page */}
          <CrewAndVehicleCard bus={bus} />

          {/* Passenger Manifest Inputs */}
          <div className="space-y-4">
            {passengers.map((p, idx) => (
              <div
                key={p.seat}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Passenger {idx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      {formatCurrency(getSeatPrice(bus, p.seat))}
                    </span>
                    <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                      {isSleeper ? `Berth ${p.seat}` : `Seat ${p.seat}`}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-500">Full Name</label>
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => handlePassengerChange(idx, 'name', e.target.value)}
                      placeholder="e.g. Sachin Yadav"
                      className="input-field"
                    />
                    {passengerErrors[`${idx}-name`] && (
                      <p className="mt-1 text-xs text-rose-600">{passengerErrors[`${idx}-name`]}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-500">Age</label>
                    <input
                      type="number"
                      min={1}
                      max={110}
                      value={p.age}
                      onChange={(e) => handlePassengerChange(idx, 'age', e.target.value)}
                      placeholder="24"
                      className="input-field"
                    />
                    {passengerErrors[`${idx}-age`] && (
                      <p className="mt-1 text-xs text-rose-600">{passengerErrors[`${idx}-age`]}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-500">Gender</label>
                    <select
                      value={p.gender}
                      onChange={(e) => handlePassengerChange(idx, 'gender', e.target.value)}
                      className="input-field"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Luggage Rules & Weight Selector */}
          <div className="rounded-2xl border-2 border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                  <FiBriefcase className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-amber-950 dark:text-amber-200">
                    Luggage Allowed: {LUGGAGE_RULES.freeKg} KG per passenger free (Total Free: {passengers.length * LUGGAGE_RULES.freeKg} KG)
                  </h3>
                  <p className="text-xs font-medium text-amber-900 dark:text-amber-300">
                    {LUGGAGE_RULES.summary}
                  </p>
                </div>
              </div>
              <span className="badge bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                Extra: {formatCurrency(luggageCharge)}
              </span>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                Extra Luggage Weight Selector (Above {LUGGAGE_RULES.freeKg} KG/passenger free limit)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { kg: 0, label: '0 KG Extra', sub: `Up to ${LUGGAGE_RULES.freeKg} KG Free` },
                  { kg: 1, label: '+1 KG Extra', sub: '+ Rs. 50 charge' },
                  { kg: 2, label: '+2 KG Extra', sub: '+ Rs. 100 charge' },
                  { kg: 3, label: '+3 KG Extra', sub: '+ Rs. 150 charge' },
                ].map((opt) => {
                  const active = extraLuggageKg === opt.kg;
                  return (
                    <button
                      key={opt.kg}
                      type="button"
                      onClick={() => setExtraLuggageKg(opt.kg)}
                      className={`rounded-xl border-2 px-3 py-2.5 text-left transition-all ${
                        active
                          ? 'border-rose-600 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 shadow-sm'
                          : 'border-amber-200 dark:border-amber-900/50 bg-white/70 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{opt.label}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{opt.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Food / Meal Selection (Healthy Food & Fast Food, Priced by Route KM) */}
          <MealSelector
            distanceKm={distanceKm}
            passengerCount={passengers.length}
            selectedMealId={selectedMealId}
            mealQuantity={safeMealQty || mealQuantity}
            onSelectMeal={(id) => {
              setSelectedMealId(id);
              if (id && mealQuantity < 1) setMealQuantity(1);
            }}
            onChangeQuantity={setMealQuantity}
          />

          {/* Contact Details & WhatsApp Ticket Delivery */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              WhatsApp Number &amp; Contact Details
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">Email Address</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="demo@busgo.com"
                  className="input-field"
                />
                {passengerErrors.contactEmail && (
                  <p className="mt-1 text-xs text-rose-600">{passengerErrors.contactEmail}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  WhatsApp Number (for Ticket &amp; Live Tracking)
                </label>
                <div className="flex items-center gap-2">
                  <span className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="input-field font-mono"
                  />
                </div>
                {passengerErrors.contactPhone && (
                  <p className="mt-1 text-xs text-rose-600">{passengerErrors.contactPhone}</p>
                )}
              </div>
            </div>

            <div className="pt-1">
              <label className="flex items-center gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whatsappOptIn}
                  onChange={(e) => setWhatsappOptIn(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600 rounded"
                />
                <FaWhatsapp className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Send Confirmed Ticket, QR Code &amp; Live Tracking Link on WhatsApp</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Link to={`/bus/${bus.id}`} className="btn-secondary">
              <FiArrowLeft /> Change {isSleeper ? 'Berths' : 'Seats'}
            </Link>
            <button
              type="button"
              onClick={() => validateStep1() && setStep(2)}
              className="btn-primary"
            >
              Continue to Summary <FiArrowRight />
            </button>
          </div>
        </motion.div>
      )}

      {/* Step 2: Summary & Promo Code */}
      {step === 2 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="card p-6 lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Step 2: Review Booking Summary
              </h1>
              <BusGoBrandBadge size="sm" showTagline />
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2 text-sm">
              <div className="flex justify-between font-bold text-base">
                <span>{bus.source} to {bus.destination}</span>
                <span>{formatDate(bookingDraft?.travelDate, true)}</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                {BRAND_NAME} ({bus.type}) • Bus No: <strong className="font-mono text-slate-700 dark:text-slate-200">{bus.busNumber || bus.id}</strong> • Plate: <strong className="font-mono text-slate-700 dark:text-slate-200">{bus.numberPlate}</strong>
              </p>
              <p className="text-xs text-slate-500">
                Departure {bus.departureTime} • Arrival {bus.arrivalTime} • Boarding: <strong className="text-slate-700 dark:text-slate-200">{bookingDraft?.boardingPoint}</strong> | Dropping: <strong className="text-slate-700 dark:text-slate-200">{bookingDraft?.droppingPoint}</strong>
              </p>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase text-slate-500">Passengers &amp; Berth Pricing</h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                {passengers.map((p) => (
                  <div key={p.seat} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.age} yrs • {p.gender}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {formatCurrency(getSeatPrice(bus, p.seat))}
                      </span>
                      <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        {isSleeper ? `Berth ${p.seat}` : `Seat ${p.seat}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Luggage Summary */}
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-amber-950 dark:text-amber-200">
                <FiBriefcase className="h-4 w-4 text-amber-600" />
                Luggage: {passengers.length * LUGGAGE_RULES.freeKg} KG Free + {extraLuggageKg} KG Extra
              </span>
              <span className="font-extrabold text-amber-900 dark:text-amber-300">
                {luggageCharge > 0 ? `+ ${formatCurrency(luggageCharge)}` : 'Free'}
              </span>
            </div>

            {/* Selected Meal Summary */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3 flex items-center justify-between gap-3 text-xs">
              {selectedMealObj ? (
                <>
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedMealObj.photo}
                      alt={selectedMealObj.name}
                      className="h-12 w-12 rounded-xl object-cover border border-emerald-200 shrink-0"
                    />
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-white">
                        Meal: {selectedMealObj.name} × {safeMealQty}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {selectedMealObj.categoryLabel} • {distanceKm} km route (+{formatCurrency(mealTier.kmSurcharge)} KM charge)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-emerald-700 dark:text-emerald-300">
                      + {formatCurrency(mealCharge)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-bold hover:border-rose-400"
                    >
                      Change
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    No Food / Meal added yet (Healthy &amp; Fast Food available)
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                  >
                    + Add Meal
                  </button>
                </>
              )}
            </div>

            {/* Promo Code Section */}
            <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
              <h3 className="flex items-center gap-1.5 text-sm font-bold">
                <FiTag className="text-rose-600" /> Apply Promo Code
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Enter promo code (e.g. FIRST50)"
                  className="input-field uppercase font-mono"
                />
                {appliedPromo ? (
                  <button type="button" onClick={handleRemovePromo} className="btn-secondary whitespace-nowrap">
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApplyPromo()}
                    className="btn-primary whitespace-nowrap"
                  >
                    Apply
                  </button>
                )}
              </div>

              {promoFeedback && (
                <p
                  className={`text-xs font-semibold ${
                    promoFeedback.valid ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {promoFeedback.message}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {offers.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => handleApplyPromo(o.code)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-mono font-bold transition-colors ${
                      appliedPromo === o.code
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-dashed border-slate-300 dark:border-slate-700 hover:border-rose-400 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {o.code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Fare Card */}
          <div className="card p-6 lg:col-span-5 space-y-5 h-fit">
            <h3 className="text-lg font-bold">Fare Breakdown</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">
                  Base Fare ({selectedSeats.length} {isSleeper ? 'berth' : 'seat'}{selectedSeats.length > 1 ? 's' : ''})
                </span>
                <span className="font-semibold">{formatCurrency(baseFare)}</span>
              </div>
              {extraLuggageKg > 0 && (
                <div className="flex justify-between text-amber-700 dark:text-amber-300 font-semibold">
                  <span>Extra Luggage ({extraLuggageKg} KG × Rs. 50)</span>
                  <span>+ {formatCurrency(luggageCharge)}</span>
                </div>
              )}
              {selectedMealObj && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-300 font-semibold">
                  <span>
                    Food Meal ({selectedMealObj.name} × {safeMealQty} • {distanceKm} km)
                  </span>
                  <span>+ {formatCurrency(mealCharge)}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Promo Discount ({appliedPromo})</span>
                  <span>- {formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">GST (5%)</span>
                <span className="font-semibold">{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Convenience Fee</span>
                <span className="font-semibold">{formatCurrency(convenienceFee)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-3 text-base">
                <span className="font-bold">Total Payable</span>
                <span className="text-2xl font-extrabold text-rose-600">{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1">
                <FiArrowLeft /> Back
              </button>
              <button type="button" onClick={() => setStep(3)} className="btn-primary flex-1">
                Pay Now <FiArrowRight />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Step 3: Payment */}
      {step === 3 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-xl card p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h1 className="text-xl font-extrabold">Step 3: Payment</h1>
              <p className="text-xs text-slate-500">{BRAND_NAME} • Simulated secure checkout</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Amount</p>
              <p className="text-xl font-extrabold text-rose-600">{formatCurrency(totalAmount)}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['UPI', 'Credit / Debit Card', 'Net Banking'].map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                  paymentMethod === method
                    ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {method}
              </button>
            ))}
          </div>

          {paymentMethod === 'UPI' && (
            <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  PhonePe / Google Pay / Paytm UPI
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setUpiMode('vpa')}
                    className={`rounded-md px-2.5 py-1 ${
                      upiMode === 'vpa' ? 'bg-rose-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    UPI ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpiMode('qr')}
                    className={`rounded-md px-2.5 py-1 ${
                      upiMode === 'qr' ? 'bg-rose-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    Scan UPI QR
                  </button>
                </div>
              </div>

              {upiMode === 'vpa' ? (
                <>
                  {/* Verify UPI Status Indicator */}
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs">
                    <span className="font-bold text-slate-500">Verify UPI Status:</span>
                    {upiVerification?.valid ? (
                      <span className="badge bg-emerald-600 text-white">Verified ✓ ({upiVerification.appName})</span>
                    ) : (
                      <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Not Verified Yet
                      </span>
                    )}
                  </div>

                  {/* Quick App Handle Pills */}
                  <div className="grid grid-cols-4 gap-2 text-[11px] font-bold">
                    {[
                      { label: 'PhonePe', suffix: '@ybl' },
                      { label: 'Google Pay', suffix: '@okaxis' },
                      { label: 'Paytm', suffix: '@paytm' },
                      { label: 'BHIM', suffix: '@upi' },
                    ].map((app) => {
                      const handlePrefix = (upiId.split('@')[0] || 'traveler').replace(/[^a-zA-Z0-9._-]/g, '');
                      const active = upiId.toLowerCase().endsWith(app.suffix);
                      return (
                        <button
                          key={app.label}
                          type="button"
                          onClick={() => {
                            setUpiId(`${handlePrefix}${app.suffix}`);
                            setUpiVerification(null);
                          }}
                          className={`rounded-xl border py-2 px-1.5 text-center transition-all ${
                            active
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-rose-400'
                          }`}
                        >
                          {app.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* VPA Input + Verify Button */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => {
                        setUpiId(e.target.value);
                        setUpiVerification(null);
                      }}
                      placeholder="yourname@okaxis"
                      className="input-field font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyUpi}
                      disabled={upiVerifying}
                      className="btn-secondary whitespace-nowrap px-4 text-xs font-bold"
                    >
                      {upiVerifying ? 'Checking...' : 'Verify UPI'}
                    </button>
                  </div>

                  {upiVerification && (
                    <div
                      className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-2 ${
                        upiVerification.valid
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                          : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <FiCheckCircle className="h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-bold">{upiVerification.message}</p>
                          {upiVerification.valid && (
                            <p className="text-[11px] opacity-80">
                              Click Pay below to open {upiVerification.appName} &amp; confirm payment
                            </p>
                          )}
                        </div>
                      </div>
                      {upiVerification.valid && (
                        <span className="badge bg-emerald-600 text-white">VERIFIED ✓</span>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-xl border-2 border-slate-900 bg-white p-2">
                    <svg viewBox="0 0 80 80" className="h-full w-full text-slate-900">
                      {Array.from({ length: 64 }, (_, idx) => {
                        const r = Math.floor(idx / 8);
                        const c = idx % 8;
                        const corner = (r < 3 && c < 3) || (r < 3 && c > 4) || (r > 4 && c < 3);
                        const fill = corner || (r * 7 + c * 11 + totalAmount) % 2 === 0;
                        return fill ? (
                          <rect key={idx} x={c * 9 + 4} y={r * 9 + 4} width="7" height="7" rx="1" fill="currentColor" />
                        ) : null;
                      })}
                    </svg>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <p className="font-extrabold text-sm text-slate-900 dark:text-white">
                      Scan &amp; Pay {formatCurrency(totalAmount)}
                    </p>
                    <p className="text-slate-500">
                      Open GPay, PhonePe, Paytm, or BHIM to scan this merchant UPI QR (`busgo@icici`).
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                      <FiShield className="h-3 w-3" /> NPCI Dynamic QR Verified
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {paymentMethod === 'Credit / Debit Card' && (
            <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4">
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-rose-950 p-4 text-white shadow-md space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                    {cardInfo.bank || 'BUSGO Secure Card'}
                  </span>
                  <div className="flex items-center gap-2">
                    {cardVerified && (
                      <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        VERIFIED ✓
                      </span>
                    )}
                    <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono text-xs font-extrabold">
                      {cardInfo.network}
                    </span>
                  </div>
                </div>
                <p className="font-mono text-base sm:text-lg font-bold tracking-widest">
                  {cardNumber || '•••• •••• •••• ••••'}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <div>
                    <p className="text-[10px] uppercase text-slate-400">Cardholder</p>
                    <p className="font-bold text-white uppercase">{cardHolder || 'TRAVELER'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase text-slate-400">Expires</p>
                    <p className="font-mono font-bold text-white">{cardExpiry || 'MM/YY'}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => {
                      setCardNumber(e.target.value);
                      setCardVerified(false);
                    }}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => {
                      setCardHolder(e.target.value);
                      setCardVerified(false);
                    }}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 items-end">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Expiry</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => {
                      setCardExpiry(e.target.value);
                      setCardVerified(false);
                    }}
                    placeholder="08/29"
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">CVV</label>
                  <input
                    type="password"
                    value={cardCvv}
                    onChange={(e) => {
                      setCardCvv(e.target.value);
                      setCardVerified(false);
                    }}
                    maxLength={4}
                    className="input-field font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleVerifyCard}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                    cardVerified
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'btn-secondary'
                  }`}
                >
                  {cardVerified ? 'Verified ✓' : 'Verify Card'}
                </button>
              </div>
            </div>
          )}

          {paymentMethod === 'Net Banking' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase text-slate-500">Select Bank</label>
              <select className="input-field">
                <option>State Bank of India (SBI)</option>
                <option>HDFC Bank</option>
                <option>ICICI Bank</option>
                <option>Axis Bank</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            <FiLock className="shrink-0" /> 256-bit simulated encrypted checkout
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={processingPayment}
              className="btn-secondary flex-1"
            >
              <FiArrowLeft /> Back
            </button>
            <button
              type="button"
              onClick={handleCompletePayment}
              disabled={processingPayment}
              className="btn-primary flex-1 py-3"
            >
              {processingPayment
                ? 'Processing Payment...'
                : paymentMethod === 'UPI' && upiMode === 'vpa'
                  ? `Pay ${formatCurrency(totalAmount)} via UPI`
                  : `Pay ${formatCurrency(totalAmount)}`}
            </button>
          </div>
        </motion.div>
      )}

      {/* Step 4: Confirmation & WhatsApp Ticket */}
      {step === 4 && confirmedBooking && (() => {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const trackUrl = origin
          ? `${origin}/track/${encodeURIComponent(confirmedBooking.id)}`
          : `https://busgo.app/track/${encodeURIComponent(confirmedBooking.id)}`;
        const whatsappMessage = buildBoardingPassMessage(confirmedBooking, trackUrl);
        const userWhatsapp = confirmedBooking.whatsappNumber || confirmedBooking.contactPhone;

        const handleDownloadPdf = () => {
          const prevTitle = document.title;
          document.title = `BUSGO-Ticket-${confirmedBooking.id}`;
          toast.info('Select "Save as PDF" in the print dialog to download your ticket.');
          window.print();
          setTimeout(() => {
            document.title = prevTitle;
          }, 500);
        };

        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="no-print rounded-2xl border-2 border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/25">
                    <FaWhatsapp className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950 dark:text-emerald-100">
                        Ticket Sent on WhatsApp
                      </h2>
                      <span className="badge bg-emerald-600 text-white">✓✓ Delivered</span>
                    </div>
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                      Sent to WhatsApp <strong>+91 {userWhatsapp}</strong> • PNR{' '}
                      <strong className="font-mono">{confirmedBooking.id}</strong> • Bus No.{' '}
                      <strong className="font-mono">{confirmedBooking.busNumber}</strong> • TXN{' '}
                      <strong className="font-mono">{confirmedBooking.paymentRef}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/track/${encodeURIComponent(confirmedBooking.id)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    <FiNavigation className="text-red-400" /> Track Live Bus
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      const res = issueShareLink({ booking: confirmedBooking, bus });
                      if (!res.allowed) {
                        toast.error(res.message || SHARE_LIMIT_MESSAGE);
                        return;
                      }
                      const msg = `Track my BUSGO bus (${confirmedBooking.busNumber}) live (${confirmedBooking.source} to ${confirmedBooking.destination}): ${res.url}\n(Link valid only for 2 family members until journey ends)`;
                      window.open(getWhatsAppUrl('', msg), '_blank', 'noopener,noreferrer');
                      toast.success(`Live location shared (${res.sharesUsed}/2). ${SHARE_LIMIT_MESSAGE}`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    <FiShare2 /> SHARE LIVE LOCATION (Max 2)
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={getWhatsAppUrl(userWhatsapp, whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
                >
                  <FaWhatsapp className="h-4 w-4" /> Open WhatsApp <FiExternalLink className="h-3.5 w-3.5" />
                </a>

                <a
                  href={getWhatsAppUrl('', whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 transition-colors"
                >
                  <FiShare2 className="h-4 w-4" /> Share on WhatsApp
                </a>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="btn-primary py-2.5 px-4 text-sm"
                >
                  <FiDownload className="h-4 w-4" /> Download Ticket as PDF
                </button>

                <Link to="/dashboard" className="btn-secondary">
                  Dashboard
                </Link>
              </div>
            </div>

            <ETicket booking={confirmedBooking} />

            <DeliveryModal
              isOpen={deliveryModalOpen}
              onClose={() => setDeliveryModalOpen(false)}
              booking={confirmedBooking}
            />
          </motion.div>
        );
      })()}

      {/* UPI Payment Flow Modal (PhonePe / Google Pay / Paytm) */}
      <UpiPaymentModal
        isOpen={upiFlowOpen}
        onClose={() => setUpiFlowOpen(false)}
        amount={totalAmount}
        initialUpiId={upiId}
        initialVerification={upiVerification}
        fallbackHolder={currentUser?.name || passengers[0]?.name || 'Verified Traveler'}
        onPaymentSuccess={handleUpiModalSuccess}
        toast={toast}
      />
    </div>
  );
}
