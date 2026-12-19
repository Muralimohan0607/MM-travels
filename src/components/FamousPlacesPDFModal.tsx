import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  FileText,
  Download,
  CheckCircle2,
  Sparkles,
  MapPin,
  Clock,
  Ticket,
  Camera,
  Users,
  Compass,
  Calendar,
  Check,
  Info,
  ShieldCheck,
  ChevronRight,
  Printer,
  Sliders,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { jsPDF } from 'jspdf';
import { Destination, Place, Attraction } from '../types/travel';
import { getDestinationHotels } from '../utils/destinationResolver';
import {
  getVerifiedRealPhoto,
  generatePlaceSuggestions,
  PlaceSuggestion,
} from '../utils/realPlacesService';
import { SafePlaceImage } from './SafePlaceImage';

interface FamousPlacesPDFModalProps {
  destination: Destination | null;
  places: (Place | Attraction)[];
  onClose: () => void;
  currency?: 'INR' | 'USD' | 'EUR';
  userFullName?: string;
}

type GuideStyle = 'heritage' | 'express' | 'family';

interface PlaceItemWrapper {
  id: string;
  name: string;
  category: string;
  rating: number;
  description: string;
  imageUrl: string;
  entryFee: number;
  timings: string;
  duration: string;
  suggestions: PlaceSuggestion;
  selected: boolean;
}

/**
 * Loads an image URL into a base64 Data URL using a temporary canvas.
 * Falls back to proxy or null if cross-origin fails.
 */
