import {
  SavedTrip,
  SavedTripDestination,
  SavedTripDates,
  SavedTripBudget,
  SavedTripRoute,
  SavedTripSelectedPlace,
  PdfHistoryRecord,
  EditTripPayload,
} from '../types/savedTrip';
import { Destination, TripPlan, TripTier } from '../types/travel';
import { generateItinerary, getDefaultVehicleConfig, getDefaultPlaceTickets } from './itineraryPlanner';
import { safeStorage } from './safeStorage';

const LOCAL_STORAGE_PREFIX = 'mg_saved_trips_';

/**
 * Normalizes email for consistent multi-account lookup
 */
export function normalizeAccountKey(emailOrUsername?: string | null): string {
  if (!emailOrUsername || !emailOrUsername.trim()) {
    return 'muralimohans@gmail.com';
  }
  return emailOrUsername.trim().toLowerCase();
}

/**
 * Creates curated starter trips for a specific user account
 */
export function createSeedSavedTrips(userEmail: string): SavedTrip[] {
  const account = normalizeAccountKey(userEmail);
  const now = new Date().toISOString();

  return [
    {
      id: `trip-coorg-${account.replace(/[^a-z0-9]/g, '-')}-01`,
      userId: `usr-${account}`,
      userEmail: account,
      title: 'Coorg Mist & Coffee Trails Itinerary',
      destination: {
        id: 'coorg',
        name: 'Coorg (Kodagu)',
        state: 'Karnataka',
        country: 'India',
        heroImage: 'https://images.unsplash.com/photo-1596895111956-bf1cf0599ce5?auto=format&fit=crop&w=1200&q=80',
        coordinates: { lat: 12.3375, lng: 75.8069 },
        type: 'Hill Station & Plantations',
        rating: 4.8,
        description: 'Lush Scotland of India famous for coffee plantations, cascading waterfalls, and misty peaks.',
        idealDays: 4,
      },
      dates: {
        startDate: '2026-10-14',
        endDate: '2026-10-17',
        totalDays: 4,
        season: 'Post-Monsoon Autumn',
      },
      itinerary: [
        {
          day: 1,
          date: '2026-10-14',
          theme: 'Scenic Drive & Royal Sunset',
          places: [],
          recommendedFood: 'Coorg Pandi Curry with Kadambuttu',
          morningSlot: {
            placeId: 'bengaluru-drive',
            activity: 'Scenic expressway highway transit from Bengaluru with Channapatna crafts stop',
            travelDuration: '4h 30m',
          },
          afternoonSlot: {
            placeId: 'coffee-estate-checkin',
            activity: 'Check-in to private coffee plantation estate cottage and guided aroma walk',
            travelDuration: '2h',
          },
          eveningSlot: {
            placeId: 'rajas-seat',
            activity: "Sunset panoramic view over rolling mist valleys at Raja's Seat musical fountain",
            travelDuration: '2h',
          },
          dailyCostEstimate: 4200,
          notes: 'Carry light fleece cardigan for evening valley breeze.',
        },
        {
          day: 2,
          date: '2026-10-15',
          theme: 'Cascades & Tibetan Heritage',
          places: [],
          recommendedFood: 'Akki Roti with bamboo shoot curry & fresh filter coffee',
          morningSlot: {
            placeId: 'abbey-falls',
            activity: 'Trek through aromatic spice gardens to Abbey Falls suspension bridge view',
            travelDuration: '2h 30m',
          },
          afternoonSlot: {
            placeId: 'namdroling-monastery',
            activity: 'Explore Golden Temple at Bylakuppe Tibetan settlement and prayer halls',
            travelDuration: '3h',
          },
          eveningSlot: {
            placeId: 'madikeri-fort',
            activity: 'Stroll through 17th century Madikeri Fort, museum, and stone palace grounds',
            travelDuration: '2h',
          },
          dailyCostEstimate: 3800,
          notes: 'Monastery closes main hall prayers by 5:30 PM.',
        },
        {
          day: 3,
          date: '2026-10-16',
          theme: 'Wildlife & River Elephants',
          places: [],
          recommendedFood: 'Traditional Kodava thali with Noolputtu',
          morningSlot: {
            placeId: 'dubare-camp',
            activity: 'Cauvery river rafting and elephant interaction bath sessions at Dubare',
            travelDuration: '3h 30m',
          },
          afternoonSlot: {
            placeId: 'nisargadhama',
            activity: 'Bamboo groove suspension walkway, deer sanctuary, and river island picnic',
            travelDuration: '2h 30m',
          },
          eveningSlot: {
            placeId: 'plantation-campfire',
            activity: 'Campfire barbecue and coffee cupping session at homestay garden',
            travelDuration: '3h',
          },
          dailyCostEstimate: 4500,
          notes: 'Elephant bath sessions occur strictly between 8:30 AM - 10:30 AM.',
        },
        {
          day: 4,
          date: '2026-10-17',
          theme: 'Sacred Heights & Souvenirs',
          places: [],
          recommendedFood: 'Coorg honey tasting & artisanal homemade chocolates',
          morningSlot: {
            placeId: 'talakaveri',
            activity: 'Climb Brahmagiri hills pilgrimage viewpoint and birth fountain of River Cauvery',
            travelDuration: '3h',
          },
          afternoonSlot: {
            placeId: 'spice-market',
            activity: 'Local market shopping for estate black pepper, organic coffee beans & spices',
            travelDuration: '2h',
          },
          eveningSlot: {
            placeId: 'return-journey',
            activity: 'Express return journey towards Bengaluru with highway dining stop',
            travelDuration: '4h 30m',
          },
          dailyCostEstimate: 3200,
          notes: 'Store fresh spice packets in moisture-tight bags.',
        },
      ],
      budget: {
        total: 18400,
        perPersonCost: 9200,
        dailyCost: 4600,
        currency: '₹',
        tier: 'standard',
        breakdown: {
          transport: 5800,
          hotel: 6500,
          food: 3200,
          attractions: 1500,
          activities: 800,
          miscellaneous: 600,
        },
        vehicleExpense: {
          vehicleType: 'sedan_cab',
          vehicleName: 'Toyota Etios / Dzire AC Cab',
          dailyRate: 2200,
          fuelAndTollsPerDay: 850,
          driverAllowancePerDay: 400,
          totalDays: 4,
          totalVehicleCost: 13800,
          notes: 'Includes all inter-district tolls, Ghat section driving and parking charges',
        },
        ticketExpenses: [
          {
            placeId: 'abbey-falls',
            placeName: 'Abbey Falls',
            category: 'Waterfalls',
            adultTicket: 50,
            childTicket: 20,
            cameraFee: 50,
            included: true,
            totalForGroup: 150,
          },
          {
            placeId: 'rajas-seat',
            placeName: "Raja's Seat",
            category: 'Viewpoint',
            adultTicket: 25,
            childTicket: 10,
            cameraFee: 40,
            included: true,
            totalForGroup: 90,
          },
          {
            placeId: 'dubare-camp',
            placeName: 'Dubare Elephant Camp',
            category: 'Wildlife',
            adultTicket: 150,
            childTicket: 75,
            cameraFee: 100,
            included: true,
            totalForGroup: 400,
          },
        ],
      },
      route: {
        originCity: 'Bengaluru',
        destinationCity: 'Coorg (Kodagu)',
        totalDistanceKm: 248,
        estimatedDriveTime: '5h 15m',
        transitMode: 'Private AC Cab',
        routeSummary: 'Bengaluru-Mysuru Access Highway (NH275) → Hunsur Bypass → Kushalnagar → Madikeri',
        scenicStops: [
          'Channapatna Wooden Toy Village',
          'Ranganathittu Cauvery Riverbed',
          'Kushalnagar Tibetan Monastery Gate',
        ],
        waypoints: [
          { name: 'Bengaluru Central', lat: 12.9716, lng: 77.5946, stopType: 'waypoint', notes: 'Departure Point' },
          { name: 'Channapatna Craft Point', lat: 12.6518, lng: 77.2089, stopType: 'scenic_viewpoint', notes: 'Rest stop & souvenirs' },
          { name: 'Hunsur Bypass Cafe', lat: 12.3082, lng: 76.2917, stopType: 'dining_break', notes: 'Authentic filter coffee' },
          { name: 'Madikeri Town', lat: 12.4244, lng: 75.7382, stopType: 'cultural_stop', notes: 'Destination Arrival' },
        ],
      },
      selectedPlaces: [
        {
          id: 'abbey-falls',
          name: 'Abbey Falls',
          category: 'Waterfalls',
          ticketPrice: 50,
          cameraFee: 50,
          timings: '9:00 AM - 5:00 PM',
          rating: 4.6,
          image: 'https://images.unsplash.com/photo-1596895111956-bf1cf0599ce5?auto=format&fit=crop&w=600&q=80',
          included: true,
          visited: true,
          notes: 'Best visited before noon for bright sunlight on the falls',
          dayAssigned: 2,
        },
        {
          id: 'rajas-seat',
          name: "Raja's Seat",
          category: 'Viewpoint',
          ticketPrice: 25,
          cameraFee: 40,
          timings: '6:00 AM - 8:00 PM',
          rating: 4.7,
          image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80',
          included: true,
          visited: true,
          notes: 'Mesmerizing sunset valley vistas with musical fountain',
          dayAssigned: 1,
        },
        {
          id: 'dubare-camp',
          name: 'Dubare Elephant Camp',
          category: 'Wildlife',
          ticketPrice: 150,
          cameraFee: 100,
          timings: '8:30 AM - 12:00 PM',
          rating: 4.8,
          image: 'https://images.unsplash.com/photo-1557050543-4d5f4e07ef46?auto=format&fit=crop&w=600&q=80',
          included: true,
          visited: false,
          notes: 'Cross river via boat to reach the elephant training island',
          dayAssigned: 3,
        },
        {
          id: 'namdroling-monastery',
          name: 'Namdroling Golden Temple',
          category: 'Spiritual',
          ticketPrice: 0,
          cameraFee: 0,
          timings: '9:00 AM - 6:00 PM',
          rating: 4.9,
          image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=600&q=80',
          included: true,
          visited: false,
          notes: 'Vibrant gold leaf statues and peaceful chanting atmosphere',
          dayAssigned: 2,
        },
      ],
      pdfHistory: [
        {
          id: 'pdf-coorg-01',
          generatedAt: '2026-09-15T14:20:00.000Z',
          title: 'Coorg Mist Trails - Comprehensive 4-Day Plan',
          fileName: 'Coorg_Mist_Trails_4Day_Plan.pdf',
          pageCount: 5,
          format: 'A4',
          fileSizeBytes: 1845000,
          notes: 'High-res printable travel guide with emergency contacts and route map',
        },
        {
          id: 'pdf-coorg-02',
          generatedAt: '2026-09-17T09:15:00.000Z',
          title: 'Coorg Pocket Itinerary & Ticket Schedule',
          fileName: 'Coorg_Pocket_Tickets_Schedule.pdf',
          pageCount: 2,
          format: 'mobile_summary',
          fileSizeBytes: 420000,
          notes: 'Quick-reference boarding pass and attraction entry fee cheat sheet',
        },
      ],
      travelers: {
        count: 2,
        type: 'couple',
      },
      interests: ['Nature', 'Coffee Estates', 'Waterfalls', 'Heritage'],
      notes: 'Remember to book homestay bonfire dinner at least 4 hours in advance.',
      createdAt: '2026-09-15T14:00:00.000Z',
      updatedAt: now,
    },
    {
      id: `trip-ooty-${account.replace(/[^a-z0-9]/g, '-')}-02`,
      userId: `usr-${account}`,
      userEmail: account,
      title: 'Ooty & Nilgiri Heritage Railway Escape',
      destination: {
        id: 'ooty',
        name: 'Ooty (Udhagamandalam)',
        state: 'Tamil Nadu',
        country: 'India',
        heroImage: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1200&q=80',
        coordinates: { lat: 11.4102, lng: 76.695 },
        type: 'Queen of Hill Stations',
        rating: 4.7,
        description: 'Charming mountain town known for tea estates, eucalyptus forests, and UNESCO mountain railway.',
        idealDays: 4,
      },
      dates: {
        startDate: '2026-11-05',
        endDate: '2026-11-08',
        totalDays: 4,
        season: 'Pleasant Winter',
      },
      itinerary: [
        {
          day: 1,
          date: '2026-11-05',
          theme: 'Bandipur Forest Drive & Botanical Stroll',
          places: [],
          recommendedFood: 'Hot Nilgiri tea with warm Varkey pastries',
          morningSlot: {
            placeId: 'bandipur-route',
            activity: 'Drive through Bandipur Tiger Reserve forest corridor with wildlife spotting',
            travelDuration: '5h',
          },
          afternoonSlot: {
            placeId: 'ooty-botanical',
            activity: 'Explore 22-hectare Government Botanical Garden and 20-million-year-old fossil tree',
            travelDuration: '2h 30m',
          },
          eveningSlot: {
            placeId: 'ooty-lake',
            activity: 'Sunset pedal boating at Ooty Lake with eucalyptus lakeside pine stroll',
            travelDuration: '2h',
          },
          dailyCostEstimate: 4800,
          notes: 'Maintain speed limits in Bandipur wildlife zone.',
        },
        {
          day: 2,
          date: '2026-11-06',
          theme: 'UNESCO Toy Train & Coonoor Tea Gardens',
          places: [],
          recommendedFood: 'South Indian banana leaf meal with fresh curd',
          morningSlot: {
            placeId: 'toy-train',
            activity: 'Scenic ride aboard Nilgiri Mountain Toy Train crossing stone bridges & tunnels',
            travelDuration: '2h',
          },
          afternoonSlot: {
            placeId: 'sims-park',
            activity: "Explore Sim's Park natural botanical conservatory and Highfield tea factory",
            travelDuration: '3h',
          },
          eveningSlot: {
            placeId: 'dolphins-nose',
            activity: 'Panoramic Catherine Falls viewpoint from dramatic cliff edge',
            travelDuration: '2h 30m',
          },
          dailyCostEstimate: 5200,
          notes: 'Book first-class toy train tickets in advance.',
        },
        {
          day: 3,
          date: '2026-11-07',
          theme: 'Highest Peaks & Tranquil Lakes',
          places: [],
          recommendedFood: 'Nilgiri spiced stew with Appam',
          morningSlot: {
            placeId: 'doddabetta-peak',
            activity: 'Telescope house panoramic observatory atop Doddabetta Peak (2,637 m)',
            travelDuration: '2h 30m',
          },
          afternoonSlot: {
            placeId: 'pykara-lake',
            activity: 'Pykara lake speedboat ride through pristine pine woods and Toda village trails',
            travelDuration: '3h',
          },
          eveningSlot: {
            placeId: 'tea-museum',
            activity: 'Factory processing tour and artisan chocolate tasting at Doddabetta Tea Factory',
            travelDuration: '2h',
          },
          dailyCostEstimate: 4900,
          notes: 'Peak gets misty after 11:00 AM; visit early morning.',
        },
        {
          day: 4,
          date: '2026-11-08',
          theme: 'Chocolate Market & Return Transit',
          places: [],
          recommendedFood: 'Handmade dark truffles & fresh carrot halwa',
          morningSlot: {
            placeId: 'commercial-street',
            activity: 'Shopping for Nilgiri eucalyptus essential oils, local cheeses, and tea dust',
            travelDuration: '2h',
          },
          afternoonSlot: {
            placeId: 'rose-garden',
            activity: 'Centenary Rose Garden terraces blooming with over 20,000 rose varieties',
            travelDuration: '2h',
          },
          eveningSlot: {
            placeId: 'return-journey',
            activity: 'Descend 36 hairpin Kalhatti ghats towards Bengaluru highway',
            travelDuration: '5h',
          },
          dailyCostEstimate: 3600,
          notes: 'Check vehicle brake pads before navigating steep Kalhatti curves.',
        },
      ],
      budget: {
        total: 22800,
        perPersonCost: 11400,
        dailyCost: 5700,
        currency: '₹',
        tier: 'standard',
        breakdown: {
          transport: 7200,
          hotel: 8400,
          food: 3600,
          attractions: 1800,
          activities: 1200,
          miscellaneous: 600,
        },
        vehicleExpense: {
          vehicleType: 'self_drive',
          vehicleName: 'Mahindra Thar / Creta Self-Drive SUV',
          dailyRate: 2800,
          fuelAndTollsPerDay: 1100,
          driverAllowancePerDay: 0,
          totalDays: 4,
          totalVehicleCost: 15600,
          notes: 'Ideal ground clearance for Nilgiri mountain ghat roads and hairpin curves',
        },
        ticketExpenses: [
          {
            placeId: 'toy-train',
            placeName: 'Nilgiri Toy Train',
            category: 'Heritage Railway',
            adultTicket: 205,
            childTicket: 100,
            cameraFee: 0,
            included: true,
            totalForGroup: 410,
          },
          {
            placeId: 'ooty-botanical',
            placeName: 'Government Botanical Garden',
            category: 'Nature Park',
            adultTicket: 40,
            childTicket: 20,
            cameraFee: 50,
            included: true,
            totalForGroup: 130,
          },
          {
            placeId: 'pykara-lake',
            placeName: 'Pykara Speedboat Lake',
            category: 'Adventure',
            adultTicket: 175,
            childTicket: 100,
            cameraFee: 50,
            included: true,
            totalForGroup: 400,
          },
        ],
      },
      route: {
        originCity: 'Bengaluru',
        destinationCity: 'Ooty (Udhagamandalam)',
        totalDistanceKm: 275,
        estimatedDriveTime: '6h 15m',
        transitMode: 'Self-Drive SUV',
        routeSummary: 'Bengaluru → Mysuru Ring Road → Nanjangud → Bandipur Forest → Kalhatti Ghat → Ooty',
        scenicStops: [
          'Mysuru Heritage Palace View',
          'Bandipur Forest Safari Checkpoint',
          'Kalhatti 36-Hairpin Curves Viewpoint',
        ],
        waypoints: [
          { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, stopType: 'waypoint', notes: 'Start Point' },
          { name: 'Bandipur Forest Checkpost', lat: 11.6664, lng: 76.6293, stopType: 'scenic_viewpoint', notes: 'Speed limit 30 km/h' },
          { name: 'Kalhatti Waterfalls', lat: 11.4721, lng: 76.7118, stopType: 'scenic_viewpoint', notes: 'Hairpin bend #18' },
          { name: 'Ooty Charing Cross', lat: 11.4102, lng: 76.695, stopType: 'cultural_stop', notes: 'City Center' },
        ],
      },
      selectedPlaces: [
        {
          id: 'toy-train',
          name: 'Nilgiri Mountain Toy Train',
          category: 'Heritage Railway',
          ticketPrice: 205,
          cameraFee: 0,
          timings: 'Departs 9:15 AM & 2:00 PM',
          rating: 4.9,
          image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=600&q=80',
          included: true,
          visited: false,
          notes: 'Classic rack-and-pinion railway through steam-puffing hills',
          dayAssigned: 2,
        },
        {
          id: 'ooty-botanical',
          name: 'Botanical Gardens',
          category: 'Nature Park',
          ticketPrice: 40,
          cameraFee: 50,
          timings: '7:00 AM - 6:30 PM',
          rating: 4.7,
          image: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=600&q=80',
          included: true,
          visited: true,
          notes: 'Terraced lawns with rare exotic flowers and Italian garden layout',
          dayAssigned: 1,
        },
        {
          id: 'doddabetta-peak',
          name: 'Doddabetta Peak',
          category: 'Mountain Peak',
          ticketPrice: 20,
          cameraFee: 30,
          timings: '9:00 AM - 6:00 PM',
          rating: 4.6,
          image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80',
          included: true,
          visited: false,
          notes: 'High altitude lookout over Nilgiri ranges and Chamundi hills',
          dayAssigned: 3,
        },
        {
          id: 'pykara-lake',
          name: 'Pykara Lake & Falls',
          category: 'Adventure',
          ticketPrice: 175,
          cameraFee: 50,
          timings: '9:30 AM - 5:30 PM',
          rating: 4.8,
          image: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=600&q=80',
          included: true,
          visited: false,
          notes: 'Thrilling speedboats flanked by evergreen shola groves',
          dayAssigned: 3,
        },
      ],
      pdfHistory: [
        {
          id: 'pdf-ooty-01',
          generatedAt: '2026-09-12T16:45:00.000Z',
          title: 'Ooty & Nilgiri Heritage Full Guide',
          fileName: 'Ooty_Nilgiri_Heritage_Guide.pdf',
          pageCount: 6,
          format: 'A4',
          fileSizeBytes: 2150000,
          notes: 'Complete day-by-day plan with mountain rail schedules and GPS waypoints',
        },
      ],
      travelers: {
        count: 2,
        type: 'couple',
      },
      interests: ['Mountain Rail', 'Tea Hills', 'Hiking', 'Photography'],
      notes: 'Ensure fuel tank is filled before entering forest corridor past Nanjangud.',
      createdAt: '2026-09-12T16:30:00.000Z',
      updatedAt: now,
    },
  ];
}

