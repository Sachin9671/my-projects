import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiCheckCircle,
  FiAlertCircle,
  FiInfo,
  FiAlertTriangle,
  FiX,
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';

const STYLES = {
  success: {
    wrap: 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-100',
    icon: <FiCheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
  },
  error: {
    wrap: 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/90 dark:border-rose-800 dark:text-rose-100',
    icon: <FiAlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />,
  },
  warning: {
    wrap: 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/90 dark:border-amber-800 dark:text-amber-100',
    icon: <FiAlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />,
  },
  info: {
    wrap: 'bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/90 dark:border-sky-800 dark:text-sky-100',
    icon: <FiInfo className="h-5 w-5 text-sky-600 dark:text-sky-400 shrink-0" />,
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useApp();

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const style = STYLES[t.type] || STYLES.info;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md ${style.wrap}`}
            >
              {style.icon}
              <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 opacity-70 hover:opacity-100 transition-opacity"
              >
                <FiX className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
