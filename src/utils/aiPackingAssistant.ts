import {
  PackingCategory,
  PackingAssistantItem,
  PackingPlanParams,
  TravelerType,
  TravelMode,
  ActivityTag,
  LuggageWeightSummary,
  WeatherConditionPreset,
} from '../types/packingAssistant';

export const WEATHER_PRESETS: WeatherConditionPreset[] = [
  {
    id: 'monsoon',
    label: 'Monsoon Storm (85% Rain)',
    temperature: 20,
    condition: 'Heavy Rain & Thunderstorms',
    rainProbability: 85,
    isRaining: true,
    uvIndex: 2,
    description: 'High precipitation, wet trails, slippery ghat roads',
    iconType: 'cloud-rain',
  },
  {
    id: 'chilly',
    label: 'Chilly Ghats & Fog (14°C)',
    temperature: 14,
    condition: 'Dense Fog & Cold Dew',
    rainProbability: 25,
    isRaining: false,
    uvIndex: 3,
    description: 'Cold mornings, high elevation mist, cool breezes',
    iconType: 'cloud-fog',
  },
  {
    id: 'sunny',
    label: 'Sunny & Pleasant (26°C)',
    temperature: 26,
    condition: 'Clear Skies & Light Breeze',
    rainProbability: 10,
    isRaining: false,
    uvIndex: 6,
    description: 'Ideal sightseeing weather with mild sunshine',
    iconType: 'sun',
  },
  {
    id: 'heatwave',
    label: 'Hot & Humid (35°C)',
    temperature: 35,
    condition: 'Scorching Sun & High UV',
    rainProbability: 5,
    isRaining: false,
    uvIndex: 10,
    description: 'Intense sunlight, rapid dehydration risk, coastal heat',
    iconType: 'sun',
  },
];

export const ACTIVITY_OPTIONS: { id: ActivityTag; label: string; icon: string }[] = [
  { id: 'trekking', label: 'Trekking & Hiking', icon: 'Mountain' },
  { id: 'temple_heritage', label: 'Temples & Heritage', icon: 'Landmark' },
  { id: 'beach_watersports', label: 'Beach & Watersports', icon: 'Waves' },
  { id: 'safari_wildlife', label: 'Wildlife Safari', icon: 'Compass' },
  { id: 'photography', label: 'Photography & Vlogging', icon: 'Camera' },
  { id: 'camping_bonfire', label: 'Camping & Bonfire', icon: 'Flame' },
  { id: 'food_cafes', label: 'Food & Cafe Crawl', icon: 'Utensils' },
  { id: 'nightlife', label: 'Nightlife & Lounges', icon: 'Sparkles' },
  { id: 'city_walks', label: 'City Sightseeing', icon: 'Footprints' },
];

export const TRAVELER_TYPES: { id: TravelerType; label: string; description: string }[] = [
  { id: 'solo', label: 'Solo Backpacker', description: 'Lightweight & agile setup' },
  { id: 'couple', label: 'Couple / Duo', description: 'Balanced comfort & style' },
  { id: 'family', label: 'Family with Kids', description: 'Extra first-aid, spares & essentials' },
  { id: 'friends', label: 'Group of Friends', description: 'Shared utility & entertainment' },
  { id: 'business', label: 'Workcation / Business', description: 'Work gear, electronics & smart casuals' },
  { id: 'adventure', label: 'Adventure Explorer', description: 'Rugged gear & survival items' },
];

export const TRAVEL_MODES: { id: TravelMode; label: string; maxWeightKg: number; tip: string }[] = [
  { id: 'flight', label: 'Flight (Domestic)', maxWeightKg: 15, tip: 'Strict 7kg cabin / 15kg check-in. Liquids under 100ml in cabin.' },
  { id: 'car', label: 'Self-Drive Car', maxWeightKg: 30, tip: 'Generous trunk capacity. Carry tire inflator & car phone mount.' },
  { id: 'bike', label: 'Motorcycle / Biking', maxWeightKg: 10, tip: 'Compact saddlebags only. Wear riding gear on road, pack waterproof liners.' },
  { id: 'train', label: 'Indian Railways', maxWeightKg: 18, tip: 'Comfortable luggage under berth. Keep chain & lock for night travel.' },
  { id: 'bus', label: 'Overnight AC Bus', maxWeightKg: 14, tip: 'Keep valuables & sweater in small daypack at your seat.' },
];

