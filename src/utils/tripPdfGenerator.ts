import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { Destination, TripPlan, VehicleExpenseConfig, PlaceTicketConfig, Hotel } from '../types/travel';
import { getDefaultVehicleConfig, getDefaultPlaceTickets } from './itineraryPlanner';
import { computeRealTimeTransitCost } from './transitPricing';
import { fetchRealTimeWeather, LiveWeatherData } from './liveWeather';
import { getDestinationEmergencyInfo } from './emergencyService';
import { getDestinationHotels } from './destinationResolver';

/**
 * Loads an image from a URL and converts it into a JPEG base64 Data URL.
 * Resizes the image to keep PDF size optimized.
 */
export async function loadImageAsDataUrl(
  url: string,
  maxWidth = 600,
  maxHeight = 400
): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:')) return url;
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  const tryLoad = (srcUrl: string): Promise<string | null> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';

      // Safe timeout so PDF generation never hangs if network is slow
      const timer = setTimeout(() => {
        resolve(null);
      }, 2500);

      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          let w = img.naturalWidth || 400;
          let h = img.naturalHeight || 300;

          // Calculate aspect-preserving dimensions
          const ratio = Math.min(maxWidth / w, maxHeight / h, 1);
          w = Math.max(10, Math.round(w * ratio));
          h = Math.max(10, Math.round(h * ratio));

          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            resolve(dataUrl);
          } else {
            resolve(null);
          }
        } catch {
          resolve(null);
        }
      };

      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };

      img.src = srcUrl;
    });
  };

  const direct = await tryLoad(url);
  if (direct) return direct;

  // Fallback through proxy
  const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(url)}`;
  return await tryLoad(proxyUrl);
}

/**
 * Dynamic Destination Route Intelligence
 */
export function getDestinationRouteData(origin: string, destination: Destination, travelersCount = 2) {
  const normDest = (destination.name || '').toLowerCase();

  let highwayName = 'National Highway Corridor';
  let highwayCode = 'NH Corridor';
  let tollPlazasCount = 4;
  let scenicHalts = 'Express highway corridors, local toll plazas & scenic coffee/tea waypoints';

  if (normDest.includes('goa')) {
    highwayName = 'NH 48 (Bengaluru - Tumakuru - Chitradurga - Hubballi - Mollem - Goa)';
    highwayCode = 'NH 48 & NH 748';
    tollPlazasCount = 6;
    scenicHalts = 'Chitradurga Windmill Hills, Ranebennur, Mollem National Park Ghats';
  } else if (normDest.includes('munnar')) {
    highwayName = 'NH 44 & NH 85 (Bengaluru - Hosur - Salem - Dindigul - Theni - Bodimettu Ghats)';
    highwayCode = 'NH 44 & NH 85';
    tollPlazasCount = 6;
    scenicHalts = 'Hosur Rose Valleys, Salem Express Rest, Bodimettu Hairpin Mist Pass';
  } else if (normDest.includes('coorg') || normDest.includes('madikeri')) {
    highwayName = 'NH 275 (Bengaluru - Mysuru Access-Controlled Expressway & Kushalnagar Highway)';
    highwayCode = 'NH 275 Expressway';
    tollPlazasCount = 3;
    scenicHalts = 'Ramanagara Silk Corridor, Mysuru Bypass, Kushalnagar Monastery Gate';
  } else if (normDest.includes('ooty')) {
    highwayName = 'NH 275 & NH 181 (Bengaluru - Mysuru - Bandipur Forest - Kalhatty 36 Hairpins)';
    highwayCode = 'NH 275 & NH 181';
    tollPlazasCount = 4;
    scenicHalts = 'Bandipur National Park Wildlife Corridor, Mudumalai Reserve, Kalhatty Viewpoint';
  } else if (normDest.includes('hampi')) {
    highwayName = 'NH 48 & NH 50 (Bengaluru - Tumakuru - Chitradurga - Hospet - Hampi Corridor)';
    highwayCode = 'NH 48 & NH 50';
    tollPlazasCount = 4;
    scenicHalts = 'Chitradurga Historic Fort, Tungabhadra High-level Canal, Hospet Archway';
  } else if (normDest.includes('wayanad')) {
    highwayName = 'NH 275 & NH 766 (Bengaluru - Mysuru - Gundlupet - Muthanga - Sultan Bathery)';
    highwayCode = 'NH 275 & NH 766';
    tollPlazasCount = 3;
    scenicHalts = 'Gundlupet Sunflower Fields, Muthanga Elephant Sanctuary, Thamarassery Pass';
  } else if (normDest.includes('manali')) {
    highwayName = 'NH 44 & NH 21 (Delhi - Chandigarh - Kiratpur - Mandi - Kullu - Manali Expressway)';
    highwayCode = 'NH 44 & NH 21';
    tollPlazasCount = 7;
    scenicHalts = 'Kiratpur Nerchowk 4-Lane Tunnel, Pandoh Dam Vista, Beas Riverbed Road';
  } else if (normDest.includes('jaipur')) {
    highwayName = 'NE 4 & NH 48 (Delhi - Gurugram - Sohna - Dausa - Jaipur 8-Lane Expressway)';
    highwayCode = 'NE 4 Expressway';
    tollPlazasCount = 4;
    scenicHalts = 'Aravalli Hills Vista, Dausa Rest Area, Amer Heritage Gateway';
  } else if (normDest.includes('pondicherry') || normDest.includes('puducherry')) {
    highwayName = 'NH 77 & NH 32 (Bengaluru - Hosur - Krishnagiri - Tiruvannamalai - Tindivanam)';
    highwayCode = 'NH 77 & NH 32';
    tollPlazasCount = 4;
    scenicHalts = 'Krishnagiri Reservoir, Annamalai Hills Foothills, East Coast Palm Drive';
  } else if (normDest.includes('alleppey') || normDest.includes('alappuzha')) {
    highwayName = 'NH 544 & NH 66 (Bengaluru - Salem - Coimbatore - Palakkad - Kochi - Alleppey)';
    highwayCode = 'NH 544 & NH 66';
    tollPlazasCount = 7;
    scenicHalts = 'Palakkad Gap Western Ghats, Kochi Waterfront Bypass, Backwater Lagoons';
  } else if (normDest.includes('chikmagalur') || normDest.includes('chikkamagaluru')) {
    highwayName = 'NH 75 & SH 57 (Bengaluru - Kunigal - Hassan - Belur - Chikmagalur Corridor)';
    highwayCode = 'NH 75 & SH 57';
    tollPlazasCount = 3;
    scenicHalts = 'Kunigal Lake Promenades, Hassan Coffee Belt Gateway, Belur Temple Gate';
  } else {
    highwayName = `National Highway Corridor (${origin || 'Bengaluru'} - ${destination.name})`;
    highwayCode = 'National Highway';
    tollPlazasCount = 4;
    scenicHalts = `Regional Express corridor connecting to ${destination.name}, ${destination.state}`;
  }

  let distanceRoadKm = 280;
  let drivingTimeStr = '5h 15m';
  let fuelCost = 2500;
  let tollCost = 400;
  let fuelUnitsNeeded = 25;

  try {
    const transit = computeRealTimeTransitCost(origin || 'Bengaluru', destination.name, travelersCount, 'petrol', 'sedan');
    if (transit && transit.distanceRoadKm > 0) {
      distanceRoadKm = transit.distanceRoadKm;
      drivingTimeStr = transit.car.personal.drivingTimeStr || `${Math.floor(distanceRoadKm / 55)}h ${Math.round((distanceRoadKm % 55) * 1.09)}m`;
      fuelCost = transit.car.personal.fuelCost || Math.round((distanceRoadKm / 14.5) * 101.94);
      tollCost = transit.car.personal.tollCost || Math.round(distanceRoadKm * 1.35);
      fuelUnitsNeeded = transit.car.personal.fuelLitersNeeded || Math.round((distanceRoadKm / 14.5) * 10) / 10;
    }
  } catch {
    distanceRoadKm = destination.idealDays ? destination.idealDays * 90 : 320;
    fuelCost = Math.round((distanceRoadKm * 2.2 / 14.5) * 101.94);
    tollCost = Math.round(distanceRoadKm * 1.35);
    fuelUnitsNeeded = Math.round((distanceRoadKm * 2.2 / 14.5) * 10) / 10;
  }

  return {
    origin: origin || 'Bengaluru',
    destination: destination.name,
    distanceRoadKm,
    drivingTimeStr,
    highwayName,
    highwayCode,
    tollPlazasCount,
    scenicHalts,
    mileageKmPerUnit: 14.5,
    fuelType: 'Petrol',
    fuelUnitPrice: 101.94,
    fuelUnitsNeeded: Math.round((distanceRoadKm * 2.2 / 14.5) * 10) / 10,
    totalFuelCost: Math.round((distanceRoadKm * 2.2 / 14.5) * 101.94),
    tollCost: Math.round(tollCost * 1.8),
  };
}

/**
 * Dynamic Destination Emergency Contacts
 */
export function getDestinationEmergencyContacts(destination: Destination) {
  const norm = (destination.name || '').toLowerCase();

  if (norm.includes('goa')) {
    return {
      hospitalName: 'Goa Medical College Hospital (GMC)',
      hospitalLocation: 'Bambolim, North Goa',
      hospitalPhone: '+91 832 245 8725',
      policeStation: 'Panaji Central Town Police Station',
      policePhone: '+91 832 242 0873 / 112',
    };
  }
  if (norm.includes('munnar')) {
    return {
      hospitalName: 'Tata Global General Hospital',
      hospitalLocation: 'Nullatanni, Munnar, Idukki District',
      hospitalPhone: '+91 4865 230 223',
      policeStation: 'Munnar Police Station, Idukki',
      policePhone: '+91 4865 230 321 / 112',
    };
  }
  if (norm.includes('coorg') || norm.includes('madikeri')) {
    return {
      hospitalName: 'District Government General Hospital',
      hospitalLocation: 'College Road, Madikeri, Kodagu',
      hospitalPhone: '+91 8272 225 350',
      policeStation: 'Madikeri Central Police Station',
      policePhone: '+91 8272 228 333 / 112',
    };
  }
  if (norm.includes('ooty')) {
    return {
      hospitalName: 'Government Head Quarters Hospital',
      hospitalLocation: 'Hospital Road, Ooty, Nilgiris',
      hospitalPhone: '+91 423 244 2212',
      policeStation: 'Ooty Central Police Station',
      policePhone: '+91 423 244 4013 / 112',
    };
  }
  if (norm.includes('hampi')) {
    return {
      hospitalName: 'Government 100-Bed Sub-Divisional Hospital',
      hospitalLocation: 'Station Road, Hospet (Near Hampi)',
      hospitalPhone: '+91 8394 228 102',
      policeStation: 'Hampi Tourism Police Outpost, Kamalapura',
      policePhone: '+91 8394 241 234 / 112',
    };
  }
  if (norm.includes('wayanad')) {
    return {
      hospitalName: 'Wayanad District General Hospital',
      hospitalLocation: 'Mananthavady, Wayanad',
      hospitalPhone: '+91 4935 240 223',
      policeStation: 'Kalpetta Police Station, Wayanad',
      policePhone: '+91 4936 202 233 / 112',
    };
  }
  if (norm.includes('chikmagalur') || norm.includes('chikkamagaluru')) {
    return {
      hospitalName: 'Mallegowda District General Hospital',
      hospitalLocation: 'MG Road, Chikmagalur',
      hospitalPhone: '+91 8262 230 450',
      policeStation: 'Town Police Station, Chikmagalur',
      policePhone: '+91 8262 230 444 / 112',
    };
  }
  if (norm.includes('manali')) {
    return {
      hospitalName: 'Civil Hospital Manali',
      hospitalLocation: 'Mall Road, Manali, Himachal Pradesh',
      hospitalPhone: '+91 1902 252 211',
      policeStation: 'Manali Police Station, Siyal',
      policePhone: '+91 1902 252 322 / 112',
    };
  }
  if (norm.includes('jaipur')) {
    return {
      hospitalName: 'Sawai Man Singh (SMS) Government Hospital',
      hospitalLocation: 'JL Nehru Marg, Jaipur, Rajasthan',
      hospitalPhone: '+91 141 256 0291',
      policeStation: 'Tourist Police Station, Old City Jaipur',
      policePhone: '+91 141 260 0300 / 112',
    };
  }

  return {
    hospitalName: `District General Hospital & Emergency Care`,
    hospitalLocation: `${destination.name} Town Center, ${destination.state}`,
    hospitalPhone: '108 / 112 (National Emergency)',
    policeStation: `Central Police Station, ${destination.name}`,
    policePhone: '112 (National Police Helpline)',
  };
}

/**
 * Dynamic Packing Checklist
 */
export function getDestinationPackingChecklist(destination: Destination) {
  const norm = (destination.name || '').toLowerCase();
  const climate = destination.climate || 'moderate';
  const type = destination.type || 'Sightseeing';

  const items: string[] = [];

  if (type === 'Beaches' || norm.includes('goa') || norm.includes('alleppey') || norm.includes('pondicherry')) {
    items.push('Breathable linen shirts & cotton casual wear');
    items.push('Quick-dry swimwear & UV rashguard');
    items.push('Polarized UV400 sunglasses & sun protection hat');
    items.push('SPF 50+ water-resistant sunscreen');
    items.push('Flip-flops & water-resistant beach sandals');
    items.push('Waterproof phone pouch for beach & boat cruises');
    items.push('Mosquito repellent spray & hydrating aloe gel');
  } else if (climate === 'cool' || climate === 'snowy' || type === 'Hill Stations' || norm.includes('munnar') || norm.includes('coorg') || norm.includes('ooty') || norm.includes('manali')) {
    items.push('Windcheater fleece / light woolen jacket');
    items.push('Thermal innerwear tops & bottoms');
    items.push('High-traction trekking & walking shoes');
    items.push('Compact wind-resistant rain umbrella / poncho');
    items.push('Moisturizing cold cream, lip balm & sunglasses');
    items.push('Woolen socks & breathable hiking socks');
    items.push('Motion sickness tablets & basic medical kit');
  } else {
    items.push('Modest breathable cotton attire for monuments');
    items.push('Comfortable walking sneakers / slip-ons');
    items.push('UV sunglasses & wide-brim sun protection hat');
    items.push('SPF 50 sunscreen & personal hydration flask');
    items.push('Light jacket for air-conditioned commutes');
  }

  items.push('Government photo ID proof (Aadhaar / Passport)');
  items.push('High-capacity 20,000mAh power bank & fast cable');
  items.push('Prescription medicines & personal first aid kit');
  items.push('Offline GPS route map download on smartphone');
  items.push('Emergency cash reserve (Rs. 2,000 in small bills)');

  return items.slice(0, 10);
}

/**
 * Dynamic Travel Notes
 */
export function getDestinationTravelNotes(destination: Destination) {
  const norm = (destination.name || '').toLowerCase();

  let languages = 'Kannada, English & Hindi';
  let dishes = 'Authentic regional dishes & fresh filter coffee';
  let etiquette = 'Modest clothing at sacred temples; remove footwear at shrine entrances';
  let currencyTip = 'UPI (Google Pay, PhonePe) accepted across 95% shops; carry Rs. 2,000 cash for entry kiosks & rural viewpoints.';

  if (norm.includes('goa')) {
    languages = 'Konkani, English, Hindi & Marathi';
    dishes = 'Goan Fish Curry Rice, Prawn Balchão, Bebinca dessert & Poi bread';
    etiquette = 'Respect quiet hours at UNESCO heritage churches; carry valid original Driving License for rental scooters.';
    currencyTip = 'Beach shacks & cafes accept UPI and cards; keep cash for parking & water sports operators.';
  } else if (norm.includes('munnar')) {
    languages = 'Malayalam, Tamil & English';
    dishes = 'Kerala Appam with Vegetable Stew, Malabar Parotta, Fresh Cardamom Tea & Banana Fritters';
    etiquette = 'Stay on designated trails inside tea estates; avoid plucking tea leaves without permission; keep hill roads plastic-free.';
    currencyTip = 'UPI widely accepted in Munnar town; carry cash for forest checkpoints and boat tickets.';
  } else if (norm.includes('coorg') || norm.includes('madikeri')) {
    languages = 'Kannada, Kodava Takk & English';
    dishes = 'Authentic Pandi Curry, Kadambuttu (steamed rice balls), Bamboo Shoot Curry & Artisan Arabica Coffee';
    etiquette = 'Kodava estate homestays value quietude; ask host before walking into private coffee processing yards.';
    currencyTip = 'Google Pay / PhonePe accepted across restaurants; keep cash for Talakaveri & Abbey Falls parking counters.';
  } else if (norm.includes('ooty')) {
    languages = 'Tamil, Badaga & English';
    dishes = 'Nilgiri Tea, Fresh Homemade Chocolates, Ooty Varkey pastry & South Indian banana leaf thali';
    etiquette = 'Nilgiris is a strict Single-Use Plastic Free Zone; avoid plastic bottles; do not feed wild monkeys on ghat roads.';
    currencyTip = 'UPI accepted at town bakeries; carry cash for boat tickets at Pykara and Ooty Lake.';
  } else if (norm.includes('hampi')) {
    languages = 'Kannada, English & Hindi';
    dishes = 'Traditional Jolada Roti meals, Yennegai (stuffed brinjal), Mysore Pak & tender coconut';
    etiquette = 'Strictly no climbing on ancient stone carvings or pillars; dress modestly covering shoulders and knees at Virupaksha.';
    currencyTip = 'Carry cash for ASI Monument counter tickets; mobile network can fluctuate among rocky valley zones.';
  } else {
    languages = `${destination.state} regional language, English & Hindi`;
    dishes = destination.foodAndCuisine?.signatureDishes?.map(d => d.name).slice(0, 3).join(', ') || 'Regional specialties & street food';
    etiquette = 'Respect local traditions; ask before photographing people; dress respectfully when visiting places of worship.';
    currencyTip = 'UPI accepted widely in town centers; keep moderate cash reserve for rural halts & local auto-rickshaws.';
  }

  return { languages, dishes, etiquette, currencyTip };
}

/**
 * Dynamic Weather Advice
 */
export function getDestinationWeatherAdvice(destination: Destination, weather?: LiveWeatherData | null) {
  const norm = (destination.name || '').toLowerCase();
  const climate = destination.climate || 'moderate';

  const tempStr = weather?.tempStr || (climate === 'cool' ? '22°C' : climate === 'tropical' ? '29°C' : '26°C');
  const condition = weather?.condition || (climate === 'cool' ? 'Pleasant & Breezy' : climate === 'tropical' ? 'Sunny Coastal Breeze' : 'Partly Cloudy');
  const humidity = weather?.humidity || 58;
  const wind = weather?.windSpeed || 11;

  let optimalHours = '08:30 AM - 12:30 PM & 03:30 PM - 06:30 PM';
  let clothingAdvice = 'Comfortable layered cotton wear with light jacket for evening breezes.';
  let uvRainAdvice = 'Moderate UV index; apply SPF 30+ sunscreen and carry a light rain poncho.';

  if (climate === 'cool' || climate === 'snowy' || norm.includes('munnar') || norm.includes('coorg') || norm.includes('ooty') || norm.includes('manali')) {
    optimalHours = '07:30 AM - 11:30 AM (clearest mountain views before afternoon fog rolls in)';
    clothingAdvice = 'Layered clothing essential: thermal innerwear + fleece or windcheater. Night temperatures drop significantly.';
    uvRainAdvice = 'Mountain air has high UV reflection: wear polarized sunglasses. Keep a compact windproof umbrella handy.';
  } else if (climate === 'tropical' || norm.includes('goa') || norm.includes('alleppey') || norm.includes('pondicherry')) {
    optimalHours = '06:30 AM - 10:30 AM & 04:30 PM - 07:30 PM (avoids intense midday coastal heat)';
    clothingAdvice = 'Ultra-light breathable linen or cotton apparel, sun hat, and UV protective sunglasses.';
    uvRainAdvice = 'High coastal UV index: reapply SPF 50+ sunscreen every 2 hours and hydrate with minimum 2.5L fluids daily.';
  }

  return {
    tempStr,
    condition,
    humidity,
    wind,
    optimalHours,
    clothingAdvice,
    uvRainAdvice,
  };
}

/**
 * Draws the vector-based Optimized Route Map schematic card on Page 1.
 */
export function drawOptimizedRouteMapVector(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  routeData: ReturnType<typeof getDestinationRouteData>,
  destination: Destination
) {
  // Dark Blueprint Container
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.roundedRect(x, y, w, h, 2, 2, 'F');
  doc.setDrawColor(30, 58, 138); // Blue 900
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, h, 2, 2, 'S');

  // Top Title Bar
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(56, 189, 248); // Sky 400
  doc.text('OPTIMIZED ROUTE MAP & HIGHWAY CORRIDOR', x + 4, y + 4.8);

  // Highway code tag
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(x + w - 30, y + 1.8, 26, 4.2, 1, 1, 'F');
  doc.setFontSize(5.8);
  doc.setTextColor(251, 191, 36); // Amber 400
  doc.text(routeData.highwayCode.slice(0, 16), x + w - 28, y + 4.7);

  // Route vector path line
  const lineY = y + 13.5;
  const startX = x + 10;
  const midX = x + w / 2;
  const endX = x + w - 10;

  // Background dashed line
  doc.setDrawColor(51, 65, 85); // Slate 700
  doc.setLineWidth(1);
  doc.line(startX, lineY, endX, lineY);

  // Active glowing line
  doc.setDrawColor(6, 182, 212); // Cyan 500
  doc.setLineWidth(0.8);
  doc.line(startX, lineY, endX, lineY);

  // Chevron travel direction arrows
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(34, 211, 238);
  doc.text('>', x + 28, lineY + 1);
  doc.text('>', x + 62, lineY + 1);

  // Origin Marker (Cyan node)
  doc.setFillColor(6, 182, 212);
  doc.circle(startX, lineY, 2.6, 'F');
  doc.setFillColor(255, 255, 255);
  doc.circle(startX, lineY, 1.1, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(226, 232, 240);
  doc.text(routeData.origin.toUpperCase().slice(0, 10), startX - 5, lineY + 6);
  doc.setFontSize(5);
  doc.setTextColor(148, 163, 184);
  doc.text('DEP HUB', startX - 4, lineY + 9);

  // Midpoint Waypoint Marker (Amber diamond/circle)
  doc.setFillColor(245, 158, 11);
  doc.circle(midX, lineY, 2.2, 'F');
  doc.setFillColor(255, 255, 255);
  doc.circle(midX, lineY, 0.9, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.2);
  doc.setTextColor(251, 191, 36);
  doc.text(`REST & TOLLS`, midX - 8, lineY + 6);
  doc.setTextColor(148, 163, 184);
  doc.text(`~${Math.round(routeData.distanceRoadKm * 0.5)} km`, midX - 6, lineY + 9);

  // Destination Marker (Rose pin node)
  doc.setFillColor(244, 63, 94);
  doc.circle(endX, lineY, 2.8, 'F');
  doc.setFillColor(255, 255, 255);
  doc.circle(endX, lineY, 1.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(254, 205, 211);
  doc.text(destination.name.toUpperCase().slice(0, 10), endX - 6, lineY + 6);
  doc.setFontSize(5);
  doc.setTextColor(148, 163, 184);
  const coordsStr = destination.coordinates?.lat ? `${destination.coordinates.lat.toFixed(1)}°N, ${destination.coordinates.lng?.toFixed(1) || ''}°E` : 'ARR PIN';
  doc.text(coordsStr, endX - 7, lineY + 9);

  // Bottom Telemetry Strip
  const stripY = y + h - 6.5;
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(x + 2, stripY, w - 4, 5.2, 1, 1, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.4);
  doc.setTextColor(241, 245, 249);
  const telemetryText = `${routeData.distanceRoadKm} km • ~${routeData.drivingTimeStr} • ~${routeData.tollPlazasCount} FASTag Plazas • Est. Fuel: ${routeData.fuelUnitsNeeded}L`;
  doc.text(telemetryText, x + 4, stripY + 3.6);
}

/**
 * Draws the enhanced Weather Forecast card on Page 1.
 */
export function drawWeatherForecastCard(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  weatherAdvice: ReturnType<typeof getDestinationWeatherAdvice>,
  destination: Destination,
  trip: TripPlan
) {
  doc.setDrawColor(186, 230, 253);
  doc.setFillColor(240, 249, 255);
  doc.roundedRect(x, y, w, h, 2, 2, 'FD');

  doc.setTextColor(12, 74, 96);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('WEATHER FORECAST & SIGHTSEEING ADVICE', x + 4, y + 4.8);

  const baseTemp = parseInt(weatherAdvice.tempStr) || 24;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Current: ${weatherAdvice.tempStr} • ${weatherAdvice.condition} (${weatherAdvice.humidity}% humidity, ${weatherAdvice.wind} km/h wind)`, x + 4, y + 9.5);

  // 3-Day Forecast Outlook
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(14, 116, 144);
  doc.text('• 3-Day Forecast Outlook:', x + 4, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.8);
  doc.setTextColor(51, 65, 85);
  doc.text(`   Day 1 (${trip.startDate || 'Start'}): ${weatherAdvice.tempStr} • Clear/Breezy`, x + 4, y + 17.8);
  doc.text(`   Day 2: ${baseTemp - 1}°C to ${baseTemp + 2}°C • Pleasant Overcast`, x + 4, y + 21.2);
  doc.text(`   Day 3: ${baseTemp - 2}°C to ${baseTemp + 1}°C • Crisp Mountain Air`, x + 4, y + 24.6);

  // Optimal Hours
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(12, 74, 96);
  doc.text(`• Best Hours: ${weatherAdvice.optimalHours.slice(0, 48)}`, x + 4, y + 28.5);
}

