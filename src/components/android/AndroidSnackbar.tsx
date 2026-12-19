import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface SnackbarMessage {
  id: string;
  text: string;
  type?: 'success' | 'error' | 'info';
  actionLabel?: string;
  onAction?: () => void;
}

interface AndroidSnackbarProps {
  message: SnackbarMessage | null;
  onDismiss: () => void;
}

export const AndroidSnackbar: React.FC<AndroidSnackbarProps> = ({ message, onDismiss }) => {
  return (
    <AnimatePresence>
      {message && (
        <motion.aside
          id="android-snackbar"
          aria-live="polite"
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-14 left-4 right-4 z-50 flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-800 text-slate-100 shadow-2xl border border-slate-700/80 max-w-md mx-auto"
        >
          <div className="flex items-center space-x-2.5 min-w-0 pr-2">
            {message.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
            {message.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />}
            {(!message.type || message.type === 'info') && <Info className="w-5 h-5 text-cyan-400 shrink-0" />}
            <span className="text-xs sm:text-sm font-medium leading-snug line-clamp-2">
              {message.text}
            </span>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {message.actionLabel && message.onAction && (
              <button
                onClick={() => {
                  message.onAction?.();
                  onDismiss();
                }}
                className="text-xs font-bold text-cyan-400 hover:text-cyan-300 uppercase tracking-wider px-2 py-1 rounded cursor-pointer"
              >
                {message.actionLabel}
              </button>
            )}
            <button
              onClick={onDismiss}
              className="p-1 rounded-full text-slate-400 hover:text-slate-200 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