export const CATEGORY_METADATA: Record<
  PackingCategory,
  { label: string; icon: string; description: string; color: string }
> = {
  clothing: {
    label: 'Clothing',
    icon: 'Shirt',
    description: 'Layered outfits, weather-matched apparel & daily changes',
    color: 'from-blue-500/20 to-indigo-500/20 text-blue-300 border-blue-500/30',
  },
  footwear: {
    label: 'Footwear',
    icon: 'Footprints',
    description: 'Trekking boots, comfortable walking sneakers & water sandals',
    color: 'from-amber-500/20 to-orange-500/20 text-amber-300 border-amber-500/30',
  },
  rain_protection: {
    label: 'Rain Protection',
    icon: 'CloudRain',
    description: 'Windproof umbrella, ponchos, dry bags & waterproof covers',
    color: 'from-cyan-500/20 to-teal-500/20 text-cyan-300 border-cyan-500/30',
  },
  documents: {
    label: 'Documents',
    icon: 'FileText',
    description: 'Govt IDs, hotel vouchers, offline passes & emergency cash',
    color: 'from-purple-500/20 to-pink-500/20 text-purple-300 border-purple-500/30',
  },
  electronics: {
    label: 'Electronics',
    icon: 'Smartphone',
    description: 'High-speed power banks, universal chargers, cables & adapters',
    color: 'from-emerald-500/20 to-teal-500/20 text-emerald-300 border-emerald-500/30',
  },
  medicines_essentials: {
    label: 'Medicines & Essentials',
    icon: 'Pill',
    description: 'Ghat motion sickness tablets, first-aid, ORS & insect repellent',
    color: 'from-rose-500/20 to-red-500/20 text-rose-300 border-rose-500/30',
  },
  activity_specific: {
    label: 'Activity-Specific',
    icon: 'Sparkles',
    description: 'Gear customized for your selected adventure & cultural activities',
    color: 'from-violet-500/20 to-purple-500/20 text-violet-300 border-violet-500/30',
  },
};

/**
 * Generate a destination-specific packing checklist using:
 * - trip duration
 * - weather forecast (temp, rain probability, condition)
 * - activities
 * - traveler type
 * - travel mode
 */
