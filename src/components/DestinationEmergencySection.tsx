import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  PhoneCall,
  MapPin,
  Clock,
  Navigation,
  CheckCircle2,
  HeartPulse,
  Shield,
  Pill,
  Fuel,
  Compass,
  AlertTriangle,
  ExternalLink,
  Copy,
  Info,
  Car,
  LifeBuoy,
} from 'lucide-react';
import { Destination } from '../types/travel';
import { DestinationEmergencyInfo, EmergencyServiceType, VerifiedLocalService } from '../types/emergency';
import { getDestinationEmergencyInfo, getDirectionsUrl, getTelUrl } from '../utils/emergencyService';

interface DestinationEmergencySectionProps {
  destination: Destination;
  onShowMessage?: (msg: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export const DestinationEmergencySection: React.FC<DestinationEmergencySectionProps> = ({
  destination,
  onShowMessage,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | EmergencyServiceType>('all');
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

  const emergencyData: DestinationEmergencyInfo = useMemo(() => {
    return getDestinationEmergencyInfo(destination);
  }, [destination]);

  // Combine all local services
  const allServices: VerifiedLocalService[] = useMemo(() => {
    return [
      ...emergencyData.hospitals,
      ...emergencyData.policeStations,
      ...emergencyData.pharmacies,
      ...emergencyData.fuelStations,
      ...emergencyData.otherServices,
    ];
  }, [emergencyData]);

  // Filter services by selected category
  const filteredServices = useMemo(() => {
    if (selectedCategory === 'all') return allServices;
    return allServices.filter((s) => s.type === selectedCategory);
  }, [allServices, selectedCategory]);

  const handleCopyNumber = (number: string, serviceName: string) => {
    navigator.clipboard.writeText(number);
    setCopiedNumber(number);
    onShowMessage?.(`Copied ${serviceName} helpline (${number}) to clipboard!`, 'success');
    setTimeout(() => setCopiedNumber(null), 2500);
  };

  const handleCopyFullEmergencyCard = () => {
    const lines = [
      `🚨 EMERGENCY & ASSISTANCE DIRECTORY FOR ${destination.name.toUpperCase()} (${emergencyData.state})`,
      `Verified Location: ${emergencyData.district || destination.name}, ${emergencyData.state}, India`,
      `----------------------------------------`,
      `PRIMARY HELPLINES:`,
      `• National Emergency (Police/Fire/Ambulance): 112`,
      `• National Ambulance & Trauma: 108`,
      `• Police Control Room: 100 / 112`,
      `• Women Safety Helpline: 1091 / 181`,
      `• Tourist Multi-Lingual Helpline: 1363`,
      `• NHAI Highway Breakdown Patrol: 1033`,
      `• District Disaster Management: 1077`,
      `----------------------------------------`,
      `KEY LOCAL HOSPITALS:`,
      ...emergencyData.hospitals.map(
        (h) => `• ${h.name}: ${h.address} | Phone: ${h.phoneNumber || '108'} (${h.operatingHours})`
      ),
      `----------------------------------------`,
      `KEY LOCAL POLICE:`,
      ...emergencyData.policeStations.map(
        (p) => `• ${p.name}: ${p.address} | Phone: ${p.phoneNumber || '112'}`
      ),
      `----------------------------------------`,
      `24/7 PHARMACIES & FUEL:`,
      ...emergencyData.pharmacies.map((ph) => `• ${ph.name}: ${ph.address} (${ph.operatingHours})`),
      ...emergencyData.fuelStations.map((f) => `• ${f.name}: ${f.address} (${f.operatingHours})`),
    ];

    navigator.clipboard.writeText(lines.join('\n'));
    onShowMessage?.('Emergency & Assistance directory copied to clipboard for offline access!', 'success');
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Top Warning & Location Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-rose-950/80 via-slate-900 to-indigo-950/70 border border-rose-500/30 p-5 sm:p-7 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1.5 animate-pulse">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              24/7 Emergency & Local Assistance
            </span>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              Verified Location Data
            </span>
          </div>

          <button
            id="emergency-copy-all-btn"
            onClick={handleCopyFullEmergencyCard}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
            title="Copy all emergency contacts and addresses for offline safety"
          >
            <Copy className="w-3.5 h-3.5 text-cyan-400" />
            <span>Copy Safety Card (Offline)</span>
          </button>
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>{destination.name} Safety & Assistance Hub</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
            {emergencyData.overviewNote} All emergency facilities and numbers are verified for{' '}
            <strong className="text-amber-300 font-bold">
              {emergencyData.district || destination.name}, {emergencyData.state}
            </strong>
            .
          </p>
        </div>

        {/* Rapid One-Tap SOS Quick Bar */}
        <div className="pt-1">
          <div className="text-[11px] uppercase tracking-wider font-bold text-rose-300/90 mb-2 flex items-center gap-1.5">
            <PhoneCall className="w-3.5 h-3.5 text-rose-400" />
            <span>Instant One-Tap Helpline Dispatch</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <a
              id="sos-call-112"
              href="tel:112"
              className="p-3 rounded-2xl bg-gradient-to-br from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white flex flex-col items-center justify-center text-center shadow-lg shadow-rose-950/50 active:scale-95 transition-all group cursor-pointer border border-rose-400/40"
            >
              <ShieldAlert className="w-5 h-5 text-white group-hover:scale-110 transition-transform mb-1" />
              <span className="text-xs font-black tracking-wide">Call 112</span>
              <span className="text-[10px] text-rose-100 font-medium">All-in-One ERSS</span>
            </a>

            <a
              id="sos-call-108"
              href="tel:108"
              className="p-3 rounded-2xl bg-gradient-to-br from-red-600 to-rose-800 hover:from-red-500 hover:to-rose-700 text-white flex flex-col items-center justify-center text-center shadow-lg shadow-red-950/50 active:scale-95 transition-all group cursor-pointer border border-red-400/40"
            >
              <HeartPulse className="w-5 h-5 text-white group-hover:scale-110 transition-transform mb-1" />
              <span className="text-xs font-black tracking-wide">Call 108</span>
              <span className="text-[10px] text-rose-100 font-medium">Ambulance & ICU</span>
            </a>

            <a
              id="sos-call-1363"
              href="tel:1363"
              className="p-3 rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 text-white flex flex-col items-center justify-center text-center shadow-lg shadow-cyan-950/50 active:scale-95 transition-all group cursor-pointer border border-cyan-400/40"
            >
              <Compass className="w-5 h-5 text-white group-hover:scale-110 transition-transform mb-1" />
              <span className="text-xs font-black tracking-wide">Call 1363</span>
              <span className="text-[10px] text-cyan-100 font-medium">Tourist Police Helpline</span>
            </a>

            <a
              id="sos-call-1033"
              href="tel:1033"
              className="p-3 rounded-2xl bg-gradient-to-br from-amber-600 to-orange-700 hover:from-amber-500 hover:to-orange-600 text-white flex flex-col items-center justify-center text-center shadow-lg shadow-amber-950/50 active:scale-95 transition-all group cursor-pointer border border-amber-400/40"
            >
              <Car className="w-5 h-5 text-white group-hover:scale-110 transition-transform mb-1" />
              <span className="text-xs font-black tracking-wide">Call 1033</span>
              <span className="text-[10px] text-amber-100 font-medium">Highway Breakdown</span>
            </a>
          </div>
        </div>
      </div>

      {/* Destination Safety Advisories */}
      {emergencyData.safetyAdvisories && emergencyData.safetyAdvisories.length > 0 && (
        <div className="rounded-2xl bg-slate-900/90 border border-amber-500/30 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-xs sm:text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>Destination Safety & Regional Travel Advisories</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {emergencyData.safetyAdvisories.map((advisory, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 flex items-start gap-2.5 leading-relaxed"
              >
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{advisory}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Services Category Filter Bar */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pb-1">
        <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-2xl border border-slate-800">
          {[
            { id: 'all', label: 'All Services', icon: Shield, count: allServices.length },
            { id: 'hospital', label: 'Hospitals', icon: HeartPulse, count: emergencyData.hospitals.length },
            { id: 'police', label: 'Police', icon: ShieldAlert, count: emergencyData.policeStations.length },
            { id: 'pharmacy', label: 'Pharmacies', icon: Pill, count: emergencyData.pharmacies.length },
            { id: 'fuel', label: 'Fuel & EV', icon: Fuel, count: emergencyData.fuelStations.length },
            { id: 'rescue', label: 'Disaster & Rescue', icon: LifeBuoy, count: emergencyData.otherServices.length },
          ].map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                    isSelected ? 'bg-rose-800 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Services Grid List */}
      <div className="space-y-3.5">
        {filteredServices.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-400 text-sm">
            No specific services listed under this category. Use the 24/7 National Emergency (112) for immediate assistance.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredServices.map((service) => {
              const telUrl = getTelUrl(service.phoneNumber);
              const directionsUrl = getDirectionsUrl(service.directionsQuery, service.coordinates);

              return (
                <div
                  key={service.id}
                  className="rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 p-4 sm:p-5 shadow-lg flex flex-col justify-between transition-all"
                >
                  <div className="space-y-2.5">
                    {/* Header: Service Type & 24/7 Tag */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {service.type === 'hospital' && (
                          <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            <HeartPulse className="w-4 h-4" />
                          </span>
                        )}
                        {service.type === 'police' && (
                          <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                            <Shield className="w-4 h-4" />
                          </span>
                        )}
                        {service.type === 'pharmacy' && (
                          <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            <Pill className="w-4 h-4" />
                          </span>
                        )}
                        {service.type === 'fuel' && (
                          <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            <Fuel className="w-4 h-4" />
                          </span>
                        )}
                        {service.type === 'rescue' && (
                          <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                            <LifeBuoy className="w-4 h-4" />
                          </span>
                        )}
                        <div>
                          <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 block">
                            {service.categoryLabel}
                          </span>
                          <h3 className="text-sm sm:text-base font-black text-white leading-tight">
                            {service.name}
                          </h3>
                        </div>
                      </div>

                      {service.is24x7 ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black shrink-0 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" /> 24x7 OPEN
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold shrink-0 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" /> {service.operatingHours || 'Day Hours'}
                        </span>
                      )}
                    </div>

                    {/* Address & Landmark */}
                    <div className="space-y-1 text-xs text-slate-300">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <span>{service.address}</span>
                      </div>
                      {service.landmark && (
                        <p className="text-[11px] text-slate-400 pl-5">
                          Landmark: <span className="text-slate-300">{service.landmark}</span>
                        </p>
                      )}
                      {service.distanceFromCenter && (
                        <p className="text-[11px] text-teal-300/90 pl-5 font-semibold">
                          Distance: {service.distanceFromCenter}
                        </p>
                      )}
                    </div>

                    {/* Service Highlights */}
                    {service.serviceHighlights && service.serviceHighlights.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {service.serviceHighlights.map((highlight, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-medium border border-slate-700/60"
                          >
                            {highlight}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Verification Source */}
                    <div className="pt-1 text-[10px] text-slate-400 flex items-center gap-1">
                      <Shield className="w-3 h-3 text-emerald-400/80" />
                      <span>Verified: {service.verifiedSource}</span>
                    </div>
                  </div>

                  {/* Actions: Call & Directions */}
                  <div className="pt-3 mt-3 border-t border-slate-800/80 flex items-center gap-2">
                    {telUrl ? (
                      <a
                        id={`call-service-${service.id}`}
                        href={telUrl}
                        className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-rose-950/40 active:scale-95 transition-all cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Call {service.phoneNumber}</span>
                      </a>
                    ) : (
                      <div className="flex-1 py-2 px-3 rounded-xl bg-slate-800/60 text-slate-400 font-medium text-xs flex items-center justify-center gap-1">
                        <Info className="w-3 h-3 text-slate-400" />
                        <span>Direct Walk-in / In-Person</span>
                      </div>
                    )}

                    {service.phoneNumber && (
                      <button
                        onClick={() => handleCopyNumber(service.phoneNumber!, service.name)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all cursor-pointer"
                        title="Copy phone number"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <a
                      id={`map-service-${service.id}`}
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-cyan-200 border border-cyan-500/30 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Directions</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* National & State Helplines Reference Grid */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <PhoneCall className="w-4 h-4 text-rose-400" />
            <span>Essential Government Helplines (Pan-India)</span>
          </div>
          <span className="text-[11px] text-slate-400">All Toll-Free 24x7</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {emergencyData.generalHelplines.map((hl) => (
            <div
              key={hl.id}
              className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2"
            >
              <div>
                <span className="text-[10px] text-slate-400 block">{hl.name}</span>
                <span className="text-sm font-black text-rose-400">{hl.number}</span>
              </div>
              <a
                href={`tel:${hl.number.split('/')[0].trim()}`}
                className="p-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition-all cursor-pointer"
                title={`Call ${hl.name}`}
              >
                <PhoneCall className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
