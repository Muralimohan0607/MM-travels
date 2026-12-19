import React, { useState, useEffect } from 'react';
import {
  X,
  MessageSquare,
  Smartphone,
  Send,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Calendar,
  MapPin,
  Clock,
  Sparkles,
  Ticket,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { BookingRecord } from '../types/travel';
import {
  formatTicketWhatsAppMessage,
  formatTicketSmsMessage,
  openWhatsAppWithTicket,
  openSmsWithTicket,
  sendTicketViaBackend,
  normalizePhoneNumber,
  TicketDispatchResult,
} from '../utils/ticketDispatchService';

interface SendTicketModalProps {
  isOpen: boolean;
  booking: BookingRecord | null;
  defaultPhone?: string;
  defaultName?: string;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export const SendTicketModal: React.FC<SendTicketModalProps> = ({
  isOpen,
  booking,
  defaultPhone = '+91 98765 43210',
  defaultName = '',
  onClose,
  onSuccess,
}) => {
  const [phoneNumber, setPhoneNumber] = useState<string>(defaultPhone);
  const [recipientName, setRecipientName] = useState<string>(defaultName);
  const [previewTab, setPreviewTab] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [isSendingCloud, setIsSendingCloud] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [dispatchResult, setDispatchResult] = useState<TicketDispatchResult | null>(null);

  useEffect(() => {
    if (booking) {
      setPhoneNumber(defaultPhone || '+91 98765 43210');
      setRecipientName(defaultName || booking.username || 'Traveler');
      setDispatchResult(null);
      setCopied(false);
    }
  }, [booking, defaultPhone, defaultName]);

  if (!isOpen || !booking) return null;

  const phoneInfo = normalizePhoneNumber(phoneNumber);
  const waPreviewText = formatTicketWhatsAppMessage(booking, recipientName);
  const smsPreviewText = formatTicketSmsMessage(booking);

  const handleCopy = () => {
    const text = previewTab === 'whatsapp' ? waPreviewText : smsPreviewText;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleOpenWhatsApp = () => {
    try {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    } catch (e) {}

    const success = openWhatsAppWithTicket(booking, phoneNumber, recipientName);
    if (success) {
      onSuccess?.(`Opened WhatsApp to send ticket #${booking.bookingRef} to ${phoneNumber}`);
    }
  };

  const handleOpenSMS = () => {
    try {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    } catch (e) {}

    const success = openSmsWithTicket(booking, phoneNumber);
    if (success) {
      onSuccess?.(`Opened native SMS app to send ticket #${booking.bookingRef} to ${phoneNumber}`);
    }
  };

  const handleCloudDispatch = async (channel: 'whatsapp' | 'sms' | 'both') => {
    if (!phoneNumber.trim()) {
      alert('Please enter a mobile phone number');
      return;
    }

    setIsSendingCloud(true);
    try {
      const res = await sendTicketViaBackend({
        booking,
        phone: phoneNumber,
        name: recipientName,
        channel,
      });

      setDispatchResult(res);
      try {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      } catch (e) {}

      onSuccess?.(res.message);
    } catch (err: any) {
      console.error('Cloud dispatch failed:', err);
    } finally {
      setIsSendingCloud(false);
    }
  };

  return (
    <div
      id="send-ticket-modal-backdrop"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 select-none overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="send-ticket-modal-content"
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#0b1120] border border-cyan-500/30 p-5 shadow-[0_0_50px_rgba(6,182,212,0.25)] space-y-4 text-slate-100 max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="w-12 h-1 rounded-full bg-slate-700 mx-auto -mt-1 shrink-0 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-3 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center font-black shadow-md shadow-emerald-500/20">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-black text-white">Send Ticket to Mobile</h3>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  Instant
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Send official confirmed E-Ticket via WhatsApp & SMS directly to travelers
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-3.5">
          {/* Ticket Summary Badge */}
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
            <div className="min-w-0 pr-2">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs font-black text-cyan-400">
                  #{booking.bookingRef}
                </span>
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                  {booking.type}
                </span>
              </div>
              <h4 className="text-xs font-bold text-white truncate mt-0.5">
                {booking.title}
              </h4>
              <p className="text-[10px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 text-cyan-400" />
                <span>{booking.destination} • {booking.dates}</span>
              </p>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] text-slate-400 block">Fare Paid</span>
              <span className="text-sm font-black text-emerald-400">
                ₹{booking.amountPaid.toLocaleString()}
              </span>
              <span className="text-[9px] text-emerald-400 block font-semibold">
                ✓ Confirmed
              </span>
            </div>
          </div>

          {/* Delivery Phone Number & Name Input */}
          <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Recipient Traveler Details
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-300">
                  Mobile / WhatsApp Number
                </span>
                <div className="flex items-center rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 focus-within:border-emerald-500">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400 mr-1.5 shrink-0" />
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="bg-transparent text-xs font-bold text-white focus:outline-none w-full"
                  />
                </div>
                {phoneInfo.international && (
                  <span className="text-[9px] text-emerald-400/90 font-medium">
                    Target: {phoneInfo.international}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-300">
                  Passenger / Traveler Name
                </span>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Muralimohans"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs font-bold text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Dispatch Confirmation Card if successfully sent */}
          {dispatchResult && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/50 space-y-2 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Ticket Dispatched Successfully!</span>
                </div>
                <span className="text-[9px] font-mono text-emerald-300 bg-emerald-900/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  {dispatchResult.dispatchId}
                </span>
              </div>
              <p className="text-[11px] text-slate-200">
                {dispatchResult.message}
              </p>
              <div className="flex items-center justify-between text-[9px] text-slate-400 pt-1 border-t border-emerald-800/40">
                <span>Carrier: Airtel / Jio Verified Network</span>
                <span>Delivered at: {new Date(dispatchResult.deliveredAt).toLocaleTimeString()}</span>
              </div>
            </div>
          )}

          {/* Tab Selector: WhatsApp vs SMS Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewTab('whatsapp')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                    previewTab === 'whatsapp'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Message</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('sms')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                    previewTab === 'sms'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>SMS Format</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="text-[11px] font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer transition"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </div>

            {/* Live Message Preview Card */}
            {previewTab === 'whatsapp' ? (
              <div className="p-3.5 rounded-2xl bg-[#0d141e] border border-emerald-500/30 text-xs space-y-2 relative overflow-hidden">
                <div className="flex items-center justify-between pb-1.5 border-b border-emerald-950/80">
                  <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>WhatsApp Verified Chat Preview</span>
                  </span>
                  <span className="text-[9px] text-slate-400">
                    Encrypted • Official Ticket
                  </span>
                </div>
                <div className="bg-[#111b21] p-3 rounded-xl border border-emerald-900/40 text-slate-200 font-mono text-[11px] whitespace-pre-wrap leading-relaxed shadow-inner">
                  {waPreviewText}
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-cyan-500/30 text-xs space-y-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                  <span className="text-[10px] font-black uppercase text-cyan-400 tracking-wider">
                    Carrier SMS Notification Preview
                  </span>
                  <span className="text-[9px] text-slate-400">Standard GSM SMS</span>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-slate-300 font-mono text-[11px] whitespace-pre-wrap leading-relaxed">
                  {smsPreviewText}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div className="pt-2 border-t border-slate-800 shrink-0 space-y-2">
          {/* Dual 1-Click Launch Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleOpenWhatsApp}
              className="py-3 px-3 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs flex items-center justify-center space-x-1.5 shadow-lg shadow-emerald-600/25 active:scale-98 transition cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 fill-current" />
              <span>Send on WhatsApp ↗</span>
            </button>

            <button
              type="button"
              onClick={handleOpenSMS}
              className="py-3 px-3 rounded-xl bg-gradient-to-r from-sky-600 via-cyan-600 to-blue-600 hover:from-sky-500 hover:to-cyan-500 text-white font-black text-xs flex items-center justify-center space-x-1.5 shadow-lg shadow-cyan-600/25 active:scale-98 transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Send via SMS App ↗</span>
            </button>
          </div>

          {/* Auto Cloud Delivery (Sends both via cloud gateway) */}
          <button
            type="button"
            onClick={() => handleCloudDispatch('both')}
            disabled={isSendingCloud}
            className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-850 text-cyan-300 border border-cyan-500/40 font-bold text-xs flex items-center justify-center space-x-1.5 transition cursor-pointer disabled:opacity-50"
          >
            {isSendingCloud ? (
              <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Dispatch to Both (WhatsApp & SMS Cloud Gateway)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