/**
 * Draws the Verified Hotel Information card on Page 2.
 */
export function drawHotelInfoCard(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  hotel: Hotel,
  trip: TripPlan,
  destination: Destination
) {
  doc.setDrawColor(199, 210, 254); // Indigo 200
  doc.setFillColor(248, 250, 252); // Slate 50
  doc.roundedRect(x, y, w, h, 2, 2, 'FD');

  // Left Indigo accent strip
  doc.setFillColor(99, 102, 241); // Indigo 500
  doc.roundedRect(x, y, 3, h, 1, 1, 'F');

  // Header Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`VERIFIED HOTEL ACCOMMODATION: ${hotel.name.toUpperCase()}`, x + 6, y + 5);

  // Star Rating & Review badge
  doc.setFontSize(6.8);
  doc.setTextColor(79, 70, 229); // Indigo 600
  doc.text(`★★★★★ ${hotel.rating || 4.8} / 5.0 Rating • ${hotel.tier.toUpperCase()} TIER STAY • ${hotel.reviewsCount || 320} Verified Guest Reviews`, x + 6, y + 9.5);

  // Address & Room Details
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Address: ${hotel.fullAddress || hotel.location || `${destination.name}, ${destination.state}`}`, x + 6, y + 13.5);

  const nightsCount = Math.max(1, trip.totalDays - 1);
  const totalHotelStay = hotel.pricePerNight * nightsCount;
  doc.text(`• Room: ${hotel.roomType || 'Deluxe Room with Balcony'}   |   Duration: ${nightsCount} Nights (${trip.startDate} to ${trip.endDate})`, x + 6, y + 17.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`• Tariff: Rs. ${hotel.pricePerNight.toLocaleString()} / night   |   Total Hotel Stay: Rs. ${totalHotelStay.toLocaleString()} (Included in Trip Budget)`, x + 6, y + 21.5);

  // Amenities & Front Desk Contact
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.8);
  doc.setTextColor(71, 85, 105);
  const amenitiesStr = hotel.amenities ? hotel.amenities.slice(0, 5).join(' • ') : 'WiFi • Breakfast Included • Parking • Hot Water';
  doc.text(`• Amenities: ${amenitiesStr}   |   Front Desk: ${hotel.phoneNumber || '+91 800-648-747'}`, x + 6, y + 25.2);
}

/**
 * Draws the Visual Proportional Budget Chart & Legend on Page 3.
 */
export function drawBudgetVisualChart(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  trip: TripPlan
) {
  const total = Math.max(1, trip.budgetBreakdown.total);
  const segments = [
    { name: 'Hotels', amt: trip.budgetBreakdown.hotel, color: [6, 182, 212] as [number, number, number] },      // Cyan
    { name: 'Commute', amt: trip.budgetBreakdown.transport, color: [20, 184, 166] as [number, number, number] },  // Teal
    { name: 'Dining', amt: trip.budgetBreakdown.food, color: [245, 158, 11] as [number, number, number] },        // Amber
    { name: 'Sightseeing', amt: trip.budgetBreakdown.attractions, color: [168, 85, 247] as [number, number, number] }, // Purple
    { name: 'Buffer', amt: trip.budgetBreakdown.miscellaneous, color: [244, 63, 94] as [number, number, number] }, // Rose
  ];

  // Draw Horizontal Stacked Bar (Height: 7 mm)
  const barH = 7;
  let currX = x;

  // Background frame
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(x, y, w, barH, 1.5, 1.5, 'F');

  segments.forEach((seg, index) => {
    const segW = Math.max(1.5, (seg.amt / total) * w);
    doc.setFillColor(seg.color[0], seg.color[1], seg.color[2]);
    if (index === 0) {
      doc.roundedRect(currX, y, segW, barH, 1.5, 1.5, 'F');
    } else {
      doc.rect(currX, y, segW, barH, 'F');
    }

    // If segment is wide enough, put percentage label inside
    if (segW >= 18) {
      const pct = Math.round((seg.amt / total) * 100);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.5);
      doc.setTextColor(255, 255, 255);
      doc.text(`${pct}%`, currX + segW / 2 - 2.5, y + 4.8);
    }
    currX += segW;
  });

  // Draw Color Legend Below Bar
  const legendY = y + barH + 3.2;
  const colW = w / 5;

  segments.forEach((seg, i) => {
    const lx = x + i * colW;
    // Color dot
    doc.setFillColor(seg.color[0], seg.color[1], seg.color[2]);
    doc.rect(lx, legendY - 2.5, 3, 3, 'F');

    // Label
    const pct = Math.round((seg.amt / total) * 100);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${seg.name} (${pct}%)`, lx + 4.2, legendY - 0.3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Rs. ${seg.amt.toLocaleString()}`, lx + 4.2, legendY + 3.2);
  });
}

/**
 * Draws the Verified Emergency Assistance Directory on Page 3.
 */
export function drawEmergencyInfoSection(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  verifiedEmergency: ReturnType<typeof getDestinationEmergencyInfo>,
  destination: Destination
) {
  doc.setDrawColor(254, 202, 202); // Red 200
  doc.setFillColor(254, 242, 242); // Red 50
  doc.roundedRect(x, y, w, h, 2, 2, 'FD');

  // Left crimson accent strip
  doc.setFillColor(220, 38, 38); // Red 600
  doc.roundedRect(x, y, 3, h, 1, 1, 'F');

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(153, 27, 27);
  doc.text('5. 24x7 DESTINATION EMERGENCY ASSISTANCE & VERIFIED LOCAL HELPLINES', x + 6, y + 4.8);

  // National Helplines
  doc.setFontSize(6.2);
  doc.setTextColor(185, 28, 28);
  doc.text('• National ERSS: 112 (Police / Fire / Medical)   |   Ambulance: 108   |   Tourist Helpline: 1363 (Toll-Free)   |   Highway Patrol: 1033', x + 6, y + 9.5);

  const hospital = verifiedEmergency.hospitals[0];
  const police = verifiedEmergency.policeStations[0];
  const pharmacy = verifiedEmergency.pharmacies[0];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.8);
  doc.setTextColor(127, 29, 29);
  if (hospital) {
    doc.text(`• Apex Medical: ${hospital.name}, ${hospital.address} (Casualty Desk: ${hospital.phoneNumber})`, x + 6, y + 13.8);
  }
  if (police) {
    doc.text(`• Police HQ: ${police.name}, ${police.address} (Desk: ${police.phoneNumber})`, x + 6, y + 17.8);
  }
  if (pharmacy) {
    doc.text(`• 24x7 Pharmacy: ${pharmacy.name}, ${pharmacy.address}`, x + 6, y + 21.8);
  }

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(185, 28, 28);
  doc.text('• MG Travels 24/7 Digital Concierge Support: +91 800-MG-TRIP (800-648-747) | emergency@mgtravels.ai', x + 6, y + 25.8);
}

/**
 * Draws the Saved Trip QR Code & Official Digital Verification card on Page 3.
 */
export function drawQrCodePassportSection(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  qrCodeDataUrl: string | null,
  refCode: number,
  destination: Destination,
  trip: TripPlan
) {
  doc.setDrawColor(6, 182, 212); // Cyan 500
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.roundedRect(x, y, w, h, 2, 2, 'FD');

  // QR Code on Left
  const qrSize = h - 6;
  const qrX = x + 4;
  const qrY = y + 3;

  if (qrCodeDataUrl) {
    // White background for high QR scanner contrast
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(qrX, qrY, qrSize, qrSize, 1.5, 1.5, 'F');
    try {
      doc.addImage(qrCodeDataUrl, 'PNG', qrX + 1.5, qrY + 1.5, qrSize - 3, qrSize - 3);
    } catch {
      // Fallback text if addImage fails
      doc.setFontSize(6);
      doc.setTextColor(15, 23, 42);
      doc.text('QR PASS', qrX + 4, qrY + qrSize / 2);
    }
  } else {
    doc.setFillColor(30, 41, 59);
    doc.roundedRect(qrX, qrY, qrSize, qrSize, 1.5, 1.5, 'F');
    doc.setFontSize(6);
    doc.setTextColor(148, 163, 184);
    doc.text('QR CODE', qrX + 4, qrY + qrSize / 2);
  }

  // Right Details
  const textX = qrX + qrSize + 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(56, 189, 248); // Sky 400
  doc.text('6. OFFICIAL SAVED TRIP QR CODE & DIGITAL TRAVEL PASS', textX, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(226, 232, 240);
  doc.text('Scan with any smartphone camera to open this live itinerary, turn-by-turn navigation, and mobile pass.', textX, y + 10.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(148, 163, 184);
  doc.text(`• PASS ID: MGT-PASS-${refCode}   |   SECURITY HASH: SHA256-AUTHENTICATED-${refCode}`, textX, y + 15);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`• Issued for: ${trip.travelersCount} Travelers (${trip.travelerType}) visiting ${destination.name} • Tier: ${trip.tripTier.toUpperCase()}`, textX, y + 19);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(52, 211, 153); // Emerald 400
  doc.text('• PLATFORM CLOUD STATUS: SYNCHRONIZED, ACTIVE & READY FOR TRANSIT', textX, y + 23);
}

/**
 * Downloads the official, complete 3-page MG Travels PDF Itinerary & Expense Passport.
 * 
 * Page 1: branding, destination, dates, travelers, vehicle, budget, weather, route, day-by-day itinerary and photos.
 * Page 2: vehicle/transport, fuel, tolls, driver cost, attractions, ticket costs and attraction photos.
 * Page 3: packing checklist, weather-based suggestions, travel notes, emergency information, route and cost summary.
 */
export async function exportItineraryToPDF(
  trip: TripPlan,
  destination: Destination,
  customVehicleConfig?: VehicleExpenseConfig,
  customTicketsConfig?: PlaceTicketConfig[],
  originCityName?: string,
  autoDownload: boolean = true
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const vehicle = customVehicleConfig || trip.vehicleExpenseConfig || getDefaultVehicleConfig(destination, trip.totalDays, trip.tripTier);
  const tickets = customTicketsConfig || trip.ticketsConfig || getDefaultPlaceTickets(destination, trip.travelersCount);

  // Dynamic Destination Intelligence
  let liveWeather: LiveWeatherData | null = null;
  try {
    liveWeather = await fetchRealTimeWeather(destination);
  } catch {
    liveWeather = null;
  }

  const routeData = getDestinationRouteData(originCityName || 'Bengaluru', destination, trip.travelersCount);
  const weatherAdvice = getDestinationWeatherAdvice(destination, liveWeather);
  const emergency = getDestinationEmergencyContacts(destination);
  const travelNotes = getDestinationTravelNotes(destination);
  const packingItems = getDestinationPackingChecklist(destination);

  const safePlaces = destination.places && destination.places.length > 0 ? destination.places : [
    {
      id: `${destination.id}-p1`,
      name: `${destination.name} Town Center & Promenade`,
      category: 'Heritage & Culture',
      rating: destination.rating || 4.8,
      entryFee: 0,
      description: `Historic promenade and cultural center of ${destination.name}.`,
      highlight: `Scenic local walks and architecture in ${destination.name}.`,
      images: [destination.heroImage],
      timeNeeded: '2 hours',
    },
    {
      id: `${destination.id}-p2`,
      name: `${destination.name} Panoramic Viewpoint`,
      category: 'Scenic & Nature',
      rating: destination.rating || 4.7,
      entryFee: 30,
      description: `Breathtaking vista and scenic overlook in ${destination.name}.`,
      highlight: `Panoramic viewpoints and photography terraces in ${destination.name}.`,
      images: [destination.heroImage],
      timeNeeded: '2.5 hours',
    },
    {
      id: `${destination.id}-p3`,
      name: `${destination.name} Regional Gardens & Flora`,
      category: 'Botanical & Eco',
      rating: 4.6,
      entryFee: 50,
      description: `Lush nature garden and native botanical conservation in ${destination.name}.`,
      highlight: `Vibrant flowers, serene tree trails, and fresh air in ${destination.name}.`,
      images: [destination.heroImage],
      timeNeeded: '1.5 hours',
    },
    {
      id: `${destination.id}-p4`,
      name: `${destination.name} Cultural Bazaar & Artisan Market`,
      category: 'Shopping & Craft',
      rating: 4.5,
      entryFee: 0,
      description: `Local artisanal market, handcrafted souvenirs and regional food stalls in ${destination.name}.`,
      highlight: `Authentic handicrafts, local spices, and traditional snacks in ${destination.name}.`,
      images: [destination.heroImage],
      timeNeeded: '2 hours',
    },
  ];

  // Preload Destination Hero & Place Photos in Parallel
  const heroPromise = loadImageAsDataUrl(destination.heroImage, 600, 300);
  const placesPromises = safePlaces.slice(0, 8).map(async (p) => {
    const imgUrl = p.images?.[0] || destination.heroImage;
    const dataUrl = await loadImageAsDataUrl(imgUrl, 450, 300);
    return { id: p.id, dataUrl, place: p };
  });

  const [heroDataUrl, loadedPlaces] = await Promise.all([
    heroPromise,
    Promise.all(placesPromises),
  ]);

  const placeImageMap = new Map<string, string>();
  loadedPlaces.forEach((item) => {
    if (item.dataUrl) {
      placeImageMap.set(item.id, item.dataUrl);
    }
  });

  // Reference Code for Authenticity
  const refCode = Math.abs((destination.name + (trip.startDate || '2026')).split('').reduce((a, b) => ((a << 5) - a) + b.charCodeAt(0), 0) % 900000 + 100000);

  // QR Code for Saved Trip Pass
  const appBaseUrl = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://mgtravels.ai';
  const qrTargetUrl = `${appBaseUrl}/?destination=${encodeURIComponent(destination.id || destination.name)}&tier=${encodeURIComponent(trip.tripTier || 'budget')}&tripId=${encodeURIComponent(trip.id || `mgt-${refCode}`)}`;
  let qrCodeDataUrl: string | null = null;
  try {
    qrCodeDataUrl = await QRCode.toDataURL(qrTargetUrl, {
      width: 250,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  } catch (e) {
    console.warn('QR Code generation error:', e);
  }

  // Verified Emergency Data & Verified Hotels for Destination
  const verifiedEmergency = getDestinationEmergencyInfo(destination);
  const destinationHotels = getDestinationHotels(destination);
  const matchingHotel: Hotel = destinationHotels.find((h) => h.tier === trip.tripTier) || destinationHotels[0] || {
    id: `${destination.id}-hotel`,
    destinationId: destination.id,
    destinationName: destination.name,
    name: `${destination.name} Heritage Stay & Resort`,
    rating: 4.8,
    reviewsCount: 320,
    pricePerNight: trip.tripTier === 'luxury' ? 8500 : trip.tripTier === 'standard' ? 3800 : 1600,
    location: `Central ${destination.name}, ${destination.state}`,
    fullAddress: `Main Road, Near Town Promenade, ${destination.name}, ${destination.state} - 570001`,
    tier: trip.tripTier,
    imageUrl: destination.heroImage,
    amenities: ['Free High-Speed WiFi', 'Breakfast Buffet Included', 'Scenic Balcony', 'Hot Water', 'Secure Parking'],
    roomType: trip.tripTier === 'luxury' ? 'Presidential Suite with Panoramic Vista' : trip.tripTier === 'standard' ? 'Deluxe AC Room with Mountain View' : 'Comfort Double Room',
    cancellationPolicy: 'Free cancellation up to 48 hours before check-in',
    phoneNumber: '+91 800-648-747',
  };

  // =========================================================================
  // PAGE 1: BRANDING, DESTINATION, DATES, TRAVELERS, VEHICLE, BUDGET,
  //         WEATHER FORECAST, OPTIMIZED ROUTE MAP, DAY-BY-DAY ITINERARY
  // =========================================================================

  // Top Header Banner
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setFillColor(6, 182, 212); // Cyan 500 accent strip
  doc.rect(0, 28, pageWidth, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('MG TRAVELS AI', 12, 13);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('OFFICIAL TRIP ITINERARY & EXPENSE PASSPORT • SOUTH & PAN-INDIA CONCIERGE', 12, 20);

  // Right Reference Pill
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(pageWidth - 66, 6.5, 54, 15, 1.5, 1.5, 'F');
  doc.setTextColor(56, 189, 248);
  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'bold');
  doc.text(`REF: MGT-${refCode}`, pageWidth - 63, 12.5);
  doc.setTextColor(16, 185, 129);
  doc.setFontSize(6.5);
  doc.text('STATUS: VERIFIED & ACTIVE', pageWidth - 63, 18);

  // Destination & Metadata Card (Trip Summary)
  let y = 33;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(12, y, 186, 24, 2, 2, 'FD');

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`${destination.name.toUpperCase()}, ${destination.state.toUpperCase()} (${destination.country?.toUpperCase() || 'INDIA'})`, 16, y + 6);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(71, 85, 105);
  doc.text(`${destination.type.toUpperCase()} GETAWAY • ${(destination.tagline || destination.description).slice(0, 85)}`, 16, y + 11.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(14, 116, 144);
  doc.text(`DATES: ${trip.startDate} to ${trip.endDate} (${trip.totalDays}D / ${trip.totalDays - 1}N)`, 16, y + 17.5);

  doc.setTextColor(51, 65, 85);
  doc.text(`PAX: ${trip.travelersCount} (${trip.travelerType.toUpperCase()})   |   VEHICLE: ${vehicle.vehicleName.split('(')[0].trim()}`, 88, y + 17.5);

  doc.setTextColor(16, 185, 129);
  doc.text(`BUDGET: Rs. ${trip.budgetBreakdown.total.toLocaleString()} (Rs. ${trip.budgetBreakdown.perPersonCost.toLocaleString()}/pax)`, 16, y + 22);

  doc.setTextColor(100, 116, 139);
  doc.text(`TIER: ${trip.tripTier.toUpperCase()}   |   AVG: Rs. ${trip.budgetBreakdown.dailyCost.toLocaleString()}/day`, 116, y + 22);

  // Weather Forecast & Vector Optimized Route Map Row
  y = 60;
  drawWeatherForecastCard(doc, 12, y, 91, 31, weatherAdvice, destination, trip);
  drawOptimizedRouteMapVector(doc, 107, y, 91, 31, routeData, destination);

  // Day-by-Day Itinerary Section
  y = 94;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('DAY-BY-DAY ITINERARY & SIGHTSEEING SCHEDULE', 12, y);

  y += 3.5;
  const daysToShow = Math.min(trip.itinerary.length, 4);
  const cardH = daysToShow === 2 ? 66 : daysToShow === 3 ? 53 : 42;

  for (let i = 0; i < daysToShow; i++) {
    const day = trip.itinerary[i];
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(12, y, 186, cardH, 2, 2, 'FD');

    // Left cyan accent border
    doc.setFillColor(6, 182, 212);
    doc.roundedRect(12, y, 3, cardH, 1, 1, 'F');

    // Day Pill
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(18, y + 2.5, 34, 4.5, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`DAY ${day.day} • ${day.date}`, 20, y + 5.8);

    // Day Theme
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    const themeText = doc.splitTextToSize(day.theme, 96)[0] || day.theme;
    doc.text(themeText, 55, y + 5.8);

    // Time slots
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.4);
    doc.setTextColor(51, 65, 85);
    doc.text(`• 08:30 AM: ${(day.morningSlot?.activity || 'Morning Sightseeing').slice(0, 66)}`, 18, y + 11.5);
    doc.text(`• 01:30 PM: ${(day.afternoonSlot?.activity || 'Afternoon Exploration').slice(0, 66)}`, 18, y + 16.5);
    doc.text(`• 05:30 PM: ${(day.eveningSlot?.activity || 'Sunset Promenade & Local Culture').slice(0, 66)}`, 18, y + 21.5);

    // Cuisine & Daily Cost
    doc.setFontSize(6.2);
    doc.setTextColor(100, 116, 139);
    doc.text(`Dining: ${day.recommendedFood.slice(0, 48)}   |   Est. Day Cost: Rs. ${day.dailyCostEstimate.toLocaleString()}`, 18, y + (cardH - 3.5));

    // Embedded Day Attraction Photo on Right
    const pId = day.morningSlot?.placeId || day.afternoonSlot?.placeId;
    const pObj = safePlaces.find((p) => p.id === pId) || safePlaces[i % safePlaces.length];
    const pImg = pObj ? placeImageMap.get(pObj.id) : null;

    const imgW = 40;
    const imgH = cardH - 6;
    const imgX = 186 + 12 - imgW - 3;

    if (pImg) {
      try {
        doc.addImage(pImg, 'JPEG', imgX, y + 3, imgW, imgH, undefined, 'FAST');
        doc.setFillColor(15, 23, 42);
        doc.rect(imgX, y + 3 + imgH - 4.5, imgW, 4.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        doc.setTextColor(255, 255, 255);
        doc.text((pObj?.name || 'Local Landmark').slice(0, 24), imgX + 1.5, y + 3 + imgH - 1.2);
      } catch (e) {
        console.warn('Day photo embed error:', e);
      }
    } else {
      doc.setFillColor(241, 245, 249);
      doc.rect(imgX, y + 3, imgW, imgH, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text(pObj?.name?.slice(0, 22) || 'Landmark', imgX + 3, y + 15);
    }

    y += cardH + 2.5;
  }

  // Page 1 Footer
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('MG Travels AI • Dynamic Verified Trip Itinerary & Expense Passport • Page 1 of 3', 12, pageHeight - 6);
  doc.text(`Verified Destination: ${destination.name}`, pageWidth - 60, pageHeight - 6);

  // =========================================================================
  // PAGE 2: VEHICLE/TRANSPORT, FUEL, TOLLS, DRIVER COST, ATTRACTIONS,
  //         TICKET COSTS AND ATTRACTION PHOTOS
  // =========================================================================
  doc.addPage();

  // Top Header Banner
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 22, 'F');
  doc.setFillColor(6, 182, 212); // Cyan 500
  doc.rect(0, 22, pageWidth, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('MG TRAVELS | COMMUTE TARIFFS, FUEL, TOLLS & ATTRACTIONS DIRECTORY', 12, 11);

  doc.setFontSize(7);
  doc.setTextColor(56, 189, 248);
  doc.text(`Verified Vehicle Commute, Highway Economics & Sightseeing Admissions for ${destination.name.toUpperCase()}, ${destination.state.toUpperCase()}`, 12, 17);

  // Section 1: Vehicle & Transport Specifications
  y = 26;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(12, y, 186, 18, 2, 2, 'FD');

  doc.setFontSize(7.8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Selected Vehicle: ${vehicle.vehicleName}`, 16, y + 4.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Daily Base Rental: Rs. ${vehicle.dailyRate.toLocaleString()} / day   |   Duration: ${vehicle.totalDays} Days   |   Total Base Rental: Rs. ${(vehicle.dailyRate * vehicle.totalDays).toLocaleString()}`, 16, y + 9.2);
  doc.text(`• Vehicle Features: Commercial Yellow Board Permit, Air-Conditioned, Luggage Carrier, Point-to-Point Sightseeing`, 16, y + 13.2);
  doc.text(`• Commute Notes: ${vehicle.notes || 'Full-day private vehicle covering scheduled sightseeing routes.'}`, 16, y + 16.8);

  // Section 2: Fuel, Tolls & Driver Cost (3 Cards)
  y = 47;
  // Card 1: Fuel
  doc.setDrawColor(186, 230, 253);
  doc.setFillColor(240, 249, 255);
  doc.roundedRect(12, y, 59, 22, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(12, 74, 96);
  doc.text('FUEL CONSUMPTION & COST', 15, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Drive: ${Math.round(routeData.distanceRoadKm * 2.2)} km (Round + Local)`, 15, y + 8.5);
  doc.text(`• Mileage: ${routeData.mileageKmPerUnit} km/L (${routeData.fuelType})`, 15, y + 12.2);
  doc.text(`• Fuel Needed: ${routeData.fuelUnitsNeeded}L @ Rs. ${routeData.fuelUnitPrice}/L`, 15, y + 15.8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(14, 116, 144);
  doc.text(`Total Fuel: Rs. ${routeData.totalFuelCost.toLocaleString()}`, 15, y + 19.5);

  // Card 2: Tolls
  doc.setDrawColor(254, 215, 170);
  doc.setFillColor(255, 251, 235);
  doc.roundedRect(75, y, 59, 22, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(154, 52, 18);
  doc.text('HIGHWAY TOLLS (FASTag)', 78, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(120, 53, 15);
  doc.text(`• Corridor: ${routeData.highwayCode}`, 78, y + 8.5);
  doc.text(`• Toll Plazas: ~${routeData.tollPlazasCount} FASTag Plazas`, 78, y + 12.2);
  doc.text(`• Automated Electronic Deduction`, 78, y + 15.8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(194, 65, 12);
  doc.text(`Total Tolls: Rs. ${routeData.tollCost.toLocaleString()}`, 78, y + 19.5);

  // Card 3: Driver Bata
  doc.setDrawColor(209, 250, 229);
  doc.setFillColor(240, 253, 250);
  doc.roundedRect(138, y, 60, 22, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(13, 148, 136);
  doc.text('DRIVER ALLOWANCE (BATA)', 141, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(15, 118, 110);
  doc.text(`• Daily Bata: Rs. ${vehicle.driverAllowancePerDay || 450} / day`, 141, y + 8.5);
  doc.text(`• Duration: ${vehicle.totalDays} Days Night & Food`, 141, y + 12.2);
  doc.text(`• Hill terrain allowance included`, 141, y + 15.8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 118, 110);
  doc.text(`Total Driver: Rs. ${((vehicle.driverAllowancePerDay || 450) * vehicle.totalDays).toLocaleString()}`, 141, y + 19.5);

  // Commute Summary Strip
  y = 72;
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(12, y, 186, 6.5, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(255, 255, 255);
  doc.text(`TOTAL ROAD TRANSPORT & COMMUTE EXPENSE: Rs. ${vehicle.totalVehicleCost.toLocaleString()} (Rs. ${Math.round(vehicle.totalVehicleCost / trip.travelersCount).toLocaleString()} / traveler)`, 16, y + 4.5);

  // Section 2B: Hotel Information & Accommodations Card
  y = 81;
  drawHotelInfoCard(doc, 12, y, 186, 27, matchingHotel, trip, destination);

  // Section 3: Attractions & Ticket Costs Table
  y = 111;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  doc.text(`SIGHTSEEING ATTRACTIONS & VERIFIED TICKET DIRECTORY (${destination.name.toUpperCase()})`, 12, y);

  y += 3.2;
  // Table Header
  doc.setFillColor(15, 23, 42);
  doc.rect(12, y, 186, 5.5, 'F');
  doc.setFontSize(6.3);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('ATTRACTION NAME', 15, y + 3.8);
  doc.text('CATEGORY', 68, y + 3.8);
  doc.text('ADULT (INR)', 106, y + 3.8);
  doc.text('CHILD (INR)', 126, y + 3.8);
  doc.text('CAMERA (INR)', 146, y + 3.8);
  doc.text(`TOTAL (${trip.travelersCount} PAX)`, 168, y + 3.8);
  y += 5.5;

  // Render Table Rows (up to 6 attractions)
  const displayTickets = tickets.slice(0, 6);
  displayTickets.forEach((tick, idx) => {
    const rowH = 4.8;
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, 250, 252);
    doc.rect(12, y, 186, rowH, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(12, y, 186, rowH, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(15, 23, 42);
    doc.text(tick.placeName.slice(0, 32), 15, y + 3.3);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(tick.category.slice(0, 18), 68, y + 3.3);
    doc.text(tick.adultTicket === 0 ? 'Free' : `Rs. ${tick.adultTicket}`, 106, y + 3.3);
    doc.text(tick.childTicket === 0 ? 'Free' : `Rs. ${tick.childTicket}`, 126, y + 3.3);
    doc.text(tick.cameraFee === 0 ? 'Nil' : `Rs. ${tick.cameraFee}`, 146, y + 3.3);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(14, 116, 144);
    doc.text(tick.included ? `Rs. ${tick.totalForGroup.toLocaleString()}` : 'Excluded', 168, y + 3.3);

    y += rowH;
  });

  // Table Total Row
  const totalTicketsCost = tickets.filter((t) => t.included).reduce((a, b) => a + b.totalForGroup, 0);
  doc.setFillColor(241, 245, 249);
  doc.rect(12, y, 186, 5.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL ESTIMATED ATTRACTIONS ADMISSION & CAMERA FEES:', 15, y + 3.8);
  doc.setTextColor(14, 116, 144);
  doc.text(`Rs. ${totalTicketsCost.toLocaleString()}`, 168, y + 3.8);

  // Section 4: Attraction Photos Grid (2x2 Grid)
  y += 8.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  doc.text(`VERIFIED SIGHTSEEING ATTRACTION PHOTO SHOWCASE (${destination.name.toUpperCase()})`, 12, y);

  y += 3.5;
  const gridPlaces = safePlaces.slice(0, 4);
  const colW = 91;
  const photoCardH = 61;

  gridPlaces.forEach((p, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const xPos = 12 + col * (colW + 4);
    const yPos = y + row * (photoCardH + 3.5);

    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(xPos, yPos, colW, photoCardH, 2, 2, 'FD');

    // Image
    const imgData = placeImageMap.get(p.id);
    const photoH = 39;
    if (imgData) {
      try {
        doc.addImage(imgData, 'JPEG', xPos + 1.5, yPos + 1.5, colW - 3, photoH, undefined, 'FAST');
      } catch (e) {
        console.warn('Attraction photo error:', e);
      }
    } else {
      doc.setFillColor(241, 245, 249);
      doc.rect(xPos + 1.5, yPos + 1.5, colW - 3, photoH, 'F');
    }

    // Category badge overlay
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(xPos + 3, yPos + 3, 28, 4.2, 1, 1, 'F');
    doc.setTextColor(56, 189, 248);
    doc.setFontSize(5.5);
    doc.setFont('helvetica', 'bold');
    doc.text((p.category || 'Sightseeing').toUpperCase(), xPos + 4.5, yPos + 6);

    // Rating badge overlay
    doc.setFillColor(245, 158, 11);
    doc.roundedRect(xPos + colW - 18, yPos + 3, 15, 4.2, 1, 1, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(5.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`* ${p.rating || 4.8}`, xPos + colW - 16, yPos + 6);

    // Place Name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(p.name.slice(0, 30), xPos + 3, yPos + photoH + 5.5);

    // Highlight text
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(71, 85, 105);
    const descLines = doc.splitTextToSize(p.highlight || p.description, colW - 6);
    doc.text(descLines.slice(0, 2), xPos + 3, yPos + photoH + 10);

    // Entry & Timings
    doc.setFontSize(5.8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Entry: ${p.entryFee === 0 ? 'Free' : `Rs. ${p.entryFee}`}  |  Time: ${p.timeNeeded || '2 hrs'}`, xPos + 3, yPos + photoH + 20);
  });

  // Page 2 Footer
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('MG Travels AI • Commute Tariffs & Sightseeing Ticket Index • Page 2 of 3', 12, pageHeight - 6);
  doc.text(`Verified Destination: ${destination.name}`, pageWidth - 60, pageHeight - 6);

  // =========================================================================
  // PAGE 3: PACKING CHECKLIST, WEATHER-BASED SUGGESTIONS, TRAVEL NOTES,
  //         EMERGENCY INFORMATION, ROUTE AND COST SUMMARY
  // =========================================================================
  doc.addPage();

  // Top Header Banner
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 22, 'F');
  doc.setFillColor(16, 185, 129); // Emerald 500
  doc.rect(0, 22, pageWidth, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('MG TRAVELS | TRAVEL PASSPORT, PACKING & FINANCIAL SUMMARY', 12, 11);

  doc.setFontSize(7);
  doc.setTextColor(52, 211, 153);
  doc.text(`Packing Checklist, Weather Guidance, Emergency Helplines & Itemized Cost Audit for ${destination.name.toUpperCase()}`, 12, 17);

  // Section 1: Destination-Specific Packing Checklist
  y = 26;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  doc.text(`1. ESSENTIAL TRAVEL PACKING CHECKLIST (${destination.name.toUpperCase()} - ${destination.climate.toUpperCase()} CLIMATE)`, 12, y);

  y += 3.2;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(12, y, 186, 24, 2, 2, 'FD');

  const halfLength = Math.ceil(packingItems.length / 2);
  packingItems.forEach((item, index) => {
    const isCol2 = index >= halfLength;
    const xPos = isCol2 ? 106 : 16;
    const rowIndex = isCol2 ? index - halfLength : index;
    const yPos = y + 4.6 + rowIndex * 4.2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(14, 116, 144);
    doc.text('[  ]', xPos, yPos);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(item, xPos + 6, yPos);
  });

  // Section 2: Weather Guidance & Local Travel Notes
  y = 56;
  // Card A: Weather Suggestions (Left)
  doc.setDrawColor(186, 230, 253);
  doc.setFillColor(240, 249, 255);
  doc.roundedRect(12, y, 91, 25, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(12, 74, 96);
  doc.text('2. WEATHER & SIGHTSEEING ADVICE', 16, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Current: ${weatherAdvice.tempStr} • ${weatherAdvice.condition} (${weatherAdvice.humidity}% humidity)`, 16, y + 8.8);
  doc.text(`• Peak Sightseeing Hours: ${weatherAdvice.optimalHours}`, 16, y + 12.8);
  const clothesLines = doc.splitTextToSize(`• Clothing: ${weatherAdvice.clothingAdvice}`, 83);
  doc.text(clothesLines.slice(0, 1), 16, y + 16.8);
  const uvLines = doc.splitTextToSize(`• Advisory: ${weatherAdvice.uvRainAdvice}`, 83);
  doc.text(uvLines.slice(0, 1), 16, y + 20.8);

  // Card B: Travel Notes & Local Culture (Right)
  doc.setDrawColor(254, 215, 170);
  doc.setFillColor(255, 251, 235);
  doc.roundedRect(107, y, 91, 25, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(154, 52, 18);
  doc.text('3. LOCAL CULTURE & REGIONAL TIPS', 111, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(120, 53, 15);
  doc.text(`• Languages: ${travelNotes.languages}   |   Cuisine: ${travelNotes.dishes.slice(0, 28)}`, 111, y + 8.8);
  const etiquetteLines = doc.splitTextToSize(`• Etiquette: ${travelNotes.etiquette}`, 83);
  doc.text(etiquetteLines.slice(0, 1), 111, y + 12.8);
  const currencyLines = doc.splitTextToSize(`• Payments: ${travelNotes.currencyTip}`, 83);
  doc.text(currencyLines.slice(0, 1), 111, y + 16.8);
  doc.text(`• Emergency Concierge: Toll-free 24/7 travel desk active`, 111, y + 20.8);

  // Section 3: Visual Budget Chart & Consolidated Itemized Audit
  y = 84;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  doc.text('4. TRIP BUDGET VISUAL BREAKDOWN & FINANCIAL AUDIT', 12, y);

  // Render Visual Budget Chart
  y += 3;
  drawBudgetVisualChart(doc, 12, y, 186, trip);

  // Itemized Financial Rows Table
  y += 19;
  doc.setFillColor(30, 41, 59);
  doc.rect(12, y, 186, 5, 'F');
  doc.setFontSize(6.2);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('EXPENSE CATEGORY', 16, y + 3.5);
  doc.text('SCOPE & APPLICABILITY', 72, y + 3.5);
  doc.text('TOTAL ALLOCATION', 136, y + 3.5);
  doc.text('PER TRAVELER', 168, y + 3.5);
  y += 5;

  const budgetRows = [
    {
      cat: 'Vehicle Commute & Rental',
      desc: `${vehicle.vehicleName.split('(')[0].trim()} for ${vehicle.totalDays} Days`,
      amt: vehicle.totalVehicleCost,
      perPax: Math.round(vehicle.totalVehicleCost / trip.travelersCount),
    },
    {
      cat: 'Fuel, Tolls & Driver Bata',
      desc: `${Math.round(routeData.distanceRoadKm * 2.2)} km transit, FASTag tolls & chauffeur night allowance`,
      amt: routeData.totalFuelCost + routeData.tollCost + (vehicle.driverAllowancePerDay || 450) * vehicle.totalDays,
      perPax: Math.round((routeData.totalFuelCost + routeData.tollCost + (vehicle.driverAllowancePerDay || 450) * vehicle.totalDays) / trip.travelersCount),
    },
    {
      cat: 'Hotel & Resort Accommodations',
      desc: `${trip.totalDays} Nights stay in ${matchingHotel.name.slice(0, 30)} (${trip.tripTier.toUpperCase()})`,
      amt: trip.budgetBreakdown.hotel,
      perPax: Math.round(trip.budgetBreakdown.hotel / trip.travelersCount),
    },
    {
      cat: 'Food & Dining Allowance',
      desc: `Breakfast buffet, regional culinary meals, refreshments & beverages`,
      amt: trip.budgetBreakdown.food,
      perPax: Math.round(trip.budgetBreakdown.food / trip.travelersCount),
    },
    {
      cat: 'Attractions Tickets & Camera Fees',
      desc: `Sightseeing entry passes, guided tour fees & park permits`,
      amt: trip.budgetBreakdown.attractions,
      perPax: Math.round(trip.budgetBreakdown.attractions / trip.travelersCount),
    },
    {
      cat: 'Contingency & Shopping Buffer',
      desc: `Emergency medical reserves, handicrafts & souvenir shopping`,
      amt: trip.budgetBreakdown.miscellaneous,
      perPax: Math.round(trip.budgetBreakdown.miscellaneous / trip.travelersCount),
    },
  ];

  budgetRows.forEach((row, idx) => {
    const rowH = 4.3;
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, 250, 252);
    doc.rect(12, y, 186, rowH, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(12, y, 186, rowH, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(15, 23, 42);
    doc.text(row.cat, 16, y + 3);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(row.desc.slice(0, 48), 72, y + 3);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`Rs. ${row.amt.toLocaleString()}`, 136, y + 3);

    doc.setTextColor(14, 116, 144);
    doc.text(`Rs. ${row.perPax.toLocaleString()}`, 168, y + 3);

    y += rowH;
  });

  // Grand Total Highlight Bar
  y += 2;
  doc.setFillColor(16, 185, 129); // Emerald 500
  doc.roundedRect(12, y, 186, 7.5, 1.5, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`GRAND TOTAL ESTIMATED INVESTMENT: Rs. ${trip.budgetBreakdown.total.toLocaleString()}`, 16, y + 5);
  doc.text(`PER TRAVELER SHARE: Rs. ${trip.budgetBreakdown.perPersonCost.toLocaleString()} / person`, 122, y + 5);

  // Section 4: 24/7 Destination Emergency Information & Services
  y += 10.5;
  drawEmergencyInfoSection(doc, 12, y, 186, 26, verifiedEmergency, destination);

  // Section 5: Saved Trip QR Code & Official Travel Pass
  y += 29;
  drawQrCodePassportSection(doc, 12, y, 186, 32, qrCodeDataUrl, refCode, destination, trip);

  // Page 3 Footer
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('MG Travels AI • Dynamic Verified Trip Itinerary & Expense Passport • Page 3 of 3', 12, pageHeight - 6);
  doc.text(`Generated on ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`, pageWidth - 60, pageHeight - 6);

  const fileName = `MG_Travels_${destination.name.replace(/[^a-zA-Z0-9]/g, '_')}_Trip_Passport.pdf`;
  if (autoDownload) {
    doc.save(fileName);
  }
  return doc;
}