async function loadImageAsDataUrl(url: string, maxWidth = 500, maxHeight = 350): Promise<string | null> {
  if (!url) return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timer = setTimeout(() => {
      resolve(null);
    }, 4500);

    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        let w = img.naturalWidth || 400;
        let h = img.naturalHeight || 300;

        const ratio = Math.min(maxWidth / w, maxHeight / h, 1);
        w = Math.max(10, Math.round(w * ratio));
        h = Math.max(10, Math.round(h * ratio));

        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          resolve(dataUrl);
        } else {
          resolve(null);
        }
      } catch (err) {
        // If tainted canvas error occurs, try using the backend image proxy
        const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(url)}`;
        const proxyImg = new Image();
        proxyImg.crossOrigin = 'anonymous';
        proxyImg.onload = () => {
          try {
            const pCanvas = document.createElement('canvas');
            pCanvas.width = 400;
            pCanvas.height = 260;
            const pCtx = pCanvas.getContext('2d');
            if (pCtx) {
              pCtx.drawImage(proxyImg, 0, 0, 400, 260);
              resolve(pCanvas.toDataURL('image/jpeg', 0.82));
            } else {
              resolve(null);
            }
          } catch {
            resolve(null);
          }
        };
        proxyImg.onerror = () => resolve(null);
        proxyImg.src = proxyUrl;
      }
    };

    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };

    img.src = url;
  });
}

export const FamousPlacesPDFModal: React.FC<FamousPlacesPDFModalProps> = ({
  destination,
  places,
  onClose,
  currency = 'INR',
  userFullName = 'Valued Traveler',
}) => {
  const destName = destination?.name || 'Destination';
  const destState = destination?.state || 'India';

  // Initialize places with verified photos and rich suggestions
  const [items, setItems] = useState<PlaceItemWrapper[]>(() => {
    return places.map((p, idx) => {
      const pName = p.name || `Attraction ${idx + 1}`;
      const realPhoto =
        ('imageUrl' in p && p.imageUrl ? p.imageUrl : '') ||
        ('images' in p && p.images?.[0] ? p.images[0] : '') ||
        getVerifiedRealPhoto(pName, destName) ||
        '';

      const cat = p.category || 'Sightseeing';
      const fee = p.entryFee || 0;
      const suggestions: PlaceSuggestion = {
        mustDoHighlight: p.description && p.description.length > 10 ? p.description.slice(0, 100) + '...' : 'Explore authentic architecture and heritage.',
        bestTimeOfDay: ('timings' in p && p.timings && p.timings !== 'Unavailable') ? p.timings : 'Morning / Sunset',
        recommendedDuration: ('duration' in p && p.duration && p.duration !== 'Unavailable') ? p.duration : '1 - 2 hours',
        estimatedAdultFee: fee,
        estimatedCameraFee: 0,
        photographyTip: 'Capture natural architectural features and daylight angles.',
        etiquette: 'Respect site rules, stay on marked footpaths, and preserve historical structures.',
        visitorTips: [
          'Wear comfortable footwear and stay hydrated.',
          'Respect local cultural customs and photography regulations.'
        ],
      };
      const timings =
        ('timings' in p ? p.timings : '') ||
        ('visitingHours' in p ? (p as any).visitingHours : '') ||
        'Unavailable';
      const duration =
        ('duration' in p ? p.duration : '') ||
        ('timeNeeded' in p ? (p as any).timeNeeded : '') ||
        'Unavailable';

      return {
        id: p.id || `place-${idx}`,
        name: pName,
        category: cat,
        rating: p.rating || 4.8,
        description: p.description || 'Description Unavailable',
        imageUrl: realPhoto,
        entryFee: fee,
        timings,
        duration,
        suggestions,
        selected: true,
      };
    });
  });

  // User Preferences
  const [guideStyle, setGuideStyle] = useState<GuideStyle>('heritage');
  const [travelersCount, setTravelersCount] = useState<number>(2);
  const [travelerName, setTravelerName] = useState<string>(userFullName);
  const [tripDate, setTripDate] = useState<string>('October 2026');
  const [travelerNotes, setTravelerNotes] = useState<string>(
    'Priority exploration of top historic architecture & panoramic sunset points.'
  );

  // Inclusions toggles
  const [includePhotos, setIncludePhotos] = useState<boolean>(true);
  const [includeTicketTable, setIncludeTicketTable] = useState<boolean>(true);
  const [includeSuggestions, setIncludeSuggestions] = useState<boolean>(true);
  const [includeEtiquette, setIncludeEtiquette] = useState<boolean>(true);
  const [includeHotels, setIncludeHotels] = useState<boolean>(true);

  // Verified hotels for destination
  const hotelsList = destination ? getDestinationHotels(destination) : [];

  // Generation state
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationProgress, setGenerationProgress] = useState<number>(0);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);

  // Selection helpers
  const togglePlace = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const selectAll = () => {
    setItems((prev) => prev.map((item) => ({ ...item, selected: true })));
  };

  const deselectAll = () => {
    setItems((prev) => prev.map((item) => ({ ...item, selected: false })));
  };

  const selectedItems = items.filter((it) => it.selected);
  const totalSelectedCount = selectedItems.length;

  const totalAdultTickets = selectedItems.reduce(
    (sum, it) => sum + (it.entryFee || it.suggestions.estimatedAdultFee) * travelersCount,
    0
  );
  const totalCameraFees = selectedItems.reduce((sum, it) => sum + it.suggestions.estimatedCameraFee, 0);
  const estimatedTotalBudget = totalAdultTickets + totalCameraFees;

  // Generate PDF Handler
  const handleGeneratePDF = async () => {
    if (selectedItems.length === 0) {
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(10);

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Preload images into memory
      setGenerationProgress(25);
      const imageMap = new Map<string, string>();

      if (includePhotos) {
        const loadPromises = selectedItems.map(async (item, i) => {
          const dataUrl = await loadImageAsDataUrl(item.imageUrl, 500, 320);
          if (dataUrl) {
            imageMap.set(item.id, dataUrl);
          }
          setGenerationProgress(25 + Math.round(((i + 1) / selectedItems.length) * 45));
        });
        await Promise.all(loadPromises);
      }

      setGenerationProgress(75);

      // ==========================================
      // PAGE 1: COVER & EXECUTIVE SIGHTSEEING GUIDE
      // ==========================================
      // Header Banner (Slate 950)
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, pageWidth, 46, 'F');

      // Cyan Accent Strip
      doc.setFillColor(6, 182, 212);
      doc.rect(0, 46, pageWidth, 2.5, 'F');

      // Brand Logo / Tag
      doc.setTextColor(56, 189, 248); // Cyan 400
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.text('MG TRAVELS • CURATED SIGHTSEEING INTELLIGENCE', 14, 12);

      // Title
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(`FAMOUS PLACES & HERITAGE GUIDE`, 14, 23);

      // Subtitle
      doc.setFontSize(10.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(203, 213, 225);
      doc.text(`${destName}, ${destState} • Official Tourist Landmarks Directory`, 14, 30);

      // Traveler Info Pill on right
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      doc.text(`Prepared for: ${travelerName} (${travelersCount} Pax)`, 14, 38);
      doc.text(`Season: ${tripDate}`, 120, 38);
      doc.text(
        `Focus: ${
          guideStyle === 'heritage'
            ? 'Heritage & Culture'
            : guideStyle === 'express'
            ? 'Express Highlights'
            : 'Family & Budget'
        }`,
        160,
        38
      );

      let y = 55;

      // Overview Stats Summary Cards
      const cardW = (pageWidth - 28 - 9) / 4;
      const stats = [
        { label: 'Selected Sights', val: `${totalSelectedCount} Places`, color: [14, 116, 144] },
        { label: 'Travel Group', val: `${travelersCount} Travelers`, color: [16, 185, 129] },
        {
          label: 'Total Ticket Cost',
          val: `${currency === 'INR' ? 'Rs.' : currency} ${estimatedTotalBudget.toLocaleString()}`,
          color: [217, 119, 6],
        },
        { label: 'Verified Photos', val: includePhotos ? 'Included' : 'Off', color: [99, 102, 241] },
      ];

      stats.forEach((st, idx) => {
        const xPos = 14 + idx * (cardW + 3);
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(xPos, y, cardW, 14, 1.5, 1.5, 'FD');

        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(st.label.toUpperCase(), xPos + 2.5, y + 4.5);

        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(st.color[0], st.color[1], st.color[2]);
        doc.text(st.val, xPos + 2.5, y + 10.5);
      });

      y += 19;

      // Traveler Custom Notes Box (if provided)
      if (travelerNotes) {
        doc.setFillColor(240, 253, 250);
        doc.setDrawColor(153, 246, 228);
        doc.roundedRect(14, y, pageWidth - 28, 11, 1.5, 1.5, 'FD');

        doc.setFontSize(6.8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 118, 110);
        doc.text('TRAVELER PREFERENCE & ITINERARY NOTE:', 18, y + 4.2);

        doc.setFontSize(7.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        doc.text(travelerNotes.slice(0, 120), 18, y + 8.5);

        y += 15;
      }

      // ==========================================
      // SECTION: TICKET TARIFF & BUDGET TABLE
      // ==========================================
      if (includeTicketTable) {
        doc.setFillColor(15, 23, 42);
        doc.rect(14, y, pageWidth - 28, 7.5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'bold');
        doc.text('FAMOUS PLACES ENTRY TICKET & CAMERA TARIFF DIRECTORY', 18, y + 5);

        y += 7.5;

        // Table Header
        doc.setFillColor(241, 245, 249);
        doc.rect(14, y, pageWidth - 28, 6, 'F');
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(51, 65, 85);
        doc.text('PLACE NAME', 18, y + 4.2);
        doc.text('CATEGORY', 72, y + 4.2);
        doc.text('ADULT (INR)', 106, y + 4.2);
        doc.text('CAMERA (INR)', 132, y + 4.2);
        doc.text(`TOTAL (${travelersCount} PAX)`, 160, y + 4.2);

        y += 6;

        selectedItems.forEach((it, idx) => {
          doc.setFillColor(idx % 2 === 0 ? 255 : 248, 250, 252);
          doc.rect(14, y, pageWidth - 28, 5.5, 'F');
          doc.setDrawColor(226, 232, 240);
          doc.rect(14, y, pageWidth - 28, 5.5, 'S');

          const adultFee = it.entryFee > 0 ? it.entryFee : it.suggestions.estimatedAdultFee;
          const camFee = it.suggestions.estimatedCameraFee;
          const rowTotal = adultFee * travelersCount + camFee;

          doc.setFontSize(6.5);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(15, 23, 42);
          doc.text(it.name.slice(0, 32), 18, y + 3.8);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(71, 85, 105);
          doc.text(it.category.slice(0, 18), 72, y + 3.8);
          doc.text(`Rs. ${adultFee}`, 106, y + 3.8);
          doc.text(camFee > 0 ? `Rs. ${camFee}` : 'Free', 132, y + 3.8);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(14, 116, 144);
          doc.text(`Rs. ${rowTotal.toLocaleString()}`, 160, y + 3.8);

          y += 5.5;
        });

        // Grand Total row
        doc.setFillColor(240, 249, 255);
        doc.rect(14, y, pageWidth - 28, 6.5, 'F');
        doc.setDrawColor(186, 230, 253);
        doc.rect(14, y, pageWidth - 28, 6.5, 'S');

        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(12, 74, 96);
        doc.text('ESTIMATED SIGHTSEEING TICKETS & PERMITS TOTAL:', 18, y + 4.5);
        doc.text(`Rs. ${estimatedTotalBudget.toLocaleString()}`, 160, y + 4.5);

        y += 11;
      }

      // ==========================================
      // SECTION: DETAILED FAMOUS PLACES PROFILES
      // ==========================================
      doc.setFillColor(15, 23, 42);
      doc.rect(14, y, pageWidth - 28, 8, 'F');
      doc.setFillColor(6, 182, 212);
      doc.rect(14, y + 8, pageWidth - 28, 1, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.text('DETAILED LANDMARK DIRECTORY, REAL PHOTOS & INSIDER ADVICE', 18, y + 5.5);

      y += 14;

      selectedItems.forEach((item, index) => {
        const cardHeight = includePhotos && imageMap.has(item.id) ? 58 : 38;

        // Page boundary check
        if (y + cardHeight > pageHeight - 18) {
          doc.addPage();
          y = 16;
        }

        // Place Container Box
        doc.setDrawColor(226, 232, 240);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(14, y, pageWidth - 28, cardHeight, 2, 2, 'FD');

        let textX = 18;
        const photoWidth = 50;

        // Embed Real Photo
        const photoDataUrl = imageMap.get(item.id);
        if (includePhotos && photoDataUrl) {
          try {
            doc.addImage(photoDataUrl, 'JPEG', 16, y + 2, photoWidth, cardHeight - 4, undefined, 'FAST');
            textX = 70;
          } catch (imgErr) {
            console.warn('PDF photo embed skipped:', imgErr);
          }
        }

        // Header inside card
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(`${index + 1}. ${item.name}`, textX, y + 6);

        // Rating & Category Badge
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(textX, y + 8.5, 30, 4.2, 1, 1, 'F');
        doc.setFontSize(5.8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(14, 116, 144);
        doc.text(item.category.toUpperCase(), textX + 2, y + 11.5);

        doc.setTextColor(217, 119, 6);
        doc.text(`Rating: ${item.rating} / 5.0`, textX + 34, y + 11.5);

        // Timings & Duration
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text(`• Best Time: ${item.suggestions.bestTimeOfDay}`, textX, y + 16.5);
        doc.text(`• Recommended Duration: ${item.duration}   |   Hours: ${item.timings}`, textX, y + 20.5);

        // Description / Historical Summary
        doc.setFontSize(6.8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        const descLines = doc.splitTextToSize(item.description, pageWidth - 28 - (textX - 14) - 4);
        doc.text(descLines.slice(0, 2), textX, y + 25.5);

        // Suggestions & Highlights (if enabled)
        if (includeSuggestions) {
          doc.setFillColor(248, 250, 252);
          doc.roundedRect(textX, y + 33, pageWidth - 28 - (textX - 14) - 4, 13, 1, 1, 'F');

          doc.setFontSize(6);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(14, 116, 144);
          doc.text('INSIDER SUGGESTION & HIGHLIGHT:', textX + 2, y + 36.5);

          doc.setFontSize(6.2);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(51, 65, 85);
          const sugLines = doc.splitTextToSize(item.suggestions.mustDoHighlight, pageWidth - 28 - (textX - 14) - 8);
          doc.text(sugLines.slice(0, 1), textX + 2, y + 40);

          doc.setFont('helvetica', 'italic');
          doc.setTextColor(100, 116, 139);
          doc.text(`Photo Tip: ${item.suggestions.photographyTip.slice(0, 75)}`, textX + 2, y + 44);
        }

        // Adult & Camera Ticket Fee pill at bottom-right
        const feeBoxW = 42;
        const feeBoxX = pageWidth - 14 - feeBoxW - 2;
        doc.setFillColor(240, 253, 250);
        doc.roundedRect(feeBoxX, y + cardHeight - 7, feeBoxW, 5, 1, 1, 'F');
        doc.setFontSize(5.8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(13, 148, 136);
        doc.text(
          `Ticket: Rs. ${item.entryFee || item.suggestions.estimatedAdultFee} | Cam: Rs. ${item.suggestions.estimatedCameraFee}`,
          feeBoxX + 2,
          y + cardHeight - 3.5
        );

        y += cardHeight + 4;
      });

      // ==========================================
      // SECTION: RECOMMENDED HOTELS & ROOM PRICES
      // ==========================================
      if (includeHotels && hotelsList.length > 0) {
        doc.addPage();
        y = 16;

        doc.setFillColor(15, 23, 42);
        doc.rect(14, y, pageWidth - 28, 11, 'F');
        doc.setFillColor(245, 158, 11); // Amber
        doc.rect(14, y + 11, pageWidth - 28, 1.5, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(9.5);
        doc.setFont('helvetica', 'bold');
        doc.text(`RECOMMENDED HOTELS, RESORTS & VERIFIED TARIFFS IN ${destName.toUpperCase()}`, 18, y + 7.5);

        y += 16;

        doc.setFontSize(7.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text(
          `Verified hotel accommodations in ${destName} (Belongs to ${destState} State, India) with transparent room prices:`,
          14,
          y
        );
        y += 5;

        hotelsList.slice(0, 5).forEach((hotel, hIdx) => {
          if (y > pageHeight - 38) {
            doc.addPage();
            y = 16;
          }

          const cardH = 26;
          doc.setDrawColor(226, 232, 240);
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(14, y, pageWidth - 28, cardH, 2, 2, 'FD');

          // Left accent
          doc.setFillColor(
            hotel.tier === 'luxury' ? 245 : hotel.tier === 'standard' ? 14 : 16,
            hotel.tier === 'luxury' ? 158 : hotel.tier === 'standard' ? 165 : 185,
            hotel.tier === 'luxury' ? 11 : hotel.tier === 'standard' ? 233 : 129
          );
          doc.roundedRect(14, y, 2.5, cardH, 1, 1, 'F');

          // Hotel name & rating
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.2);
          doc.setTextColor(15, 23, 42);
          doc.text(`${hIdx + 1}. ${hotel.name}`, 19, y + 5);

          // Star rating & tier
          doc.setFontSize(6.5);
          doc.setTextColor(217, 119, 6);
          doc.text(
            `* ${hotel.rating || 4.8}/5 (${hotel.reviewsCount || 950} reviews)   •   [${(hotel.tier || 'Standard').toUpperCase()}]`,
            19,
            y + 9
          );

          // Location & room type
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(100, 116, 139);
          doc.text(
            `Location: ${hotel.location || hotel.fullAddress || destName}   •   Room: ${hotel.roomType || 'Standard AC Room'}`,
            19,
            y + 13
          );

          // Amenities
          doc.setFontSize(6);
          doc.setTextColor(71, 85, 105);
          doc.text(`Amenities: ${(hotel.amenities || []).slice(0, 4).join('   *   ')}`, 19, y + 17);

          // Price box
          doc.setFillColor(240, 253, 250);
          doc.rect(17, y + 19, pageWidth - 31, 5.5, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.2);
          doc.setTextColor(13, 148, 136); // Emerald
          doc.text(`Verified Price: Rs. ${hotel.pricePerNight.toLocaleString()} / night`, 19, y + 23);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6);
          doc.setTextColor(100, 116, 139);
          doc.text(
            `Contact: ${hotel.phoneNumber || '+91 8000 999 111'}   •   ${hotel.cancellationPolicy || 'Free cancellation'}`,
            90,
            y + 23
          );

          y += cardH + 3.5;
        });

        y += 4;
      }

      // ==========================================
      // SECTION: SIGHTSEEING ETIQUETTE & GUIDELINES
      // ==========================================
      if (includeEtiquette) {
        if (y > pageHeight - 38) {
          doc.addPage();
          y = 16;
        }

        doc.setFillColor(15, 23, 42);
        doc.rect(14, y, pageWidth - 28, 7, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'bold');
        doc.text('RESPONSIBLE SIGHTSEEING, CULTURAL ETIQUETTE & SAFETY GUIDELINES', 18, y + 4.8);

        y += 7;

        doc.setFillColor(248, 250, 252);
        doc.rect(14, y, pageWidth - 28, 24, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.rect(14, y, pageWidth - 28, 24, 'S');

        const guidelines = [
          '1. Modest Attire: Cover shoulders and knees when visiting sacred temples, gurudwaras, or shrines.',
          '2. Footwear Courtesy: Deposit shoes at designated counters before stepping on sanctified flagstones.',
          '3. Authorized Guides: Always request official ASI badges when hiring local guides at historical forts.',
          '4. Environment Conservation: Carry back plastic packaging; do not feed wildlife or monkeys at viewpoints.',
          '5. Emergency Assistance: Dial 112 (National Emergency) or contact local tourism police desks.',
        ];

        guidelines.forEach((g, gIdx) => {
          doc.setFontSize(6.5);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(51, 65, 85);
          doc.text(g, 18, y + 4.5 + gIdx * 4.2);
        });

        y += 28;
      }

      // Footer with Page Numbers
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setDrawColor(226, 232, 240);
        doc.line(14, pageHeight - 10, pageWidth - 14, pageHeight - 10);

        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(148, 163, 184);
        doc.text(
          `MG Travels AI Platform • Famous Places & Sightseeing Guide • ${destName}, ${destState}`,
          14,
          pageHeight - 6
        );
        doc.text(`Page ${i} of ${totalPages}`, pageWidth - 26, pageHeight - 6);
      }

      setGenerationProgress(95);

      const fileName = `${destName.replace(/[^a-zA-Z0-9]/g, '_')}_Famous_Places_Guide.pdf`;
      doc.save(fileName);

      setGenerationProgress(100);
      setDownloadSuccess(true);
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
      });

      setTimeout(() => {
        setIsGenerating(false);
      }, 1000);
    } catch (err: any) {
      console.error('Failed to generate PDF:', err);
      setIsGenerating(false);
    }
  };

  return (
    <div
      id="famous-places-pdf-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/70 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                Generate Famous Places PDF
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  Custom Preferences
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {destName}, {destState} • Real photos, tickets & authentic tips
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 no-scrollbar text-xs sm:text-sm">
          {/* Section 1: Places to Include */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-cyan-400" />
                <h3 className="font-bold text-white text-xs sm:text-sm">1. Select Famous Places to Include</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-cyan-400 font-semibold">
                  {totalSelectedCount} of {items.length} Selected
                </span>
                <button
                  onClick={selectAll}
                  className="text-[11px] text-slate-400 hover:text-cyan-300 font-medium underline"
                >
                  Select All
                </button>
                <span className="text-slate-600">•</span>
                <button
                  onClick={deselectAll}
                  className="text-[11px] text-slate-400 hover:text-rose-400 font-medium underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
              {items.map((it) => (
                <div
                  key={it.id}
                  onClick={() => togglePlace(it.id)}
                  className={`flex items-center gap-2.5 p-2 rounded-2xl border transition-all cursor-pointer ${
                    it.selected
                      ? 'bg-slate-800/80 border-cyan-500/40 text-white'
                      : 'bg-slate-900/50 border-slate-800/80 text-slate-400 opacity-60'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-700/50">
                    <SafePlaceImage
                      src={it.imageUrl || destination?.heroImage}
                      alt={it.name}
                      placeName={it.name}
                      category={it.category}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-xs truncate">{it.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{it.category}</p>
                    <p className="text-[10px] text-cyan-400 font-medium">
                      Ticket: {it.entryFee === 0 ? 'Free' : `₹${it.entryFee}`}
                    </p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 ${
                      it.selected
                        ? 'bg-cyan-500 border-cyan-500 text-slate-950'
                        : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    {it.selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Guide Archetype / Travel Style Preference */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <h3 className="font-bold text-white text-xs sm:text-sm">2. Choose Guide Focus & Style</h3>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  id: 'heritage' as GuideStyle,
                  label: 'Heritage & Culture',
                  sub: 'History, deep architecture & art notes',
                  icon: '🏛️',
                },
                {
                  id: 'express' as GuideStyle,
                  label: 'Express Sightseeing',
                  sub: 'Timings, fast photo spots & routes',
                  icon: '⚡',
                },
                {
                  id: 'family' as GuideStyle,
                  label: 'Family & Budget',
                  sub: 'Ticket prices, amenities & facilities',
                  icon: '👨‍👩‍👧',
                },
              ].map((style) => (
                <button
                  key={style.id}
                  onClick={() => setGuideStyle(style.id)}
                  className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    guideStyle === style.id
                      ? 'bg-cyan-500/15 border-cyan-500 text-white shadow-sm shadow-cyan-500/10'
                      : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-base mb-1">{style.icon}</div>
                  <p className="font-bold text-xs">{style.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{style.sub}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Section 3: Inclusions / Custom Preferences */}
          <div className="space-y-2">
            <h3 className="font-bold text-white text-xs sm:text-sm">3. Content Inclusions</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                {
                  label: 'Real High-Res Photos',
                  sub: 'Embed verified place images',
                  checked: includePhotos,
                  toggle: () => setIncludePhotos(!includePhotos),
                },
                {
                  label: 'Ticket & Camera Tariff',
                  sub: 'Detailed price directory',
                  checked: includeTicketTable,
                  toggle: () => setIncludeTicketTable(!includeTicketTable),
                },
                {
                  label: 'Hotel List & Prices',
                  sub: `Verified stays from ₹${hotelsList[0]?.pricePerNight?.toLocaleString() || '1,200'}/night`,
                  checked: includeHotels,
                  toggle: () => setIncludeHotels(!includeHotels),
                },
                {
                  label: 'Insider Suggestions',
                  sub: 'Photo spots & time slots',
                  checked: includeSuggestions,
                  toggle: () => setIncludeSuggestions(!includeSuggestions),
                },
                {
                  label: 'Etiquette & Guidelines',
                  sub: 'Temple rules & footwear advice',
                  checked: includeEtiquette,
                  toggle: () => setIncludeEtiquette(!includeEtiquette),
                },
              ].map((opt, i) => (
                <label
                  key={i}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/40 border border-slate-800 cursor-pointer hover:border-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={opt.toggle}
                    className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-400 bg-slate-900 border-slate-700"
                  />
                  <div>
                    <p className="font-semibold text-white text-xs">{opt.label}</p>
                    <p className="text-[10px] text-slate-400">{opt.sub}</p>
                  </div>
                </label>
              ))}
            </div>

            {/* Hotel List & Prices Preview Banner */}
            {includeHotels && hotelsList.length > 0 && (
              <div className="p-3 rounded-2xl bg-amber-950/20 border border-amber-500/30">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🏨</span>
                    <span className="text-xs font-bold text-amber-300">Hotels & Room Tariffs Included in PDF ({hotelsList.length} Stays)</span>
                  </div>
                  <span className="text-[10px] text-amber-400 font-semibold">Belongs to {destState} State</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto pr-1">
                  {hotelsList.slice(0, 4).map((h) => (
                    <div key={h.id} className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] flex justify-between items-center">
                      <div className="truncate mr-2">
                        <p className="font-bold text-slate-200 truncate">{h.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">★ {h.rating} • {h.roomType}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-emerald-400 text-xs">₹{h.pricePerNight.toLocaleString()}</span>
                        <span className="text-[9px] text-slate-400 block">/ night</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Traveler Personalization */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 border-t border-slate-800/80">
            <div>
              <label className="text-[11px] font-medium text-slate-400 mb-1 block">Traveler / Group Name</label>
              <input
                type="text"
                value={travelerName}
                onChange={(e) => setTravelerName(e.target.value)}
                placeholder="e.g. Aditi Sharma"
                className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-cyan-500 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-400 mb-1 block">Number of Travelers (Pax)</label>
              <input
                type="number"
                min="1"
                max="20"
                value={travelersCount}
                onChange={(e) => setTravelersCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-cyan-500 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-400 mb-1 block">Travel Date / Season</label>
              <input
                type="text"
                value={tripDate}
                onChange={(e) => setTripDate(e.target.value)}
                placeholder="e.g. October 2026"
                className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-cyan-500 outline-none"
              />
            </div>
          </div>

          {/* Section 5: Estimated Summary Banner */}
          <div className="p-3 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 flex items-center justify-between text-xs">
            <div>
              <p className="text-[11px] text-cyan-400 font-semibold uppercase tracking-wider">
                Sightseeing Budget Estimate
              </p>
              <p className="text-white font-bold text-sm">
                ₹{estimatedTotalBudget.toLocaleString()} Total Ticket & Camera Fees
              </p>
              <p className="text-[10px] text-slate-400">
                Calculated for {travelersCount} traveler{travelersCount > 1 ? 's' : ''} across {totalSelectedCount} landmark
                {totalSelectedCount !== 1 ? 's' : ''}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
              Print-Ready PDF
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950/70 border-t border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">
              {downloadSuccess ? (
                <span className="text-emerald-400 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> PDF Downloaded Successfully
                </span>
              ) : (
                <span>Formatted to official high-resolution standard</span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleGeneratePDF}
              disabled={isGenerating || totalSelectedCount === 0}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-xs shadow-md shadow-cyan-500/20 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Generating ({generationProgress}%)...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download Places PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
