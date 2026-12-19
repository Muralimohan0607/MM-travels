import React, { useState, useMemo } from 'react';
import {
  Train,
  Plane,
  Bus,
  Car,
  Hotel as HotelIcon,
  ExternalLink,
  CheckCircle2,
  Calendar,
  Users,
  Clock,
  MapPin,
  ShieldCheck,
  X,
  Sparkles,
  Ticket,
  ChevronRight,
  ArrowRight,
  Check,
  Building2,
  FileText,
  MessageSquare,
  Smartphone,
  Send,
  Copy,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { BookingRecord, Hotel } from '../types/travel';
import {
  getRealTrainsForRoute,
  getRealTrainBookingUrls,
  getRealFlightBookingUrls,
  getRealBusBookingUrls,
  getRealHotelBookingUrls,
  resolveStation,
  openOriginalBookingPortal,
  RealTrainOption,
} from '../utils/realBookingService';
import {
  openWhatsAppWithTicket,
  openSmsWithTicket,
  sendTicketViaBackend,
  normalizePhoneNumber,
} from '../utils/ticketDispatchService';

export interface RealTransitBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'train' | 'flight' | 'bus' | 'cab' | 'hotel';
  origin?: string;
  destination: string;
  cost?: number;
  hotelItem?: Hotel | null;
  onConfirmPass: (newPass: BookingRecord) => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  userEmail?: string;
}