export function generateSmartPackingList(params: PackingPlanParams): PackingAssistantItem[] {
  const {
    destination,
    durationDays,
    temperature,
    rainProbability,
    isRaining,
    uvIndex,
    travelerType,
    travelMode,
    activities,
  } = params;

  const destLower = destination.toLowerCase();
  const isHillStation =
    destLower.includes('coorg') ||
    destLower.includes('munnar') ||
    destLower.includes('ooty') ||
    destLower.includes('chikmagalur') ||
    destLower.includes('wayanad') ||
    destLower.includes('manali') ||
    destLower.includes('shimla') ||
    destLower.includes('darjeeling');

  const isBeach =
    destLower.includes('goa') ||
    destLower.includes('gokarna') ||
    destLower.includes('pondicherry') ||
    destLower.includes('alleppey') ||
    destLower.includes('varkala') ||
    destLower.includes('andaman');

  const isHeritage =
    destLower.includes('hampi') ||
    destLower.includes('mysore') ||
    destLower.includes('jaipur') ||
    destLower.includes('varanasi') ||
    destLower.includes('badami') ||
    destLower.includes('khajuraho');

  const items: PackingAssistantItem[] = [];

  // Helper to push items
  const addItem = (item: Omit<PackingAssistantItem, 'id'>) => {
    items.push({
      ...item,
      id: `pack-${items.length + 1}-${item.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
    });
  };

  // =========================================================================
  // 1. CLOTHING (Scaled by duration, weather, activities & traveler type)
  // =========================================================================
  const tShirtCount = Math.min(8, Math.max(2, durationDays + (durationDays > 4 ? 1 : 0)));
  const bottomsCount = Math.min(5, Math.max(2, Math.ceil(durationDays / 2)));
  const innerwearCount = durationDays + 1;
  const socksCount = Math.min(7, durationDays + (activities.includes('trekking') || isRaining ? 2 : 1));
  const nightwearCount = Math.min(3, Math.max(1, Math.ceil(durationDays / 3)));

  addItem({
    name: 'Breathable Cotton T-Shirts & Tops',
    category: 'clothing',
    quantity: tShirtCount,
    unit: 'pcs',
    essential: true,
    packed: false,
    weightGrams: tShirtCount * 160,
    reason: `Calculated for ${durationDays} days of daily travel changes`,
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Comfortable Trousers / Jeans / Trekking Pants',
    category: 'clothing',
    quantity: bottomsCount,
    unit: 'pairs',
    essential: true,
    packed: false,
    weightGrams: bottomsCount * 380,
    reason: `Calculated for a ${durationDays}-day itinerary`,
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Undergarments & Innerwear',
    category: 'clothing',
    quantity: innerwearCount,
    unit: 'sets',
    essential: true,
    packed: false,
    weightGrams: innerwearCount * 70,
    reason: `${durationDays} days + 1 spare set for emergencies`,
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Breathable Cotton & Hiking Socks',
    category: 'clothing',
    quantity: socksCount,
    unit: 'pairs',
    essential: true,
    packed: false,
    weightGrams: socksCount * 50,
    reason: activities.includes('trekking') || isRaining
      ? 'Extra moisture-wicking pairs included for wet trails and trekking'
      : `${durationDays} days rotation with spare`,
    isWeatherTriggered: isRaining || rainProbability > 40,
  });

  addItem({
    name: 'Comfortable Nightwear & Loungewear',
    category: 'clothing',
    quantity: nightwearCount,
    unit: 'sets',
    essential: true,
    packed: false,
    weightGrams: nightwearCount * 260,
    reason: 'Hotel & homestay night relaxation',
    isWeatherTriggered: false,
  });

  // Weather-dependent clothing
  if (temperature <= 18 || isHillStation) {
    addItem({
      name: 'Fleece Jacket / Windcheater Warm Layer',
      category: 'clothing',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 550,
      reason: `Triggered by ${temperature}°C cold weather / high altitude in ${destination}`,
      isWeatherTriggered: true,
    });

    if (temperature <= 14) {
      addItem({
        name: 'Thermal Innerwear Set (Top + Bottom)',
        category: 'clothing',
        quantity: 1,
        unit: 'set',
        essential: true,
        packed: false,
        weightGrams: 320,
        reason: `Triggered by cold ${temperature}°C mountain temperatures`,
        isWeatherTriggered: true,
      });
      addItem({
        name: 'Woolen Beanie & Warm Muffler',
        category: 'clothing',
        quantity: 1,
        unit: 'set',
        essential: false,
        packed: false,
        weightGrams: 140,
        reason: 'Protection against cold morning viewpoints and misty winds',
        isWeatherTriggered: true,
      });
    }
  } else if (temperature >= 30 || isBeach) {
    addItem({
      name: 'Lightweight Breathable Linen / Rayon Shirts',
      category: 'clothing',
      quantity: 2,
      unit: 'pcs',
      essential: false,
      packed: false,
      weightGrams: 280,
      reason: `Triggered by ${temperature}°C tropical warmth`,
      isWeatherTriggered: true,
    });
    addItem({
      name: 'UV Protection Sun Sleeves / Light Stole',
      category: 'clothing',
      quantity: 1,
      unit: 'pc',
      essential: false,
      packed: false,
      weightGrams: 80,
      reason: `Triggered by UV Index ${uvIndex} and sunny exposure`,
      isWeatherTriggered: true,
    });
  }

  // Temple / Modest attire
  if (activities.includes('temple_heritage') || isHeritage) {
    addItem({
      name: 'Modest Traditional Attire (Kurta / Shawl / Long Skirt)',
      category: 'clothing',
      quantity: 1,
      unit: 'set',
      essential: true,
      packed: false,
      weightGrams: 320,
      reason: `Mandatory dress-code for sacred temples and heritage shrines in ${destination}`,
      isWeatherTriggered: false,
    });
  }

  // Beach / Swimwear
  if (activities.includes('beach_watersports') || isBeach) {
    addItem({
      name: 'Quick-Dry Swimwear / Boardshorts',
      category: 'clothing',
      quantity: 2,
      unit: 'sets',
      essential: true,
      packed: false,
      weightGrams: 240,
      reason: 'For beach swimming, water sports & boat rides',
      isWeatherTriggered: false,
    });
  }

  // =========================================================================
  // 2. FOOTWEAR (Terrain, activities, travel mode)
  // =========================================================================
  addItem({
    name: 'Cushioned Walking Sneakers / Slip-ons',
    category: 'footwear',
    quantity: 1,
    unit: 'pair',
    essential: true,
    packed: false,
    weightGrams: 650,
    reason: 'Primary daily walking shoes for sightseeing and transit',
    isWeatherTriggered: false,
  });

  if (activities.includes('trekking') || isHillStation) {
    addItem({
      name: 'High-Traction Water-Resistant Trekking Shoes',
      category: 'footwear',
      quantity: 1,
      unit: 'pair',
      essential: true,
      packed: false,
      weightGrams: 900,
      reason: 'Essential for rocky trails, slippery slopes and peak climbs',
      isWeatherTriggered: false,
    });
  }

  if (activities.includes('beach_watersports') || isBeach) {
    addItem({
      name: 'Waterproof Beach Flip-Flops / Aqua Sandals',
      category: 'footwear',
      quantity: 1,
      unit: 'pair',
      essential: true,
      packed: false,
      weightGrams: 320,
      reason: 'Sand and water resistant footwear for shoreline walks',
      isWeatherTriggered: false,
    });
  } else {
    addItem({
      name: 'Casual Comfortable Sandals / Slides',
      category: 'footwear',
      quantity: 1,
      unit: 'pair',
      essential: false,
      packed: false,
      weightGrams: 300,
      reason: 'Easy slip-on for hotel rooms and casual evening dining',
      isWeatherTriggered: false,
    });
  }

  if (isRaining || rainProbability >= 45) {
    addItem({
      name: 'Waterproof Silicone Shoe Protectors',
      category: 'footwear',
      quantity: 1,
      unit: 'pair',
      essential: true,
      packed: false,
      weightGrams: 160,
      reason: `Triggered by ${rainProbability}% rain probability — keeps sneakers completely dry in puddles`,
      isWeatherTriggered: true,
    });
  }

  // =========================================================================
  // 3. RAIN PROTECTION (Dynamic based on weather forecast!)
  // =========================================================================
  if (isRaining || rainProbability >= 30) {
    addItem({
      name: 'Windproof Compact Travel Umbrella (Teflon Coated)',
      category: 'rain_protection',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 320,
      reason: `Triggered by ${rainProbability}% rain forecast in ${destination}`,
      isWeatherTriggered: true,
    });

    addItem({
      name: 'Heavy-Duty Waterproof Rain Poncho / Raincoat',
      category: 'rain_protection',
      quantity: travelerType === 'couple' ? 2 : travelerType === 'family' ? 3 : 1,
      unit: 'pcs',
      essential: true,
      packed: false,
      weightGrams: 220,
      reason: `Triggered by ${params.weatherCondition || 'Rain Alert'} — hands-free coverage during sightseeing`,
      isWeatherTriggered: true,
    });

    addItem({
      name: 'Waterproof Dry Bag (10L/20L)',
      category: 'rain_protection',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 180,
      reason: 'Protects cameras, power banks and identity documents from sudden downpours',
      isWeatherTriggered: true,
    });

    addItem({
      name: 'Touch-Sensitive Waterproof Phone Pouch with Lanyard',
      category: 'rain_protection',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 60,
      reason: 'Allows navigation and photography in heavy rainfall or waterfall mist',
      isWeatherTriggered: true,
    });

    addItem({
      name: 'Backpack Rain Cover (Elastic Water Fly)',
      category: 'rain_protection',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 90,
      reason: 'Keeps your main bag dry on open outdoor paths and bus transfers',
      isWeatherTriggered: true,
    });
  } else {
    // Low rain probability: Keep a compact backup
    addItem({
      name: 'Ultralight Emergency Pocket Umbrella / Poncho',
      category: 'rain_protection',
      quantity: 1,
      unit: 'pc',
      essential: false,
      packed: false,
      weightGrams: 150,
      reason: `Forecast shows mild rain (${rainProbability}%), kept as a lightweight backup`,
      isWeatherTriggered: false,
    });
  }

  // =========================================================================
  // 4. DOCUMENTS (Travel mode & booking verification)
  // =========================================================================
  addItem({
    name: 'Government Photo ID (Aadhaar / Passport / Voter ID)',
    category: 'documents',
    quantity: 1,
    unit: 'original',
    essential: true,
    packed: false,
    weightGrams: 40,
    reason: 'Mandatory for hotel check-ins, flight gates, and forest checkpoint entries',
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Printed & Offline Hotel / MG Travels E-Tickets',
    category: 'documents',
    quantity: 1,
    unit: 'set',
    essential: true,
    packed: false,
    weightGrams: 50,
    reason: 'Essential in remote ghat valleys where 4G/5G mobile signals drop',
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Emergency Cash Reserve (₹2,500 in ₹100 & ₹500 Notes)',
    category: 'documents',
    quantity: 1,
    unit: 'wallet',
    essential: true,
    packed: false,
    weightGrams: 60,
    reason: 'Rural viewpoints, entry toll booths & parking lots often have offline UPI scanners',
    isWeatherTriggered: false,
  });

  if (travelMode === 'car' || travelMode === 'bike') {
    addItem({
      name: 'Vehicle Documents (Original DL, RC, Insurance & PUC)',
      category: 'documents',
      quantity: 1,
      unit: 'pouch',
      essential: true,
      packed: false,
      weightGrams: 80,
      reason: `Mandatory for state highway and RTO border checkpoints while travelling by ${travelMode === 'car' ? 'Car' : 'Motorcycle'}`,
      isWeatherTriggered: false,
    });
  }

  if (travelMode === 'flight') {
    addItem({
      name: 'Digital Boarding Passes & Web Check-in QR Codes',
      category: 'documents',
      quantity: 1,
      unit: 'pouch',
      essential: true,
      packed: false,
      weightGrams: 20,
      reason: 'Download offline on smartphone or print for DigiYatra airport express entry',
      isWeatherTriggered: false,
    });
  }

  // =========================================================================
  // 5. ELECTRONICS (Duration, travel mode, activities)
  // =========================================================================
  addItem({
    name: '20,000mAh High-Capacity Fast Power Bank',
    category: 'electronics',
    quantity: 1,
    unit: 'pc',
    essential: true,
    packed: false,
    weightGrams: 420,
    reason: 'Keeps GPS navigation, live trip HUD, and camera running all day (Flight cabin compliant <100Wh)',
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Multi-Port 65W Fast Wall Charger & Braided Cables',
    category: 'electronics',
    quantity: 2,
    unit: 'sets',
    essential: true,
    packed: false,
    weightGrams: 180,
    reason: 'Fast charging for phones, earbuds, and camera concurrently',
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Active Noise-Cancelling Earbuds / Headphones',
    category: 'electronics',
    quantity: 1,
    unit: 'pc',
    essential: false,
    packed: false,
    weightGrams: 90,
    reason: 'Comfort during flight, train, or road journeys',
    isWeatherTriggered: false,
  });

  if (travelMode === 'car') {
    addItem({
      name: 'Fast Dual Car Charger & Magnetic Dashboard Phone Mount',
      category: 'electronics',
      quantity: 1,
      unit: 'set',
      essential: true,
      packed: false,
      weightGrams: 160,
      reason: 'Required for safe hands-free navigation on winding ghat highways',
      isWeatherTriggered: false,
    });
  }

  if (activities.includes('photography')) {
    addItem({
      name: 'Camera / Action Cam (GoPro) + Spare Batteries + 128GB SD',
      category: 'electronics',
      quantity: 1,
      unit: 'kit',
      essential: true,
      packed: false,
      weightGrams: 750,
      reason: 'For capturing cinematic 4K landscapes and travel reels',
      isWeatherTriggered: false,
    });
  }

  if (travelerType === 'business') {
    addItem({
      name: 'Laptop, Slim Charger & Multiport USB-C Hub',
      category: 'electronics',
      quantity: 1,
      unit: 'kit',
      essential: true,
      packed: false,
      weightGrams: 1600,
      reason: 'Workcation productivity gear with surge protection',
      isWeatherTriggered: false,
    });
  }

  // =========================================================================
  // 6. MEDICINES & ESSENTIALS (Western Ghats, terrain, climate)
  // =========================================================================
  addItem({
    name: 'Motion Sickness Tablets (Avomine / Ondansetron)',
    category: 'medicines_essentials',
    quantity: 1,
    unit: 'strip',
    essential: true,
    packed: false,
    weightGrams: 30,
    reason: isHillStation
      ? `Vital for hairpin bends and twisting ghat curves in ${destination}`
      : 'Helpful for long winding highway journeys and bumpy roads',
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Paracetamol (Dolo 650) & Pain Relief Tablets',
    category: 'medicines_essentials',
    quantity: 1,
    unit: 'strip',
    essential: true,
    packed: false,
    weightGrams: 30,
    reason: 'Fever, headache, and altitude/fatigue relief',
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Electrolyte ORS Sachets (Electral / Enerzal)',
    category: 'medicines_essentials',
    quantity: Math.max(3, Math.ceil(durationDays * 1.5)),
    unit: 'sachets',
    essential: true,
    packed: false,
    weightGrams: 90,
    reason: temperature >= 28
      ? `Triggered by ${temperature}°C warm weather to prevent dehydration during outdoor walks`
      : 'Quick rehydration after trekking or long road travel',
    isWeatherTriggered: temperature >= 28,
  });

  addItem({
    name: 'Digestive Enzymes & Antacids (Gelusil / Pantocid)',
    category: 'medicines_essentials',
    quantity: 1,
    unit: 'strip',
    essential: true,
    packed: false,
    weightGrams: 25,
    reason: 'Protection against spicy regional curries and street food acidity',
    isWeatherTriggered: false,
  });

  addItem({
    name: 'Mosquito & Insect Repellent (Odomos Roll-on / Spray)',
    category: 'medicines_essentials',
    quantity: 1,
    unit: 'bottle',
    essential: true,
    packed: false,
    weightGrams: 120,
    reason: isHillStation || isRaining
      ? 'Damp forest vegetation and plantations have high insect and mosquito activity'
      : 'Evening protection during open-air dining and sightseeing',
    isWeatherTriggered: isRaining || rainProbability > 30,
  });

  addItem({
    name: 'First Aid Pouch (Band-aids, Antiseptic Cream, Cotton, Betadine)',
    category: 'medicines_essentials',
    quantity: 1,
    unit: 'kit',
    essential: true,
    packed: false,
    weightGrams: 140,
    reason: 'Immediate care for minor scrapes, blisters and cuts on outdoor trails',
    isWeatherTriggered: false,
  });

  addItem({
    name: 'High-Protection Sunscreen (SPF 50+ PA++++) & Lip Balm',
    category: 'medicines_essentials',
    quantity: 1,
    unit: 'tube',
    essential: true,
    packed: false,
    weightGrams: 150,
    reason: `UV Index of ${uvIndex} requires broad-spectrum defense against sunspots and sunburn`,
    isWeatherTriggered: uvIndex >= 5,
  });

  if (activities.includes('trekking') && isHillStation) {
    addItem({
      name: 'Leech Defense Kit (Pouch of Common Salt & Tobacco Powder)',
      category: 'medicines_essentials',
      quantity: 1,
      unit: 'pack',
      essential: true,
      packed: false,
      weightGrams: 100,
      reason: 'Essential natural deterrent against Western Ghats rainforest leeches during wet hikes',
      isWeatherTriggered: isRaining || rainProbability > 30,
    });
  }

  // =========================================================================
  // 7. ACTIVITY-SPECIFIC ITEMS (Derived directly from selected activities)
  // =========================================================================
  if (activities.includes('trekking')) {
    addItem({
      name: 'Adjustable Carbon/Alloy Trekking Pole',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pc',
      essential: false,
      packed: false,
      weightGrams: 280,
      reason: 'Reduces 30% knee stress on steep descents and gravel slopes',
      activitySource: 'trekking',
    });

    addItem({
      name: '1.5L Insulated Stainless Steel Water Flask',
      category: 'activity_specific',
      quantity: 1,
      unit: 'flask',
      essential: true,
      packed: false,
      weightGrams: 350,
      reason: 'Eco-friendly hydration on plastic-banned nature trails and viewpoints',
      activitySource: 'trekking',
    });

    addItem({
      name: 'High-Lumens LED Headlamp / Torch (Rechargeable)',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 120,
      reason: 'Hands-free navigation during dawn summit walks and unlit paths',
      activitySource: 'trekking',
    });
  }

  if (activities.includes('beach_watersports')) {
    addItem({
      name: 'Polarized UV400 Sunglasses with Strap',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pair',
      essential: true,
      packed: false,
      weightGrams: 70,
      reason: 'Eliminates water surface glare and shields eyes during sunny coastal tours',
      activitySource: 'beach_watersports',
    });

    addItem({
      name: 'Microfiber Quick-Dry Sand-Free Beach Towel',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 190,
      reason: 'Compact, ultra-absorbent, and dries 4x faster than standard cotton',
      activitySource: 'beach_watersports',
    });

    addItem({
      name: 'Soothing Aloe Vera After-Sun Gel',
      category: 'activity_specific',
      quantity: 1,
      unit: 'tube',
      essential: false,
      packed: false,
      weightGrams: 120,
      reason: 'Instantly cools and restores sun-exposed skin after ocean swimming',
      activitySource: 'beach_watersports',
    });
  }

  if (activities.includes('temple_heritage')) {
    addItem({
      name: 'Comfortable Cotton Slip-on Socks',
      category: 'activity_specific',
      quantity: 2,
      unit: 'pairs',
      essential: true,
      packed: false,
      weightGrams: 60,
      reason: 'Protects bare feet from scorching sun-heated stone courtyards where shoes are forbidden',
      activitySource: 'temple_heritage',
    });

    addItem({
      name: 'Cloth Shoe Carrying Bag',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pouch',
      essential: false,
      packed: false,
      weightGrams: 40,
      reason: 'Safely carry your own footwear at crowded temple counters to avoid lost shoes',
      activitySource: 'temple_heritage',
    });
  }

  if (activities.includes('safari_wildlife')) {
    addItem({
      name: 'Compact 8x42 or 10x42 Roof Prism Binoculars',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 580,
      reason: 'Clear viewing of elusive leopards, hornbills, and elephants from safari jeeps',
      activitySource: 'safari_wildlife',
    });

    addItem({
      name: 'Safari Dust Buff / Bandanna (Khaki / Olive)',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pc',
      essential: true,
      packed: false,
      weightGrams: 45,
      reason: 'Protects respiratory tract and face from dry dirt tracks churned by open safari jeeps',
      activitySource: 'safari_wildlife',
    });
  }

  if (activities.includes('photography')) {
    addItem({
      name: 'Lightweight Carbon-Fiber Travel Tripod / Gimbal',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pc',
      essential: false,
      packed: false,
      weightGrams: 850,
      reason: 'Stable long exposures for silky waterfalls and jitter-free walking reels',
      activitySource: 'photography',
    });

    addItem({
      name: 'Optical Lens Cleaning Kit & Blower',
      category: 'activity_specific',
      quantity: 1,
      unit: 'kit',
      essential: true,
      packed: false,
      weightGrams: 90,
      reason: 'Clears moisture, mist droplets and dust from lenses quickly',
      activitySource: 'photography',
    });
  }

  if (activities.includes('camping_bonfire')) {
    addItem({
      name: 'Multi-Tool Pocket Knife / Swiss Army Tool',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pc',
      essential: false,
      packed: false,
      weightGrams: 160,
      reason: 'Handy for camping gear adjustments, food slicing, and emergency cord cutting',
      activitySource: 'camping_bonfire',
    });

    addItem({
      name: 'Double-Walled Insulated Thermal Camp Mug',
      category: 'activity_specific',
      quantity: 1,
      unit: 'pc',
      essential: false,
      packed: false,
      weightGrams: 210,
      reason: 'Keeps mountain filter coffee or hot soup warm around nighttime bonfires',
      activitySource: 'camping_bonfire',
    });
  }

  return items;
}

/**
 * Compute luggage weight and compliance against travel mode limits
 */
export function computeLuggageWeightSummary(
  items: PackingAssistantItem[],
  travelMode: TravelMode
): LuggageWeightSummary {
  const modeConfig = TRAVEL_MODES.find((m) => m.id === travelMode) || TRAVEL_MODES[0];
  const limitKg = modeConfig.maxWeightKg;

  // Base suitcase / duffel bag tare weight: ~1.8 kg
  const baseBagWeightGrams = 1800;

  const totalItemGrams = items.reduce((sum, item) => sum + item.weightGrams, 0);
  const packedItemGrams = items
    .filter((item) => item.packed)
    .reduce((sum, item) => sum + item.weightGrams, 0);

  const totalKg = Number(((totalItemGrams + baseBagWeightGrams) / 1000).toFixed(1));
  const packedKg = Number(((packedItemGrams + baseBagWeightGrams) / 1000).toFixed(1));

  const isOverweight = totalKg > limitKg;
  const overweightAmountKg = Number(Math.max(0, totalKg - limitKg).toFixed(1));

  let luggageAdvice = '';
  if (travelMode === 'flight') {
    if (totalKg > 15) {
      luggageAdvice = `Exceeds domestic airline 15kg check-in baggage limit by ${overweightAmountKg}kg. Consider wearing heavy boots and jackets while boarding to save ~1.5kg.`;
    } else if (totalKg <= 7) {
      luggageAdvice = 'Within 7kg airline cabin luggage limit! You can travel light with just a cabin roller bag.';
    } else {
      luggageAdvice = 'Fits comfortably within standard 15kg domestic check-in allowance.';
    }
  } else if (travelMode === 'bike') {
    if (totalKg > 10) {
      luggageAdvice = `Over recommended 10kg motorcycle saddlebag weight by ${overweightAmountKg}kg. Trim heavy electronics and bulky shoes to maintain bike balance.`;
    } else {
      luggageAdvice = 'Optimal weight distribution for dual motorcycle saddlebags and tail pack.';
    }
  } else {
    luggageAdvice = `Well within standard ${modeConfig.label} vehicle luggage allowances.`;
  }

  return {
    totalKg,
    packedKg,
    limitKg,
    limitLabel: `${limitKg} kg (${modeConfig.label})`,
    isOverweight,
    cabinLimitKg: 7,
    checkinLimitKg: 15,
    overweightAmountKg,
    luggageAdvice,
  };
}
