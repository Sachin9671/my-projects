import React, { useCallback, useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiArrowLeft,
  FiBell,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiDelete,
  FiLock,
  FiRefreshCw,
  FiShield,
  FiSmartphone,
  FiX,
} from 'react-icons/fi';
import { formatCurrency, generateTxnRef, verifyUpiVpa } from '../../utils';

const UPI_APPS = [
  {
    id: 'PhonePe',
    name: 'PhonePe',
    suffix: '@ybl',
    badge: 'Pe',
    accent: 'from-purple-600 to-indigo-700',
    bannerAccent: 'bg-purple-600',
    ring: 'border-purple-500 bg-purple-50 text-purple-800 dark:bg-purple-950/40 dark:text-purple-200',
  },
  {
    id: 'GPay',
    name: 'GPay',
    suffix: '@okaxis',
    badge: 'GPay',
    accent: 'from-blue-600 to-emerald-600',
    bannerAccent: 'bg-blue-600',
    ring: 'border-blue-500 bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200',
  },
  {
    id: 'Paytm',
    name: 'Paytm',
    suffix: '@paytm',
    badge: 'Paytm',
    accent: 'from-sky-500 to-cyan-600',
    bannerAccent: 'bg-sky-500',
    ring: 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-200',
  },
];

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'backspace'];