/**
 * Builds a comprehensive SavedTrip from any Destination and optional TripPlan
 */
export function buildSavedTripFromDestination(
  destination: Destination,
  plan?: TripPlan | null,
  userEmail: string = 'muralimohans@gmail.com',
  customTitle?: string
): SavedTrip {
  const account = normalizeAccountKey(userEmail);
  const totalDays = plan?.totalDays || destination.idealDays || 4;
  const tripTier: TripTier = plan?.tripTier || 'standard';
  const travelersCount = plan?.travelersCount || 2;
  const travelerType = plan?.travelerType || 'couple';

  // Fallback itinerary generation if not already present
  const activePlan =
    plan ||
    generateItinerary({
      destination,
      days: totalDays,
      tripTier,
      travelersCount,
      travelerType,
      interests: ['Sightseeing', 'Nature', 'Local Food'],
    });

  const now = new Date();
  const startYear = now.getFullYear();
  const startMonth = String(now.getMonth() + 2 > 12 ? 1 : now.getMonth() + 2).padStart(2, '0');
  const startDateStr = `${startYear}-${startMonth}-15`;
  const endDateObj = new Date(new Date(startDateStr).getTime() + (totalDays - 1) * 86400000);
  const endDateStr = endDateObj.toISOString().split('T')[0];

  const vehicleConfig = activePlan.vehicleExpenseConfig || getDefaultVehicleConfig(destination, totalDays, tripTier);
  const ticketsConfig = activePlan.ticketsConfig || getDefaultPlaceTickets(destination, travelersCount);

  // Selected places mapped from ticketsConfig and destination attractions
  const selectedPlaces: SavedTripSelectedPlace[] = (ticketsConfig || []).map((t, idx) => ({
    id: t.placeId || `place-${idx}`,
    name: t.placeName,
    category: t.category,
    ticketPrice: t.adultTicket,
    cameraFee: t.cameraFee,
    timings: t.timings || '9:00 AM - 5:30 PM',
    included: t.included !== false,
    visited: false,
    notes: `Admission fee for group: ₹${t.totalForGroup}`,
    dayAssigned: (idx % totalDays) + 1,
  }));

  const tripId = `trip-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  return {
    id: tripId,
    userId: `usr-${account}`,
    userEmail: account,
    title: customTitle || `${destination.name} ${totalDays}-Day Curated Journey`,
    destination: {
      id: destination.id,
      name: destination.name,
      state: destination.state || 'Karnataka',
      country: destination.country || 'India',
      heroImage: destination.heroImage,
      coordinates: destination.coordinates || { lat: 12.9716, lng: 77.5946 },
      type: destination.type || 'Scenic Holiday',
      rating: destination.rating || 4.8,
      description: destination.description,
      idealDays: destination.idealDays,
    },
    dates: {
      startDate: startDateStr,
      endDate: endDateStr,
      totalDays,
      season: 'Best Travel Season',
    },
    itinerary: activePlan.itinerary,
    budget: {
      total: activePlan.budgetBreakdown.total,
      perPersonCost: activePlan.budgetBreakdown.perPersonCost,
      dailyCost: activePlan.budgetBreakdown.dailyCost,
      currency: '₹',
      tier: tripTier,
      breakdown: activePlan.budgetBreakdown,
      vehicleExpense: vehicleConfig,
      ticketExpenses: ticketsConfig,
    },
    route: {
      originCity: 'Bengaluru',
      destinationCity: destination.name,
      totalDistanceKm: 260,
      estimatedDriveTime: '5h 30m',
      transitMode: 'Private AC Cab',
      routeSummary: `Curated highway access from Bengaluru to ${destination.name}`,
      scenicStops: ['Midway Breakfast Diner', 'Scenic Highway Viewpoint', 'Local Market Gate'],
      waypoints: [
        { name: 'Bengaluru Origin', lat: 12.9716, lng: 77.5946, stopType: 'waypoint' },
        { name: `${destination.name} Welcome Point`, lat: destination.coordinates?.lat || 12.3, lng: destination.coordinates?.lng || 75.8, stopType: 'cultural_stop' },
      ],
    },
    selectedPlaces,
    pdfHistory: [],
    travelers: {
      count: travelersCount,
      type: travelerType,
    },
    interests: activePlan.interests || ['Sightseeing', 'Culture', 'Relaxation'],
    notes: 'Auto-saved trip with dynamic budget calculations, route navigation, and printable PDF schedule.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Loads saved trips for the given user account from Backend API + LocalStorage cache
 */
export async function loadUserSavedTrips(userEmail: string): Promise<SavedTrip[]> {
  const account = normalizeAccountKey(userEmail);
  const cacheKey = `${LOCAL_STORAGE_PREFIX}${account}`;

  // 1. Check local cache first for instantaneous responsive rendering
  let cachedTrips: SavedTrip[] = [];
  try {
    const raw = safeStorage.getItem(cacheKey);
    if (raw) {
      cachedTrips = JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Failed to parse local cached trips', err);
  }

  // 2. Fetch from backend API
  try {
    const res = await fetch(`/api/saved-trips/${encodeURIComponent(account)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.trips)) {
        // If server returns trips, cache and return them
        if (data.trips.length > 0) {
          safeStorage.setItem(cacheKey, JSON.stringify(data.trips));
          return data.trips;
        }
      }
    }
  } catch (err) {
    console.warn('Backend /api/saved-trips fetch failed, using local cache', err);
  }

  // 3. If cache had trips, return them
  if (cachedTrips.length > 0) {
    return cachedTrips;
  }

  // 4. If neither server nor cache had trips, generate high-quality seeds for this user
  const initialSeeds = createSeedSavedTrips(account);
  safeStorage.setItem(cacheKey, JSON.stringify(initialSeeds));

  // Background sync seeds to server
  try {
    for (const trip of initialSeeds) {
      fetch('/api/saved-trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trip),
      }).catch(() => {});
    }
  } catch {}

  return initialSeeds;
}