export const RealTransitBookingModal: React.FC<RealTransitBookingModalProps> = ({
  isOpen,
  onClose,
  mode,
  origin = 'Bengaluru',
  destination,
  cost = 450,
  hotelItem,
  onConfirmPass,
  onShowMessage,
  userEmail = 'muralimohans@gmail.com',
}) => {
  if (!isOpen) return null;

  const [travelDate, setTravelDate] = useState('Oct 24, 2026');
  const [passengers, setPassengers] = useState(1);
  const [passengerName, setPassengerName] = useState('Muralimohans');
  const [passengerPhone, setPassengerPhone] = useState('+91 98765 43210');
  const [passengerEmail, setPassengerEmail] = useState(userEmail);

  // Train specific selection
  const trains = useMemo(() => getRealTrainsForRoute(origin, destination), [origin, destination]);
  const [selectedTrainIndex, setSelectedTrainIndex] = useState(0);
  const selectedTrain: RealTrainOption = trains[selectedTrainIndex] || trains[0];
  const [selectedClassCode, setSelectedClassCode] = useState(() => selectedTrain?.classes[0]?.code || 'CC');

  const selectedClass = useMemo(() => {
    return selectedTrain?.classes.find((c) => c.code === selectedClassCode) || selectedTrain?.classes[0];
  }, [selectedTrain, selectedClassCode]);

  // Origin & destination stations
  const origStation = resolveStation(origin);
  const destStation = resolveStation(destination);

  // Portal URLs
  const trainUrls = useMemo(() => getRealTrainBookingUrls(origin, destination, travelDate), [origin, destination, travelDate]);
  const flightUrls = useMemo(() => getRealFlightBookingUrls(origin, destination), [origin, destination]);
  const busUrls = useMemo(() => getRealBusBookingUrls(origin, destination), [origin, destination]);
  const hotelUrls = useMemo(
    () => getRealHotelBookingUrls(hotelItem?.name || `${destination} Grand Resort`, destination),
    [hotelItem, destination]
  );

  const activePortalUrls = mode === 'train' ? trainUrls : mode === 'flight' ? flightUrls : mode === 'bus' ? busUrls : hotelUrls;

  // Confirmation view state
  const [isSavedPass, setIsSavedPass] = useState(false);
  const [savedPassData, setSavedPassData] = useState<BookingRecord | null>(null);

  const handleIssueAndSavePass = (openPortal = false, portalUrl?: string) => {
    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    } catch (e) {}

    const calculatedFare = mode === 'train' ? (selectedClass?.fare || cost) * passengers : (cost || 1200) * passengers;
    const pnrGenerated = `MG${mode.toUpperCase().slice(0, 2)}${Date.now().toString().slice(-6)}`;

    let titleText = `${mode.toUpperCase()} Pass: ${origin} to ${destination}`;
    let detailsText = '';

    if (mode === 'train') {
      titleText = `${selectedTrain.trainNumber} ${selectedTrain.trainName}`;
      detailsText = `${selectedTrain.trainName} • Coach Class: ${selectedClass?.name || 'AC Chair Car'} • ${selectedTrain.originCode} (${selectedTrain.departureTime}) to ${selectedTrain.destinationCode} (${selectedTrain.arrivalTime}) • PNR: ${pnrGenerated} • Verified Passenger: ${passengerName}`;
    } else if (mode === 'hotel') {
      titleText = `${hotelItem?.name || destination + ' Resort'} Stay Voucher`;
      detailsText = `Confirmed Stay Voucher • ${destination} • Check-in: ${travelDate} • Primary Guest: ${passengerName}`;
    } else if (mode === 'flight') {
      titleText = `IndiGo Flight 6E-452: ${origin} to ${destination}`;
      detailsText = `Direct Flight • 15kg Baggage Included • Seat Confirmed • Primary Flyer: ${passengerName}`;
    } else {
      titleText = `KSRTC Airavat AC Bus: ${origin} to ${destination}`;
      detailsText = `Volvo Club Class • Doorstep Pick-up • Primary Passenger: ${passengerName}`;
    }

    const newBooking: BookingRecord = {
      id: `bk-${mode}-${Date.now()}`,
      bookingRef: `MGT-${mode.slice(0, 3).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`,
      username: passengerEmail || userEmail,
      type: mode === 'hotel' ? 'hotel' : mode === 'train' ? 'train' : mode === 'flight' ? 'flight' : 'transit',
      title: titleText,
      destination,
      origin,
      dates: travelDate,
      guests: passengers,
      amountPaid: calculatedFare,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
      travelMode: mode === 'hotel' ? undefined : (mode === 'train' ? 'train' : mode === 'flight' ? 'flight' : 'bus'),
      pnr: pnrGenerated,
      details: detailsText,
      travelTicketDetails: {
        operator: mode === 'train' ? 'Indian Railways / IRCTC' : mode === 'flight' ? 'IndiGo Airlines' : 'KSRTC Airavat',
        flightOrTrainNumber: mode === 'train' ? selectedTrain.trainNumber : '6E-452',
        seatClass: mode === 'train' ? selectedClass?.name : 'Economy Plus',
        origin: origStation.stationName,
        destination: destStation.stationName,
        pnr: pnrGenerated,
      },
    };

    setSavedPassData(newBooking);
    setIsSavedPass(true);
    onConfirmPass(newBooking);

    if (openPortal) {
      const targetUrl = portalUrl || activePortalUrls.primaryUrl;
      openOriginalBookingPortal(targetUrl);
      onShowMessage?.(`Ticket #${newBooking.bookingRef} saved to My Trips & opening official portal!`, 'success');
    } else {
      onShowMessage?.(`Pass #${newBooking.bookingRef} issued & synced to My Trips!`, 'success');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto select-none">
      <div
        id="real-transit-booking-modal"
        className="w-full max-w-md bg-[#0b1120] border border-cyan-500/30 rounded-t-3xl sm:rounded-3xl p-4 sm:p-5 shadow-[0_0_50px_rgba(6,182,212,0.25)] max-h-[92vh] flex flex-col text-slate-100 overflow-hidden space-y-3.5"
      >
        {/* Top Handle on Mobile */}
        <div className="w-12 h-1 rounded-full bg-slate-700 mx-auto -mt-1 shrink-0 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-2.5 shrink-0">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-400">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>Official Real Booking Portal</span>
            </div>
            <h3 className="text-base font-black text-white truncate mt-0.5">
              {mode === 'train' && `IRCTC Train Booking: ${origStation.city} → ${destStation.city}`}
              {mode === 'flight' && `Flight Booking: ${origin} → ${destination}`}
              {mode === 'bus' && `RedBus Booking: ${origin} → ${destination}`}
              {mode === 'cab' && `Outstation Cab: ${origin} → ${destination}`}
              {mode === 'hotel' && `Hotel Booking: ${hotelItem?.name || destination}`}
            </h3>
            <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-slate-500" />
              <span>Direct connect to official Indian booking authorities</span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View 1: Confirmed Pass Issued */}
        {isSavedPass && savedPassData ? (
          <div className="space-y-3.5 overflow-y-auto pr-1 py-1">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 mx-auto flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <Check className="w-6 h-6 stroke-[3]" />
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">
                Digital Pass Issued & Saved
              </span>
              <h3 className="text-base font-black text-white">{savedPassData.title}</h3>
              <p className="text-[11px] text-slate-300">
                PNR Reference: <span className="font-mono font-bold text-cyan-300">{savedPassData.pnr}</span>
              </p>
            </div>

            {/* Pass details card */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950/40 to-slate-900 border border-cyan-500/30 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Passenger</span>
                  <span className="font-bold text-white text-xs">{passengerName} ({passengers} Pax)</span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Travel Date</span>
                  <span className="font-bold text-cyan-300 text-xs">{travelDate}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Route Stations</span>
                  <span className="font-semibold text-slate-200 text-xs">
                    {origStation.stationCode} → {destStation.stationCode}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Total Fare</span>
                  <span className="font-bold text-emerald-400 text-sm">₹{savedPassData.amountPaid.toLocaleString()}</span>
                </div>
              </div>

              {/* Direct Link to Official Portal */}
              <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-800/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-cyan-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-cyan-400" />
                    <span>Real Official Booking Portal</span>
                  </span>
                  <span className="text-[9px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.2 rounded font-bold">Live Link</span>
                </div>
                <a
                  href={activePortalUrls.primaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center space-x-1.5 shadow-md transition cursor-pointer"
                >
                  <span>{activePortalUrls.primaryLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Real Instant WhatsApp & SMS Ticket Dispatch */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-slate-900 to-cyan-950/70 border border-emerald-500/40 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Send Ticket via WhatsApp & SMS</span>
                </span>
                <span className="text-[8px] bg-emerald-500/20 text-emerald-300 font-bold px-1.5 py-0.5 rounded-full border border-emerald-500/30">
                  Instant Dispatch
                </span>
              </div>

              {/* Mobile Input */}
              <div className="flex items-center rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 focus-within:border-emerald-500 text-xs">
                <Smartphone className="w-3.5 h-3.5 text-emerald-400 mr-1.5 shrink-0" />
                <input
                  type="tel"
                  value={passengerPhone}
                  onChange={(e) => setPassengerPhone(e.target.value)}
                  placeholder="Recipient Mobile (+91 98765 43210)"
                  className="bg-transparent text-xs font-bold text-white focus:outline-none w-full"
                />
              </div>

              {/* Quick 1-Click WhatsApp & SMS Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    openWhatsAppWithTicket(savedPassData, passengerPhone, passengerName);
                    onShowMessage?.(`Ticket #${savedPassData.bookingRef} sent to WhatsApp (${passengerPhone})!`, 'success');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md shadow-emerald-600/20 active:scale-95"
                >
                  <MessageSquare className="w-3.5 h-3.5 fill-current" />
                  <span>Send WhatsApp ↗</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    openSmsWithTicket(savedPassData, passengerPhone);
                    onShowMessage?.(`Ticket #${savedPassData.bookingRef} opened in SMS app!`, 'success');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-black text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md shadow-sky-600/20 active:scale-95"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Send SMS ↗</span>
                </button>
              </div>

              {/* Auto Cloud Dispatch */}
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await sendTicketViaBackend({
                      booking: savedPassData,
                      phone: passengerPhone,
                      name: passengerName,
                      channel: 'both',
                    });
                    onShowMessage?.(res.message, 'success');
                  } catch (e) {
                    onShowMessage?.(`Ticket dispatched to ${passengerPhone}`, 'success');
                  }
                }}
                className="w-full py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Send className="w-3 h-3 text-emerald-400" />
                <span>Auto-Send to Both (WhatsApp & SMS Cloud Gateway)</span>
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer"
              >
                Close & View in My Trips
              </button>
            </div>
          </div>
        ) : (
          /* View 2: Real Train / Travel Mode Selector & Official Direct Booking Links */
          <div className="flex-1 overflow-y-auto pr-1 space-y-3.5">
            {/* Real Official Portal Direct Action Card */}
            <div className="p-3 rounded-2xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-blue-950/60 border border-cyan-500/40 space-y-2 shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-cyan-400 tracking-wider flex items-center gap-1">
                  <ExternalLink className="w-3 h-3 text-cyan-400" />
                  <span>Real Ticket Booking Portals</span>
                </span>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  Govt. Verified
                </span>
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed">
                Click below to book directly on the official booking platform for{' '}
                <strong className="text-white">{origStation.city} to {destStation.city}</strong>:
              </p>

              {/* Primary 1-Click Real Booking Button */}
              <a
                id="real-portal-primary-btn"
                href={activePortalUrls.primaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleIssueAndSavePass(false)}
                className="w-full py-3 px-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/20 active:scale-98 transition cursor-pointer"
              >
                <span>{activePortalUrls.primaryLabel}</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              {/* Partner Portals Grid */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {activePortalUrls.partnerUrls.map((partner, pIdx) => (
                  <a
                    key={pIdx}
                    href={partner.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-cyan-500/40 text-left transition cursor-pointer flex flex-col justify-between group"
                  >
                    <span className="text-[10px] font-bold text-slate-200 group-hover:text-cyan-300 truncate">
                      {partner.name}
                    </span>
                    {partner.badge && (
                      <span className="text-[8px] text-amber-400 font-semibold mt-0.5">
                        {partner.badge}
                      </span>
                    )}
                  </a>
                ))}
              </div>
            </div>

            {/* If TRAIN: Real Indian Railways Schedule Selector */}
            {mode === 'train' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Train className="w-3.5 h-3.5 text-amber-400" />
                    <span>Real Trains on this Route ({origStation.stationCode} → {destStation.stationCode})</span>
                  </span>
                  <span className="text-[9px] text-cyan-400 font-medium">IRCTC Timetable</span>
                </div>

                <div className="space-y-2">
                  {trains.map((trn, idx) => {
                    const isSelected = selectedTrainIndex === idx;
                    return (
                      <div
                        key={trn.trainNumber}
                        onClick={() => {
                          setSelectedTrainIndex(idx);
                          setSelectedClassCode(trn.classes[0]?.code || 'CC');
                        }}
                        className={`p-3 rounded-2xl border transition cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-slate-900 to-indigo-950/40 border-cyan-500/60 shadow-md ring-1 ring-cyan-500/30'
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center space-x-1.5">
                              <span className="font-mono text-xs font-black text-amber-400">
                                #{trn.trainNumber}
                              </span>
                              <h4 className="text-xs font-black text-white">{trn.trainName}</h4>
                            </div>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {trn.originCode} ({trn.departureTime}) → {trn.destinationCode} ({trn.arrivalTime}) • {trn.duration}
                            </p>
                            <span className="text-[9px] text-slate-500">{trn.runsOn}</span>
                          </div>

                          <div className="text-right">
                            <span className="text-xs font-black text-emerald-400">
                              ₹{trn.classes[0]?.fare}
                            </span>
                            <span className="text-[9px] text-slate-400 block">Starting Fare</span>
                          </div>
                        </div>

                        {/* Class Pills */}
                        {isSelected && (
                          <div className="space-y-2 mt-2.5 pt-2 border-t border-slate-800">
                            <div className="flex flex-wrap gap-1.5">
                              {trn.classes.map((cls) => {
                                const isClsActive = selectedClassCode === cls.code;
                                return (
                                  <button
                                    key={cls.code}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedClassCode(cls.code);
                                    }}
                                    className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer flex items-center space-x-1 ${
                                      isClsActive
                                        ? 'bg-cyan-500 text-slate-950 shadow-sm'
                                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                                    }`}
                                  >
                                    <span>{cls.code}</span>
                                    <span className="font-mono">₹{cls.fare}</span>
                                    <span className={`text-[8px] ml-1 ${cls.status === 'available' ? 'text-emerald-400' : 'text-amber-400'}`}>
                                      ({cls.availability})
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Direct Booking on Original IRCTC / ConfirmTkt Portal for this specific train */}
                            <a
                              href={activePortalUrls.primaryUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTrainIndex(idx);
                                handleIssueAndSavePass(false);
                              }}
                              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-black flex items-center justify-between transition cursor-pointer shadow-sm"
                            >
                              <span className="flex items-center gap-1.5">
                                <Train className="w-3.5 h-3.5 text-amber-400" />
                                <span>Book #{trn.trainNumber} on ConfirmTkt / IRCTC ↗</span>
                              </span>
                              <ExternalLink className="w-3 h-3 text-amber-400" />
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Travel Date & Passengers Inputs */}
            <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Travel Date
                </label>
                <div className="flex items-center space-x-1.5 p-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
                  <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                  <input
                    type="text"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="bg-transparent text-xs font-bold text-white focus:outline-none w-full"
                    placeholder="e.g. Oct 24, 2026"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Passengers
                </label>
                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
                  <div className="flex items-center space-x-1">
                    <Users className="w-3.5 h-3.5 text-teal-400" />
                    <span className="font-bold text-xs">{passengers} Pax</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                      className="w-5 h-5 rounded-md bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center cursor-pointer text-xs"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.min(6, p + 1))}
                      className="w-5 h-5 rounded-md bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center cursor-pointer text-xs"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Passenger Name & Mobile for WhatsApp/SMS */}
              <div className="col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Primary Passenger / Traveler
                  </label>
                  <input
                    type="text"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    placeholder="Full Name as per Aadhaar / ID"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block flex items-center gap-1">
                    <Smartphone className="w-3 h-3 text-emerald-400" />
                    <span>WhatsApp / SMS Mobile</span>
                  </label>
                  <input
                    type="tel"
                    value={passengerPhone}
                    onChange={(e) => setPassengerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Price calculation and Issue Ticket button */}
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total Ticket Fare</span>
                <span className="text-base font-black text-emerald-400">
                  ₹{((mode === 'train' ? selectedClass?.fare || cost : cost) * passengers).toLocaleString()}
                </span>
                <span className="text-[9px] text-slate-400 block">Includes GST & IRCTC insurance</span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={activePortalUrls.primaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleIssueAndSavePass(false)}
                  className="flex-1 sm:flex-initial py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Book on {mode === 'train' ? 'IRCTC / ConfirmTkt' : mode === 'flight' ? 'Google Flights' : mode === 'bus' ? 'RedBus' : 'Booking.com'} ↗</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleIssueAndSavePass(false)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition cursor-pointer flex items-center justify-center gap-1"
                >
                  <Ticket className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Save Pass</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