export default function UpiPaymentModal({
  isOpen,
  onClose,
  amount,
  initialUpiId = 'traveler@okaxis',
  initialVerification = null,
  fallbackHolder = 'Verified Traveler',
  onPaymentSuccess,
  toast,
}) {
  // 'input' | 'awaiting' | 'declined' | 'pin' | 'success'
  const [stage, setStage] = useState('input');
  const [upiId, setUpiId] = useState(initialUpiId);
  const [selectedApp, setSelectedApp] = useState('PhonePe');
  const [verifying, setVerifying] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [verification, setVerification] = useState(initialVerification);
  const [showTopNotification, setShowTopNotification] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [txnId, setTxnId] = useState('');
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported'
  );

  // Reset modal state whenever opened or closed
  useEffect(() => {
    if (!isOpen) {
      setShowTopNotification(false);
      return;
    }
    setStage('input');
    setUpiId(initialUpiId || 'traveler@ybl');
    setVerification(initialVerification);
    setShowTopNotification(false);
    setCheckingStatus(false);
    setPin('');
    setPinError('');
    setTxnId('');

    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(window.Notification.permission);
    }

    const lower = (initialUpiId || '').toLowerCase();
    if (lower.includes('@ok')) {
      setSelectedApp('GPay');
    } else if (lower.includes('@paytm')) {
      setSelectedApp('Paytm');
    } else {
      setSelectedApp('PhonePe');
    }
  }, [isOpen, initialUpiId, initialVerification]);

  const roundedAmount = Math.round(Number(amount) || 0);

  const sendBrowserNotification = useCallback(
    (appName) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;

      const fire = () => {
        try {
          const notif = new window.Notification(`${appName} • UPI Payment Request`, {
            body: `BUSGO Travels is requesting Rs. ${roundedAmount} (${formatCurrency(amount)}). Return to approve or decline.`,
            tag: 'busgo-upi-collect',
            requireInteraction: true,
          });
          notif.onclick = () => {
            window.focus();
            notif.close();
          };
        } catch {
          // Ignore browsers (e.g. mobile webviews) where direct Notification constructor is restricted
        }
      };

      if (window.Notification.permission === 'granted') {
        setNotifPermission('granted');
        fire();
      } else if (window.Notification.permission === 'default') {
        window.Notification.requestPermission()
          .then((permission) => {
            setNotifPermission(permission);
            if (permission === 'granted') {
              fire();
            }
          })
          .catch(() => {});
      } else {
        setNotifPermission(window.Notification.permission);
      }
    },
    [amount, roundedAmount]
  );

  const handleSubmitPin = useCallback(() => {
    if (pin.length !== 4) {
      setPinError('Please enter your 4-digit UPI PIN.');
      return;
    }
    const generatedTxn = generateTxnRef('UPI');
    setTxnId(generatedTxn);
    setPinError('');
    setShowTopNotification(false);
    setStage('success');
    toast?.success(`UPI Payment Successful! Transaction ID: ${generatedTxn}`);
  }, [pin, toast]);

  // Support physical keyboard input on the 4-digit UPI PIN screen
  useEffect(() => {
    if (!isOpen || stage !== 'pin') return undefined;

    const handleKeyDown = (e) => {
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        setPinError('');
        setPin((prev) => (prev.length < 4 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPinError('');
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && pin.length === 4) {
        e.preventDefault();
        handleSubmitPin();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, stage, pin.length, handleSubmitPin]);

  if (!isOpen) return null;

  const activeAppMeta = UPI_APPS.find((a) => a.id === selectedApp) || UPI_APPS[0];

  const handleChooseApp = (app) => {
    setSelectedApp(app.id);
    const prefix = (upiId.split('@')[0] || 'traveler').replace(/[^a-zA-Z0-9._-]/g, '');
    setUpiId(`${prefix}${app.suffix}`);
    setVerification(null);
  };

  const handleVerifyOnly = () => {
    setVerifying(true);
    setTimeout(() => {
      const res = verifyUpiVpa(upiId, fallbackHolder);
      setVerification(res);
      setVerifying(false);
      if (res.valid) {
        toast?.success(res.message);
      } else {
        toast?.error(res.message);
      }
    }, 250);
  };

  // Step 1 -> Step 2 & Step 3: Send manual UPI collect request + in-page & browser notifications
  const handlePayClick = () => {
    const res = verifyUpiVpa(upiId, fallbackHolder);
    setVerification(res);
    if (!res.valid) {
      toast?.error(res.message);
      return;
    }

    sendBrowserNotification(selectedApp);
    setShowTopNotification(true);
    setStage('awaiting');
    toast?.info(`Payment request sent to ${selectedApp}. Approve it in the notification.`);
  };

  // Step 3 / Step 4 -> Step 5: User clicks Approve on top notification
  const handleApproveRequest = () => {
    setShowTopNotification(false);
    setPin('');
    setPinError('');
    setStage('pin');
  };

  // Step 3 Decline: User declines the request
  const handleDeclineRequest = () => {
    setShowTopNotification(false);
    setStage('declined');
    toast?.error(`Payment request declined in ${selectedApp}.`);
  };

  // Step 4 -> Step 5: User clicks "I Have Paid in UPI App - Check Status"
  const handleCheckStatus = () => {
    setCheckingStatus(true);
    setTimeout(() => {
      setCheckingStatus(false);
      setShowTopNotification(false);
      setPin('');
      setPinError('');
      setStage('pin');
    }, 350);
  };

  const handleKeypadPress = (key) => {
    setPinError('');
    if (key === 'clear') {
      setPin('');
    } else if (key === 'backspace') {
      setPin((prev) => prev.slice(0, -1));
    } else {
      setPin((prev) => (prev.length < 4 ? prev + key : prev));
    }
  };

  return (
    <>
      {/* Step 3: Fake Top Mobile UPI App Notification ("BUSGO Travels is requesting Rs. 500 - Approve / Decline") */}
      {showTopNotification && stage === 'awaiting' && (
        <div
          role="alert"
          className="fixed left-1/2 top-3 z-[120] w-[94%] max-w-md -translate-x-1/2 rounded-2xl border border-slate-700 bg-slate-900/95 p-3.5 text-white shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-start gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${activeAppMeta.accent} text-xs font-black text-white shadow-md`}
            >
              {activeAppMeta.badge}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-purple-300">
                  <FiBell className="h-3.5 w-3.5 animate-bounce" />
                  {selectedApp} • Payment Request
                </p>
                <span className="text-[10px] font-semibold text-slate-400">now</span>
              </div>
              <p className="text-sm font-bold leading-snug text-white">
                BUSGO Travels is requesting Rs. {roundedAmount}
              </p>
              <p className="text-[11px] text-slate-300">
                From <span className="font-mono">{verification?.vpa || upiId}</span> • {formatCurrency(amount)}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleApproveRequest}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-500 active:scale-[0.98] transition-all"
                >
                  <FiCheck className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={handleDeclineRequest}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600/90 px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-rose-500 active:scale-[0.98] transition-all"
                >
                  <FiX className="h-3.5 w-3.5" /> Decline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPI Payment Flow Modal */}
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-rose-900 px-5 py-4 text-white flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                BUSGO Travels • Instant UPI Checkout
              </p>
              <h2 className="text-lg font-extrabold">
                Pay {formatCurrency(amount)} via UPI
              </h2>
            </div>
            {stage !== 'success' && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close UPI payment"
                className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <FiX className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="p-5 space-y-4">
            {/* Step 1: Select PhonePe / GPay / Paytm and Click Pay */}
            {stage === 'input' && (
              <>
                {/* Verify UPI Status Bar */}
                <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 text-xs">
                  <span className="font-bold text-slate-600 dark:text-slate-300">
                    UPI App Selected:
                  </span>
                  {verification?.valid ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 font-extrabold text-white">
                      <FiCheckCircle className="h-3.5 w-3.5" /> Verified ({verification.holderName})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 dark:bg-slate-800 px-2.5 py-0.5 font-bold text-slate-700 dark:text-slate-200">
                      {selectedApp}
                    </span>
                  )}
                </div>

                {/* UPI App Chooser */}
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Select UPI App (PhonePe / GPay / Paytm)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {UPI_APPS.map((app) => {
                      const active = selectedApp === app.id;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => handleChooseApp(app)}
                          className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-xs font-extrabold transition-all ${
                            active
                              ? app.ring
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${app.accent} text-[11px] font-black text-white shadow-sm`}
                          >
                            {app.badge}
                          </span>
                          <span>{app.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* UPI ID Input + Optional Verify */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Enter UPI ID
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => {
                        setUpiId(e.target.value);
                        setVerification(null);
                      }}
                      placeholder="yourname@ybl / @okaxis / @paytm"
                      className="input-field font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOnly}
                      disabled={verifying}
                      className="btn-secondary whitespace-nowrap px-3.5 text-xs"
                    >
                      {verifying ? 'Checking...' : 'Verify'}
                    </button>
                  </div>
                </div>

                {verification && !verification.valid && (
                  <p className="rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-600">
                    {verification.message}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handlePayClick}
                  className="btn-primary w-full py-3 text-sm font-extrabold"
                >
                  Pay {formatCurrency(amount)} via {selectedApp}
                </button>

                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <FiShield className="h-4 w-4 shrink-0" />
                  100% Secured NPCI UPI Handshake • Manual App Approval
                </div>
              </>
            )}

            {/* Step 2 & Step 4: Payment Request Sent (Manual approval — NO auto-approve) */}
            {stage === 'awaiting' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-center space-y-1.5">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm">
                    <FiClock className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Payment Request Sent. Open your UPI App and Approve.
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Waiting for your approval in <strong>{selectedApp}</strong>. Click{' '}
                    <strong>Approve</strong> in the top notification or check status after paying.
                  </p>
                </div>

                {/* Selected UPI App Request Summary */}
                <div
                  className={`rounded-2xl bg-gradient-to-br ${activeAppMeta.accent} p-4 text-white shadow-lg space-y-3`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-xs font-black">
                        {activeAppMeta.badge}
                      </span>
                      <div>
                        <p className="text-xs font-extrabold">{selectedApp} Collect Request</p>
                        <p className="text-[11px] text-white/80 flex items-center gap-1">
                          <FiSmartphone className="h-3 w-3" /> Awaiting manual approval
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                      Pending
                    </span>
                  </div>

                  <div className="rounded-xl bg-black/20 p-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-white/75">Merchant</span>
                      <span className="font-bold">BUSGO Travels (busgo@icici)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/75">Your UPI ID</span>
                      <span className="font-mono font-bold">{verification?.vpa || upiId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/75">Amount Requested</span>
                      <span className="text-sm font-extrabold text-amber-300">
                        {formatCurrency(amount)}
                      </span>
                    </div>
                  </div>
                </div>

                {notifPermission === 'denied' && (
                  <p className="text-[11px] text-center text-slate-500">
                    Browser notifications are blocked — use the notification banner at the top of the page to Approve or Decline.
                  </p>
                )}

                {/* Step 4: Manual Check Status Button */}
                <button
                  type="button"
                  onClick={handleCheckStatus}
                  disabled={checkingStatus}
                  className="btn-primary w-full py-3 text-xs sm:text-sm font-extrabold"
                >
                  {checkingStatus ? (
                    <>
                      <FiRefreshCw className="h-4 w-4 animate-spin" /> Checking UPI Payment Status...
                    </>
                  ) : (
                    'I Have Paid in UPI App - Check Status'
                  )}
                </button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTopNotification(false);
                      setStage('input');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    <FiArrowLeft className="h-3.5 w-3.5" /> Change UPI App
                  </button>
                  {!showTopNotification && (
                    <button
                      type="button"
                      onClick={() => setShowTopNotification(true)}
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Show Notification Again
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Declined State */}
            {stage === 'declined' && (
              <div className="py-2 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                  <FiAlertCircle className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Payment Request Declined
                  </h3>
                  <p className="text-xs text-slate-500">
                    You declined the {formatCurrency(amount)} request from BUSGO Travels in {selectedApp}.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage('input')}
                    className="btn-primary flex-1"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            )}

            {/* Step 5A: UPI PIN Screen with 4 Dots */}
            {stage === 'pin' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-white">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {selectedApp} • NPCI Secure PIN
                    </p>
                    <p className="text-sm font-extrabold">BUSGO Travels</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-400">Paying</p>
                    <p className="text-base font-extrabold text-emerald-400">
                      {formatCurrency(amount)}
                    </p>
                  </div>
                </div>

                <div className="text-center space-y-3 py-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <FiLock className="h-3.5 w-3.5 text-emerald-600" />
                    Enter 4-Digit UPI PIN
                  </div>

                  {/* 4 UPI PIN Dots */}
                  <div className="flex items-center justify-center gap-4 py-2" aria-label="UPI PIN dots">
                    {[0, 1, 2, 3].map((idx) => {
                      const filled = idx < pin.length;
                      return (
                        <span
                          key={idx}
                          className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all ${
                            filled
                              ? 'border-emerald-600 bg-emerald-600 scale-110 shadow-sm shadow-emerald-600/30'
                              : 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800'
                          }`}
                        >
                          {filled && <span className="h-2 w-2 rounded-full bg-white" />}
                        </span>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Enter any 4-digit PIN using the keypad or your keyboard
                  </p>

                  {pinError && (
                    <p className="text-xs font-bold text-rose-600">{pinError}</p>
                  )}
                </div>

                {/* Numeric Keypad */}
                <div className="grid grid-cols-3 gap-2">
                  {KEYPAD_KEYS.map((key) => {
                    const isClear = key === 'clear';
                    const isBackspace = key === 'backspace';
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleKeypadPress(key)}
                        aria-label={isClear ? 'Clear PIN' : isBackspace ? 'Backspace' : `Digit ${key}`}
                        className="flex h-12 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-extrabold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all"
                      >
                        {isClear ? (
                          <span className="text-xs uppercase tracking-wider text-slate-500">Clear</span>
                        ) : isBackspace ? (
                          <FiDelete className="h-5 w-5 text-slate-600 dark:text-slate-300" />
                        ) : (
                          key
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPin('');
                      setPinError('');
                      setShowTopNotification(true);
                      setStage('awaiting');
                    }}
                    className="btn-secondary px-4 text-xs"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitPin}
                    disabled={pin.length !== 4}
                    className="btn-primary flex-1 py-3 text-sm font-extrabold"
                  >
                    <FiCheck className="h-4 w-4" /> Confirm &amp; Pay {formatCurrency(amount)}
                  </button>
                </div>
              </div>
            )}

            {/* Step 5B: Success with Transaction ID */}
            {stage === 'success' && (
              <div className="py-3 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
                  <FiCheckCircle className="h-9 w-9" />
                </div>

                <div>
                  <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    SUCCESS • PAID VIA {selectedApp.toUpperCase()}
                  </span>
                  <h3 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
                    Payment Successful!
                  </h3>
                  <p className="text-xs text-slate-500">
                    {formatCurrency(amount)} received by BUSGO Travels
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-left text-xs space-y-2">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Transaction ID</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                      {txnId}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">UPI ID</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {verification?.vpa || upiId}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">UPI App</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {selectedApp}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Payment Status</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      Verified ✓
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onPaymentSuccess?.({
                      upiId: verification?.vpa || upiId,
                      appName: selectedApp,
                      txnId,
                      verification,
                    })
                  }
                  className="btn-primary w-full py-3"
                >
                  View Boarding Pass &amp; E-Ticket
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