/**
 * Persists a trip (create or update) associated with user account
 */
export async function saveTrip(userEmail: string, trip: SavedTrip): Promise<SavedTrip> {
  const account = normalizeAccountKey(userEmail);
  const cacheKey = `${LOCAL_STORAGE_PREFIX}${account}`;

  const updatedTrip: SavedTrip = {
    ...trip,
    userId: trip.userId || `usr-${account}`,
    userEmail: account,
    updatedAt: new Date().toISOString(),
  };

  // 1. Update local storage
  let currentList: SavedTrip[] = [];
  try {
    const raw = safeStorage.getItem(cacheKey);
    if (raw) currentList = JSON.parse(raw);
  } catch {}

  const existingIdx = currentList.findIndex((t) => t.id === updatedTrip.id);
  if (existingIdx >= 0) {
    currentList[existingIdx] = updatedTrip;
  } else {
    currentList.unshift(updatedTrip);
  }
  safeStorage.setItem(cacheKey, JSON.stringify(currentList));

  // 2. Send to backend
  try {
    const res = await fetch('/api/saved-trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedTrip),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.trip) return data.trip;
    }
  } catch (err) {
    console.warn('Failed to sync saved trip to server', err);
  }

  return updatedTrip;
}

/**
 * Renames a saved trip's title
 */
