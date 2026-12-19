import React, { useState } from 'react';
import {
  X,
  FileText,
  Download,
  Calendar,
  Clock,
  CheckCircle2,
  Sparkles,
  Plus,
  Layers,
  HardDrive,
  Eye,
  FileCheck,
} from 'lucide-react';
import { SavedTrip, PdfHistoryRecord } from '../types/savedTrip';
import { exportItineraryToPDF } from '../utils/itineraryPlanner';
import { recordPdfHistory } from '../utils/savedTripService';
import { Destination, TripPlan } from '../types/travel';
import { INITIAL_DESTINATIONS } from '../data/travelDatabase';

interface TripPdfHistoryModalProps {
  isOpen: boolean;
  trip: SavedTrip | null;
  onClose: () => void;
  onPdfGenerated?: (record: PdfHistoryRecord) => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const TripPdfHistoryModal: React.FC<TripPdfHistoryModalProps> = ({
  isOpen,
  trip,
  onClose,
  onPdfGenerated,
  onShowMessage,
}) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isGeneratingFresh, setIsGeneratingFresh] = useState(false);

  if (!isOpen || !trip) return null;

  const pdfRecords = trip.pdfHistory || [];

  // Helper to convert SavedTrip to TripPlan and Destination for PDF generation
  const buildPlanAndDest = () => {
    const base =
      INITIAL_DESTINATIONS.find((d) => d.id === trip.destination.id) ||
      INITIAL_DESTINATIONS[0];

    const destination: Destination = {
      ...base,
      id: trip.destination.id,
      name: trip.destination.name,
      state: trip.destination.state,
      country: trip.destination.country,
      heroImage: trip.destination.heroImage,
      description: trip.destination.description,
      idealDays: trip.dates.totalDays,
      rating: trip.destination.rating,
    };

    const plan: TripPlan = {
      id: trip.id,
      destinationId: trip.destination.id,
      destinationName: trip.destination.name,
      destinationImage: trip.destination.heroImage,
      state: trip.destination.state,
      startDate: trip.dates.startDate,
      endDate: trip.dates.endDate,
      totalDays: trip.dates.totalDays,
      tripTier: trip.budget.tier,
      travelersCount: trip.travelers.count,
      travelerType: trip.travelers.type,
      interests: trip.interests || ['Sightseeing'],
      budgetBreakdown: trip.budget.breakdown,
      itinerary: trip.itinerary,
      vehicleExpenseConfig: trip.budget.vehicleExpense,
      ticketsConfig: trip.budget.ticketExpenses,
      packingChecklist: [
        'Comfortable walking shoes',
        'Warm layer or light jacket',
        'Camera or smartphone with power bank',
        'Government ID & booking vouchers',
      ],
      createdAt: trip.createdAt,
    };

    return { destination, plan };
  };

  const handleDownloadRecord = async (record: PdfHistoryRecord) => {
    try {
      setDownloadingId(record.id);
      const { destination, plan } = buildPlanAndDest();
      await exportItineraryToPDF(
        plan,
        destination,
        trip.budget.vehicleExpense,
        trip.budget.ticketExpenses,
        trip.route.originCity,
        true
      );
      onShowMessage?.(`Downloaded "${record.fileName}" successfully!`, 'success');
    } catch (err: any) {
      onShowMessage?.(err?.message || 'Failed to download PDF', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleGenerateFreshPdf = async (format: 'A4' | 'mobile_summary') => {
    try {
      setIsGeneratingFresh(true);
      const { destination, plan } = buildPlanAndDest();
      await exportItineraryToPDF(
        plan,
        destination,
        trip.budget.vehicleExpense,
        trip.budget.ticketExpenses,
        trip.route.originCity,
        true
      );

      const formatLabel = format === 'A4' ? 'Print-Ready A4' : 'Mobile Pass';
      const cleanName = trip.destination.name.replace(/[^a-zA-Z0-9]/g, '_');
      const fileName = `${cleanName}_${trip.dates.totalDays}Day_${format.toUpperCase()}_Guide.pdf`;
      const title = `${trip.destination.name} ${formatLabel} Travel Dossier`;

      const updated = await recordPdfHistory(trip.userEmail, trip.id, {
        title,
        fileName,
        pageCount: format === 'A4' ? 5 : 2,
        format,
        notes: `Exported on ${new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })} with updated vehicle & ticket costs`,
        fileSizeBytes: format === 'A4' ? 1850000 : 540000,
      });

      if (updated && updated.pdfHistory && updated.pdfHistory[0]) {
        onPdfGenerated?.(updated.pdfHistory[0]);
      }
      onShowMessage?.('New PDF generated and logged into your trip history!', 'success');
    } catch (err: any) {
      onShowMessage?.(err?.message || 'Failed to generate PDF', 'error');
    } finally {
      setIsGeneratingFresh(false);
    }
  };

  return (
    <div
      id="trip-pdf-history-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="trip-pdf-history-modal-content"
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-black text-white">PDF Generation History</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  {pdfRecords.length} Saved
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {trip.title} • {trip.destination.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
          {pdfRecords.length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-slate-850/60 border border-slate-800 space-y-3 my-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mx-auto">
                <FileCheck className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-200">No PDFs generated yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Generate an official vector PDF dossier containing your day-by-day itinerary, route waypoints, vehicle budget, attraction tickets, and emergency contacts.
              </p>
              <div className="pt-2 flex justify-center space-x-3">
                <button
                  onClick={() => handleGenerateFreshPdf('A4')}
                  disabled={isGeneratingFresh}
                  className="px-5 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md active:scale-95 transition cursor-pointer inline-flex items-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Generate Full A4 PDF (Print Ready)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  Documents exported for this trip
                </span>
                <button
                  onClick={() => handleGenerateFreshPdf('A4')}
                  disabled={isGeneratingFresh}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition cursor-pointer flex items-center space-x-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isGeneratingFresh ? 'Generating...' : 'New PDF Export'}</span>
                </button>
              </div>

              {pdfRecords.map((record) => {
                const dateStr = new Date(record.generatedAt).toLocaleDateString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const sizeStr = record.fileSizeBytes
                  ? `${(record.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`
                  : '1.8 MB';

                return (
                  <div
                    key={record.id}
                    className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-3 hover:border-slate-600 transition"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-white leading-tight">
                            {record.title}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-700 text-cyan-300 uppercase">
                            {record.format === 'A4' ? 'A4 Document' : 'Mobile Pass'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-400">{record.fileName}</p>
                      </div>

                      <button
                        onClick={() => handleDownloadRecord(record)}
                        disabled={downloadingId === record.id}
                        className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-black text-xs transition cursor-pointer flex items-center space-x-1.5 shadow-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{downloadingId === record.id ? 'Exporting...' : 'Download'}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-1 border-t border-slate-700/50">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        <span>{dateStr}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Layers className="w-3 h-3 text-slate-500" />
                        <span>{record.pageCount} Pages</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <HardDrive className="w-3 h-3 text-slate-500" />
                        <span>{sizeStr}</span>
                      </div>
                    </div>

                    {record.notes && (
                      <p className="text-[11px] text-slate-300 italic bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                        "{record.notes}"
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <div className="text-[11px] text-slate-400 flex items-center space-x-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>PDF history stays synced to your verified account</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
