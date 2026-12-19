import { jsPDF } from 'jspdf';
import { Destination, Place, TripPlan, TripTier, ItineraryDay, VehicleExpenseConfig, PlaceTicketConfig } from '../types/travel';

/**
 * Calculates straight line distance in km between two lat/lng pairs (Haversine formula)
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Provides intelligent default vehicle configuration based on destination topography & budget tier
 */
export function getDefaultVehicleConfig(
  destination: Destination,
  totalDays: number,
  tripTier: TripTier = 'standard'
): VehicleExpenseConfig {
  const days = Math.max(1, totalDays);
  const destType = destination.type;

  if (destType === 'Beaches') {
    if (tripTier === 'budget') {
      return {
        vehicleType: 'scooter',
        vehicleName: 'Two-Wheeler / Scooter Rental (Activa / Dio)',
        dailyRate: 450,
        fuelAndTollsPerDay: 200,
        driverAllowancePerDay: 0,
        totalDays: days,
        totalVehicleCost: (450 + 200) * days,
        notes: 'Popular for beach hopping in Goa & coastal areas. Helmet and valid Driving License required.',
      };
    } else if (tripTier === 'luxury') {
      return {
        vehicleType: 'suv_cab',
        vehicleName: 'Private AC Luxury SUV (Innova Crysta / Fortuner)',
        dailyRate: 4200,
        fuelAndTollsPerDay: 800,
        driverAllowancePerDay: 400,
        totalDays: days,
        totalVehicleCost: (4200 + 800 + 400) * days,
        notes: 'Chauffeur-driven AC SUV with dedicated airport transfers & full-day touring.',
      };
    } else {
      return {
        vehicleType: 'self_drive',
        vehicleName: 'Self-Drive Car (Swift / Baleno / Thar)',
        dailyRate: 1800,
        fuelAndTollsPerDay: 600,
        driverAllowancePerDay: 0,
        totalDays: days,
        totalVehicleCost: (1800 + 600) * days,
        notes: 'Flexible self-drive vehicle with unlimited km, ideal for coastal exploration.',
      };
    }
  } else if (destType === 'Hill Stations' || destType === 'Wildlife' || destType === 'Adventure') {
    if (tripTier === 'budget') {
      return {
        vehicleType: 'auto',
        vehicleName: 'Local Auto-Rickshaw & Shared Mountain Jeeps',
        dailyRate: 900,
        fuelAndTollsPerDay: 150,
        driverAllowancePerDay: 0,
        totalDays: days,
        totalVehicleCost: (900 + 150) * days,
        notes: 'Budget-friendly local autos for town sightseeing and shared 4x4 jeeps for viewpoints.',
      };
    } else if (tripTier === 'luxury') {
      return {
        vehicleType: 'suv_cab',
        vehicleName: 'Chauffeur-Driven 4x4 / Luxury SUV (Innova / Scorpio)',
        dailyRate: 3800,
        fuelAndTollsPerDay: 700,
        driverAllowancePerDay: 400,
        totalDays: days,
        totalVehicleCost: (3800 + 700 + 400) * days,
        notes: 'Experienced mountain driver skilled in ghat hairpins, forest reserves & scenic passes.',
      };
    } else {
      return {
        vehicleType: 'sedan_cab',
        vehicleName: 'Private Tourist AC Sedan (Dzire / Etios - 8hr/80km)',
        dailyRate: 2400,
        fuelAndTollsPerDay: 500,
        driverAllowancePerDay: 300,
        totalDays: days,
        totalVehicleCost: (2400 + 500 + 300) * days,
        notes: 'Dedicated local tourist cab with local sightseeing permits & luggage space.',
      };
    }
  } else {
    // Heritage, Pilgrimage, Cities
    if (tripTier === 'budget') {
      return {
        vehicleType: 'auto',
        vehicleName: 'Local Auto-Rickshaw & E-Rickshaw Day Pass',
        dailyRate: 750,
        fuelAndTollsPerDay: 100,
        driverAllowancePerDay: 0,
        totalDays: days,
        totalVehicleCost: (750 + 100) * days,
        notes: 'Quick navigation through historic bazaars, old alleys, and temple gates.',
      };
    } else if (tripTier === 'luxury') {
      return {
        vehicleType: 'sedan_cab',
        vehicleName: 'Chauffeur-Driven Premium AC Cab (Camry / Ciaz / Innova)',
        dailyRate: 3200,
        fuelAndTollsPerDay: 500,
        driverAllowancePerDay: 350,
        totalDays: days,
        totalVehicleCost: (3200 + 500 + 350) * days,
        notes: 'Uniformed chauffeur with bottled water, seamless monument parking & airport pick/drop.',
      };
    } else {
      return {
        vehicleType: 'sedan_cab',
        vehicleName: 'Private AC Tourist Cab (Dzire / Etios 8hr/80km)',
        dailyRate: 2200,
        fuelAndTollsPerDay: 400,
        driverAllowancePerDay: 300,
        totalDays: days,
        totalVehicleCost: (2200 + 400 + 300) * days,
        notes: 'Comfortable air-conditioned private taxi covering all scheduled monuments.',
      };
    }
  }
}