export async function renameSavedTrip(
  userEmail: string,
  tripId: string,
  newTitle: string
): Promise<SavedTrip> {
  const account = normalizeAccountKey(userEmail);
  const cacheKey = `${LOCAL_STORAGE_PREFIX}${account}`;

  let currentList: SavedTrip[] = [];
  try {
    const raw = safeStorage.getItem(cacheKey);
    if (raw) currentList = JSON.parse(raw);
  } catch {}

  const target = currentList.find((t) => t.id === tripId);
  if (!target) {
    throw new Error('Trip not found');
  }

  target.title = newTitle.trim();
  target.updatedAt = new Date().toISOString();
  safeStorage.setItem(cacheKey, JSON.stringify(currentList));

  // Sync to backend
  try {
    await fetch(`/api/saved-trips/${encodeURIComponent(tripId)}/rename`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle.trim(), userEmail: account }),
    });
  } catch (err) {
    console.warn('Server rename failed, local updated', err);
  }

  return target;
}

/**
 * Duplicates a saved trip, copying all details into a new trip record
 */
export async function duplicateSavedTrip(
  userEmail: string,
  tripId: string
): Promise<SavedTrip> {
  const account = normalizeAccountKey(userEmail);
  const cacheKey = `${LOCAL_STORAGE_PREFIX}${account}`;

  let currentList: SavedTrip[] = [];
  try {
    const raw = safeStorage.getItem(cacheKey);
    if (raw) currentList = JSON.parse(raw);
  } catch {}

  const source = currentList.find((t) => t.id === tripId);
  if (!source) {
    throw new Error('Trip to duplicate was not found');
  }

  const now = new Date().toISOString();
  const clonedTrip: SavedTrip = {
    ...JSON.parse(JSON.stringify(source)),
    id: `trip-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: `${source.title} (Copy)`,
    userEmail: account,
    createdAt: now,
    updatedAt: now,
    // Duplicate PDF history with updated metadata
    pdfHistory: (source.pdfHistory || []).map((pdf) => ({
      ...pdf,
      id: `pdf-copy-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      notes: `${pdf.notes || ''} (Cloned from ${source.title})`,
    })),
  };

  currentList.unshift(clonedTrip);
  safeStorage.setItem(cacheKey, JSON.stringify(currentList));

  // Sync to backend
  try {
    const res = await fetch(`/api/saved-trips/${encodeURIComponent(tripId)}/duplicate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userEmail: account, clonedTrip }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.trip) return data.trip;
    }
  } catch (err) {
    console.warn('Server duplicate sync failed, local duplicate saved', err);
  }

  return clonedTrip;
}

/**
 * Edits details of an existing saved trip
 */
export async function editSavedTrip(
  userEmail: string,
  tripId: string,
  payload: EditTripPayload
): Promise<SavedTrip> {
  const account = normalizeAccountKey(userEmail);
  const cacheKey = `${LOCAL_STORAGE_PREFIX}${account}`;

  let currentList: SavedTrip[] = [];
  try {
    const raw = safeStorage.getItem(cacheKey);
    if (raw) currentList = JSON.parse(raw);
  } catch {}

  const target = currentList.find((t) => t.id === tripId);
  if (!target) {
    throw new Error('Trip not found');
  }

  if (payload.title) target.title = payload.title.trim();
  if (payload.startDate) target.dates.startDate = payload.startDate;
  if (payload.endDate) target.dates.endDate = payload.endDate;
  if (payload.totalDays) target.dates.totalDays = payload.totalDays;
  if (payload.travelersCount) target.travelers.count = payload.travelersCount;
  if (payload.travelerType) target.travelers.type = payload.travelerType;
  if (payload.tripTier) target.budget.tier = payload.tripTier;
  if (payload.totalBudget) {
    target.budget.total = payload.totalBudget;
    target.budget.dailyCost = Math.round(payload.totalBudget / (target.dates.totalDays || 1));
    target.budget.perPersonCost = Math.round(payload.totalBudget / (target.travelers.count || 1));
  }
  if (payload.originCity) target.route.originCity = payload.originCity;
  if (payload.transitMode) target.route.transitMode = payload.transitMode;
  if (payload.notes !== undefined) target.notes = payload.notes;
  if (payload.selectedPlaces) target.selectedPlaces = payload.selectedPlaces;
  if (payload.itinerary) target.itinerary = payload.itinerary;

  target.updatedAt = new Date().toISOString();
  safeStorage.setItem(cacheKey, JSON.stringify(currentList));

  // Sync to server
  try {
    await fetch(`/api/saved-trips/${encodeURIComponent(tripId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trip: target, userEmail: account }),
    });
  } catch (err) {
    console.warn('Server edit sync failed, local updated', err);
  }

  return target;
}

/**
 * Deletes a saved trip from user account
 */
export async function deleteSavedTrip(userEmail: string, tripId: string): Promise<boolean> {
  const account = normalizeAccountKey(userEmail);
  const cacheKey = `${LOCAL_STORAGE_PREFIX}${account}`;

  let currentList: SavedTrip[] = [];
  try {
    const raw = safeStorage.getItem(cacheKey);
    if (raw) currentList = JSON.parse(raw);
  } catch {}

  const filtered = currentList.filter((t) => t.id !== tripId);
  safeStorage.setItem(cacheKey, JSON.stringify(filtered));

  // Sync to server
  try {
    await fetch(`/api/saved-trips/${encodeURIComponent(tripId)}?userEmail=${encodeURIComponent(account)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    console.warn('Server delete failed', err);
  }

  return true;
}

/**
 * Records a new PDF generation in the trip's PDF history
 */
export async function recordPdfHistory(
  userEmail: string,
  tripId: string,
  pdfData: {
    title: string;
    fileName: string;
    pageCount: number;
    format: 'A4' | 'mobile_summary';
    notes?: string;
    fileSizeBytes?: number;
  }
): Promise<SavedTrip | null> {
  const account = normalizeAccountKey(userEmail);
  const cacheKey = `${LOCAL_STORAGE_PREFIX}${account}`;

  let currentList: SavedTrip[] = [];
  try {
    const raw = safeStorage.getItem(cacheKey);
    if (raw) currentList = JSON.parse(raw);
  } catch {}

  const target = currentList.find((t) => t.id === tripId);
  if (!target) return null;

  const newRecord: PdfHistoryRecord = {
    id: `pdf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    generatedAt: new Date().toISOString(),
    title: pdfData.title,
    fileName: pdfData.fileName,
    pageCount: pdfData.pageCount,
    format: pdfData.format,
    notes: pdfData.notes || 'Instant vector generated PDF document',
    fileSizeBytes: pdfData.fileSizeBytes || 1200000,
  };

  target.pdfHistory = [newRecord, ...(target.pdfHistory || [])];
  target.updatedAt = new Date().toISOString();
  safeStorage.setItem(cacheKey, JSON.stringify(currentList));

  // Sync to server
  try {
    fetch(`/api/saved-trips/${encodeURIComponent(tripId)}/pdf-history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pdfRecord: newRecord, userEmail: account }),
    }).catch(() => {});
  } catch {}

  return target;
}