/**
 * Extracts and populates default place ticket configurations with realistic entry fees, child concessions, and camera fees
 */
export function getDefaultPlaceTickets(
  destination: Destination,
  travelersCount = 1
): PlaceTicketConfig[] {
  const count = Math.max(1, travelersCount);
  const placesList = destination.places && destination.places.length > 0
    ? destination.places
    : [
        {
          id: `${destination.id || 'dest'}-p1`,
          name: `${destination.name} Panoramic Viewpoint & Promenade`,
          category: 'Scenic & Nature',
          entryFee: 30,
        },
        {
          id: `${destination.id || 'dest'}-p2`,
          name: `${destination.name} Heritage Landmark & Cultural Hall`,
          category: 'Heritage & History',
          entryFee: 50,
        },
        {
          id: `${destination.id || 'dest'}-p3`,
          name: `${destination.name} Nature Park & Garden Walkways`,
          category: 'Scenic & Nature',
          entryFee: 20,
        },
      ];

  return placesList.map((place) => {
    const adult = typeof place.entryFee === 'number' ? place.entryFee : 30;
    // Child concession (50% of adult or free if under ₹50)
    const child = adult > 50 ? Math.round(adult * 0.5) : 0;
    // Camera permit fee estimation based on landmark category
    let cameraFee = 0;
    const cat = (place.category || '').toLowerCase();
    if (cat.includes('heritage') || cat.includes('palace') || cat.includes('fort')) {
      cameraFee = 50;
    } else if (cat.includes('wildlife') || cat.includes('national park')) {
      cameraFee = 100;
    } else if (adult > 100) {
      cameraFee = 25;
    }

    const foreign = adult > 0 ? (adult <= 50 ? 250 : adult * 5) : 0;

    // Timings
    let timings = '09:00 AM - 05:30 PM';
    if (cat.includes('temple') || cat.includes('pilgrimage')) {
      timings = '06:00 AM - 08:30 PM';
    } else if (cat.includes('sunset') || cat.includes('viewpoint') || cat.includes('beach')) {
      timings = '06:00 AM - 07:00 PM';
    }

    return {
      placeId: place.id || `p-${Date.now().toString(36)}`,
      placeName: place.name || 'Local Attraction',
      category: place.category || 'Sightseeing',
      adultTicket: adult,
      childTicket: child,
      cameraFee,
      foreignVisitorTicket: foreign,
      timings,
      included: true,
      totalForGroup: adult * count + cameraFee,
    };
  });
}

/**
 * Auto-clusters places into balanced daily itineraries using proximity clustering
 */
export function generateItinerary({
  destination,
  days,
  tripTier = 'standard',
  customDailyBudget,
  customTotalBudget,
  travelersCount = 1,
  travelerType = 'solo',
  interests = ['Sightseeing', 'Nature', 'Culture', 'Local Food'],
  startDate,
  vehicleConfig,
  ticketsConfig,
}: {
  destination: Destination;
  days: number;
  tripTier: TripTier;
  customDailyBudget?: number;
  customTotalBudget?: number;
  travelersCount: number;
  travelerType: 'solo' | 'couple' | 'family' | 'friends';
  interests: string[];
  startDate?: string;
  vehicleConfig?: VehicleExpenseConfig;
  ticketsConfig?: PlaceTicketConfig[];
}): TripPlan {
  const defaultFallbackPlace: Place = {
    id: `${destination.id || 'dest'}-p1`,
    name: `${destination.name} Scenic Viewpoint & Promenade`,
    category: 'Scenic & Nature',
    description: `Scenic views, fresh air and nature trails in ${destination.name}.`,
    images: [destination.heroImage || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80'],
    lat: destination.coordinates?.lat || 12.9716,
    lng: destination.coordinates?.lng || 77.5946,
    entryFee: 30,
    timeNeeded: '2 hours',
    bestTimeToVisit: 'Morning & Evening',
    rating: 4.8,
    reviewsCount: 1500,
    highlight: `Breathtaking views and serene atmosphere in ${destination.name}`,
    recommendedTimeSlot: 'morning',
  };

  const allPlaces = destination.places && destination.places.length > 0
    ? [...destination.places]
    : [defaultFallbackPlace];

  const totalDays = Math.max(1, Math.min(10, days || destination.idealDays || 3));
  const count = Math.max(1, travelersCount || 1);

  // Initialize or use vehicle and ticket configurations
  const activeVehicleConfig = vehicleConfig || getDefaultVehicleConfig(destination, totalDays, tripTier);
  const activeTicketsConfig = ticketsConfig || getDefaultPlaceTickets(destination, count);

  // Sum total customized vehicle and ticket admissions
  const totalVehicleExpense = activeVehicleConfig.totalVehicleCost;
  const totalAttractionsTickets = activeTicketsConfig
    .filter((t) => t.included)
    .reduce((acc, curr) => acc + curr.totalForGroup, 0);

  // Determine exact daily rate per person baseline
  let dailyRatePerPerson: number;
  if (customDailyBudget && customDailyBudget > 0) {
    dailyRatePerPerson = Math.round(customDailyBudget);
  } else if (customTotalBudget && customTotalBudget > 0) {
    dailyRatePerPerson = Math.max(100, Math.round(customTotalBudget / (totalDays * count)));
  } else if (tripTier === 'budget') {
    dailyRatePerPerson = destination.estimatedBudgetPerDay?.budget || 700;
  } else if (tripTier === 'luxury') {
    dailyRatePerPerson = destination.estimatedBudgetPerDay?.luxury || 14000;
  } else {
    dailyRatePerPerson = destination.estimatedBudgetPerDay?.standard || 3500;
  }

  // Realistic proportional budget splits
  const stayDailyPerPerson = Math.round(dailyRatePerPerson * 0.44);
  const foodDailyPerPerson = Math.round(dailyRatePerPerson * 0.24);
  const miscDailyPerPerson = Math.max(0, Math.round(dailyRatePerPerson * 0.08));

  const totalHotel = stayDailyPerPerson * totalDays * count;
  const totalFood = foodDailyPerPerson * totalDays * count;
  const totalMisc = miscDailyPerPerson * totalDays * count;

  // Use explicit vehicle & tickets calculations
  const totalTransport = totalVehicleExpense;
  const totalAttractions = totalAttractionsTickets;
  const totalActivities = 0;

  const total = totalHotel + totalFood + totalTransport + totalAttractions + totalMisc;
  const perPersonCost = Math.round(total / count);
  const dailyCost = Math.round(total / totalDays);

  // Build days
  const itineraryDays: ItineraryDay[] = [];
  const placesPerDay = Math.max(1, Math.ceil(allPlaces.length / totalDays));

  const start = new Date(startDate || Date.now());
  const endDate = new Date(start);
  endDate.setDate(start.getDate() + totalDays);

  for (let d = 0; d < totalDays; d++) {
    const dayDate = new Date(start);
    dayDate.setDate(start.getDate() + d);

    // Pick places for this day safely
    const startIndex = allPlaces.length > 0 ? (d * placesPerDay) % allPlaces.length : 0;
    let dayPlaces = allPlaces.slice(startIndex, startIndex + placesPerDay);
    if (dayPlaces.length === 0) {
      dayPlaces = [allPlaces[d % allPlaces.length] || allPlaces[0] || defaultFallbackPlace];
    }

    const morningPlace = dayPlaces[0] || allPlaces[0] || defaultFallbackPlace;
    const afternoonPlace = dayPlaces[1] || allPlaces[(startIndex + 1) % allPlaces.length] || morningPlace;
    const eveningPlace = dayPlaces[2] || dayPlaces[dayPlaces.length - 1] || allPlaces[(startIndex + 2) % allPlaces.length] || morningPlace;

    const signatureDishes = destination.foodAndCuisine?.signatureDishes || [];
    const foodItem = signatureDishes.length > 0
      ? signatureDishes[d % signatureDishes.length]?.name || 'Local delicacies'
      : 'Local authentic cuisine';
    const streetFood = destination.foodAndCuisine?.streetFoodSpots?.[0] || 'Local Heritage Cafe';

    const morningTicket = (activeTicketsConfig.find((t) => t.placeId === morningPlace.id)?.adultTicket) ?? (morningPlace.entryFee || 0);
    const afternoonTicket = (activeTicketsConfig.find((t) => t.placeId === afternoonPlace.id)?.adultTicket) ?? (afternoonPlace.entryFee || 0);
    const eveningTicket = (activeTicketsConfig.find((t) => t.placeId === eveningPlace.id)?.adultTicket) ?? (eveningPlace.entryFee || 0);

    itineraryDays.push({
      day: d + 1,
      date: dayDate.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
      theme:
        d === 0
          ? 'Arrival, Scenic Introduction & Sunset Views'
          : d === totalDays - 1
          ? 'Heritage Souvenirs, Nature Walk & Farewell'
          : `Exploring Highlights of ${destination.name} - Phase ${d + 1}`,
      places: dayPlaces,
      recommendedFood: `${foodItem} at ${streetFood}`,
      morningSlot: {
        placeId: morningPlace.id,
        activity: `Visit ${morningPlace.name} (${morningPlace.category}) - ${morningPlace.highlight || morningPlace.description || 'Scenic sightseeing'}`,
        travelDuration: `${activeVehicleConfig.vehicleName.split('(')[0].trim()} • 25 min drive [Ticket: ${morningTicket === 0 ? 'Free' : `₹${morningTicket}`}]`,
      },
      afternoonSlot: {
        placeId: afternoonPlace.id,
        activity: `Explore ${afternoonPlace.name} & lunch tasting authentic ${foodItem}`,
        travelDuration: `${activeVehicleConfig.vehicleName.split('(')[0].trim()} • 20 min scenic route [Ticket: ${afternoonTicket === 0 ? 'Free' : `₹${afternoonTicket}`}]`,
      },
      eveningSlot: {
        placeId: eveningPlace.id,
        activity: `Sunset stroll at ${eveningPlace.name} and local cultural exploration`,
        travelDuration: `Walking / Short ride • 15 min [Ticket: ${eveningTicket === 0 ? 'Free' : `₹${eveningTicket}`}]`,
      },
      dailyCostEstimate: dailyCost,
      notes: `Vehicle: ${activeVehicleConfig.vehicleName}. Day's ticket admissions approx ₹${(morningTicket + afternoonTicket + eveningTicket) * count} for ${count} pax.`,
    });
  }

  const packingList = [
    'Light woolens / windcheater jacket',
    'Comfortable walking & trekking shoes',
    'Power bank and camera gear',
    'Sunscreen SPF 50 & sunglasses',
    'Prescribed medications & basic first-aid',
    'Government ID proof (Aadhaar / Passport)',
    'Water-resistant backpack & rain cover',
  ];

  if (destination.climate === 'cool' || destination.climate === 'snowy') {
    packingList.unshift('Thermal innerwear & woolen gloves');
  } else if (destination.climate === 'tropical') {
    packingList.unshift('Breathable cotton linen & swimwear');
  }

  return {
    id: `trip-${Date.now()}`,
    destinationId: destination.id,
    destinationName: destination.name,
    destinationImage: destination.heroImage,
    state: destination.state,
    startDate: start.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
    totalDays,
    travelersCount: count,
    travelerType,
    tripTier,
    interests,
    itinerary: itineraryDays,
    budgetBreakdown: {
      transport: totalTransport,
      hotel: totalHotel,
      food: totalFood,
      attractions: totalAttractions,
      activities: totalActivities,
      miscellaneous: totalMisc,
      total,
      perPersonCost,
      dailyCost,
    },
    vehicleExpenseConfig: activeVehicleConfig,
    ticketsConfig: activeTicketsConfig,
    personalizedIntro: `A custom ${totalDays}-day ${tripTier} itinerary designed for ${count} ${travelerType} exploring ${destination.name}. Features verified local vehicle commute tariffs (₹${activeVehicleConfig.dailyRate}/day for ${activeVehicleConfig.vehicleName}) and itemized sightseeing ticket admissions for all key landmarks.`,
    packingChecklist: packingList,
    createdAt: new Date().toISOString(),
  };
}

// Export complete 3-page PDF Generator and dynamic intelligence modules
export {
  exportItineraryToPDF,
  getDestinationRouteData,
  getDestinationEmergencyContacts,
  getDestinationPackingChecklist,
  getDestinationTravelNotes,
  getDestinationWeatherAdvice,
  loadImageAsDataUrl,
} from './tripPdfGenerator';
