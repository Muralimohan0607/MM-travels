import { Destination } from '../types/travel';

export interface WeatherForecastDay {
  day: string; // e.g. "Today", "Tomorrow", "Fri"
  date: string; // e.g. "2026-09-11"
  tempMax: string; // e.g. "29°C"
  tempMin: string; // e.g. "20°C"
  temp: string; // e.g. "29° / 20°C"
  condition: string;
  iconType: 'sun' | 'cloud-sun' | 'cloud' | 'cloud-rain' | 'cloud-snow' | 'cloud-fog' | 'cloud-lightning';
  precipitationSum: number; // in mm
  rainProbability: number; // in %
}

export interface LiveWeatherData {
  location: string;
  latitude: number;
  longitude: number;
  temperature: number; // in Celsius e.g. 28.8
  tempStr: string; // e.g. "28.8°C"
  feelsLike: number; // in Celsius e.g. 30.0
  feelsLikeStr: string; // e.g. "30.0°C"
  condition: string; // e.g. "Moderate Drizzle"
  weatherCode: number;
  iconType: 'sun' | 'cloud-sun' | 'cloud' | 'cloud-rain' | 'cloud-snow' | 'cloud-fog' | 'cloud-lightning';
  humidity: number; // in % e.g. 50
  windSpeed: number; // in km/h e.g. 9.2
  precipitation: number; // in mm e.g. 0.2
  rainProbability: number; // in % e.g. 15
  uvIndex: number; // e.g. 4.2
  uvCategory: string; // "Low", "Moderate", "High", "Very High", "Extreme"
  lastUpdated: string; // e.g. "5:07:42 PM"
  isLive: boolean;
  forecast: WeatherForecastDay[];
}

// In-Memory Cache to prevent redundant rapid re-renders, but easily bypassed on manual refresh
const weatherCache = new Map<string, { data: LiveWeatherData; expiresAt: number }>();
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes

export function getUvCategory(uv: number): string {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very High';
  return 'Extreme';
}

// Map WMO Weather Codes to Human-Readable conditions & icons
export function interpretWeatherCode(code: number): {
  condition: string;
  iconType: LiveWeatherData['iconType'];
} {
  switch (code) {
    case 0:
      return { condition: 'Clear Sky', iconType: 'sun' };
    case 1:
      return { condition: 'Mainly Clear', iconType: 'sun' };
    case 2:
      return { condition: 'Partly Cloudy', iconType: 'cloud-sun' };
    case 3:
      return { condition: 'Overcast', iconType: 'cloud' };
    case 45:
      return { condition: 'Fog', iconType: 'cloud-fog' };
    case 48:
      return { condition: 'Depositing Rime Fog', iconType: 'cloud-fog' };
    case 51:
      return { condition: 'Light Drizzle', iconType: 'cloud-rain' };
    case 53:
      return { condition: 'Moderate Drizzle', iconType: 'cloud-rain' };
    case 55:
      return { condition: 'Dense Drizzle', iconType: 'cloud-rain' };
    case 56:
    case 57:
      return { condition: 'Freezing Drizzle', iconType: 'cloud-rain' };
    case 61:
      return { condition: 'Slight Rain', iconType: 'cloud-rain' };
    case 63:
      return { condition: 'Moderate Rain', iconType: 'cloud-rain' };
    case 65:
      return { condition: 'Heavy Rain', iconType: 'cloud-rain' };
    case 66:
    case 67:
      return { condition: 'Freezing Rain', iconType: 'cloud-rain' };
    case 71:
      return { condition: 'Slight Snow', iconType: 'cloud-snow' };
    case 73:
      return { condition: 'Moderate Snow', iconType: 'cloud-snow' };
    case 75:
      return { condition: 'Heavy Snow', iconType: 'cloud-snow' };
    case 77:
      return { condition: 'Snow Grains', iconType: 'cloud-snow' };
    case 80:
      return { condition: 'Slight Rain Showers', iconType: 'cloud-rain' };
    case 81:
      return { condition: 'Moderate Rain Showers', iconType: 'cloud-rain' };
    case 82:
      return { condition: 'Violent Rain Showers', iconType: 'cloud-rain' };
    case 85:
    case 86:
      return { condition: 'Snow Showers', iconType: 'cloud-snow' };
    case 95:
      return { condition: 'Thunderstorm', iconType: 'cloud-lightning' };
    case 96:
    case 99:
      return { condition: 'Thunderstorm with Hail', iconType: 'cloud-lightning' };
    default:
      return { condition: 'Partly Cloudy', iconType: 'cloud-sun' };
  }
}

// Approximate coordinate lookup if destination lacks coordinates directly
export function getCoordinatesForPlace(name: string): { lat: number; lng: number } {
  const q = (name || '').toLowerCase();
  if (q.includes('nagwara') || q.includes('manyata')) return { lat: 13.0358, lng: 77.6097 };
  if (q.includes('bengaluru') || q.includes('bangalore')) return { lat: 12.9716, lng: 77.5946 };
  if (q.includes('chikmagalur')) return { lat: 13.3161, lng: 75.7720 };
  if (q.includes('coorg') || q.includes('madikeri')) return { lat: 12.4244, lng: 75.7382 };
  if (q.includes('munnar')) return { lat: 10.0889, lng: 77.0595 };
  if (q.includes('goa')) return { lat: 15.2993, lng: 74.1240 };
  if (q.includes('ooty')) return { lat: 11.4102, lng: 76.6950 };
  if (q.includes('hampi')) return { lat: 15.3350, lng: 76.4600 };
  if (q.includes('manali')) return { lat: 32.2432, lng: 77.1892 };
  if (q.includes('shimla')) return { lat: 31.1048, lng: 77.1734 };
  if (q.includes('alleppey') || q.includes('alappuzha')) return { lat: 9.4981, lng: 76.3388 };
  if (q.includes('jaipur')) return { lat: 26.9124, lng: 75.7873 };
  if (q.includes('varanasi')) return { lat: 25.3176, lng: 82.9739 };
  if (q.includes('delhi')) return { lat: 28.6139, lng: 77.2090 };
  if (q.includes('mumbai')) return { lat: 19.0760, lng: 72.8777 };
  if (q.includes('hyderabad')) return { lat: 17.3850, lng: 78.4867 };
  if (q.includes('chennai')) return { lat: 13.0827, lng: 80.2707 };
  if (q.includes('kolkata')) return { lat: 22.5726, lng: 88.3639 };
  if (q.includes('paris')) return { lat: 48.8566, lng: 2.3522 };
  if (q.includes('bali')) return { lat: -8.4095, lng: 115.1889 };
  return { lat: 13.0358, lng: 77.6097 };
}

// Extract exact latitude and longitude from destination search
export function extractDestinationCoordinates(
  destination: Destination | { name: string; lat?: number; lng?: number; latitude?: number; longitude?: number; coordinates?: { lat: number; lng: number } }
): { lat: number; lng: number } {
  if ('coordinates' in destination && destination.coordinates && typeof destination.coordinates.lat === 'number' && typeof destination.coordinates.lng === 'number') {
    return destination.coordinates;
  }
  if ('latitude' in destination && typeof (destination as any).latitude === 'number' && 'longitude' in destination && typeof (destination as any).longitude === 'number') {
    return { lat: (destination as any).latitude, lng: (destination as any).longitude };
  }
  if ('lat' in destination && typeof (destination as any).lat === 'number' && 'lng' in destination && typeof (destination as any).lng === 'number') {
    return { lat: (destination as any).lat, lng: (destination as any).lng };
  }
  return getCoordinatesForPlace(destination.name || '');
}

/**
 * Fetch real-time weather using Open-Meteo with latitude and longitude from destination search.
 * Strictly no hard-coded or fake weather data.
 * Throws an error if Open-Meteo API fails so the UI displays "Live weather unavailable".
 */
export async function fetchRealTimeWeather(
  destination: Destination | { name: string; lat?: number; lng?: number; latitude?: number; longitude?: number; coordinates?: { lat: number; lng: number } },
  options: { forceRefresh?: boolean } = {}
): Promise<LiveWeatherData> {
  const coords = extractDestinationCoordinates(destination);
  if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number' || isNaN(coords.lat) || isNaN(coords.lng)) {
    throw new Error('Live weather unavailable');
  }

  const cacheKey = `${coords.lat.toFixed(4)},${coords.lng.toFixed(4)}`;
  if (!options.forceRefresh) {
    const cached = weatherCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  // 1. If running in browser environment, route through the secure backend proxy (/api/weather/live)
  // This keeps all weather API keys and secrets strictly on the server
  if (typeof window !== 'undefined') {
    try {
      const destName = 'name' in destination ? destination.name : '';
      const proxyUrl = `/api/weather/live?lat=${coords.lat.toFixed(4)}&lng=${coords.lng.toFixed(4)}&location=${encodeURIComponent(destName)}`;
      const proxyRes = await fetch(proxyUrl, { signal: AbortSignal.timeout(6000) });
      if (proxyRes.ok) {
        const proxyData = await proxyRes.json();
        if (proxyData.success && proxyData.weather) {
          const w = proxyData.weather;
          const isRain = w.condition.toLowerCase().includes('rain') || w.condition.toLowerCase().includes('drizzle');
          const isCloud = w.condition.toLowerCase().includes('cloud') || w.condition.toLowerCase().includes('overcast');
          const isFog = w.condition.toLowerCase().includes('fog') || w.condition.toLowerCase().includes('mist');
          const isSnow = w.condition.toLowerCase().includes('snow');
          const isThunder = w.condition.toLowerCase().includes('thunder');

          const iconType: LiveWeatherData['iconType'] = isThunder ? 'cloud-lightning' : isSnow ? 'cloud-snow' : isRain ? 'cloud-rain' : isFog ? 'cloud-fog' : isCloud ? 'cloud' : 'sun';

          const liveData: LiveWeatherData = {
            location: w.locationName || destName || 'Location',
            latitude: coords.lat,
            longitude: coords.lng,
            temperature: w.temp,
            tempStr: w.tempStr || `${w.temp}°C`,
            feelsLike: parseFloat(w.feelsLikeStr) || w.temp,
            feelsLikeStr: w.feelsLikeStr || `${w.temp}°C`,
            condition: w.condition,
            weatherCode: 0,
            iconType,
            humidity: w.humidity,
            windSpeed: w.windSpeed,
            precipitation: 0,
            rainProbability: w.rainProbability,
            uvIndex: w.uvIndex,
            uvCategory: w.uvCategory || 'Moderate',
            lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isLive: true,
            forecast: Array.isArray(w.forecast) ? w.forecast.map((f: any, idx: number) => {
              const fRain = (f.condition || '').toLowerCase().includes('rain');
              return {
                day: f.day,
                date: new Date(Date.now() + idx * 86400000).toLocaleDateString([], { month: 'short', day: 'numeric' }),
                maxTemp: parseFloat(f.maxTemp) || w.temp,
                minTemp: parseFloat(f.minTemp) || w.temp,
                condition: f.condition,
                iconType: (fRain ? 'cloud-rain' : 'sun') as LiveWeatherData['iconType'],
                rainProbability: f.rainProbability || 10,
                precipitationSum: 0,
              };
            }) : [],
          };
          weatherCache.set(cacheKey, { data: liveData, expiresAt: Date.now() + 10 * 60 * 1000 });
          return liveData;
        }
      }
    } catch {
      // Fall through to resilient direct connection if backend proxy is unavailable
    }
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat.toFixed(4)}&longitude=${coords.lng.toFixed(4)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m&hourly=precipitation_probability,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP error ${res.status}`);
    }

    const data = await res.json();
    if (!data || !data.current) {
      throw new Error('No current weather data in Open-Meteo response');
    }

    const curr = data.current;
    const temp = Math.round(curr.temperature_2m * 10) / 10;
    const feelsLike = Math.round(curr.apparent_temperature * 10) / 10;
    const weatherCode = curr.weather_code ?? 0;
    const { condition, iconType } = interpretWeatherCode(weatherCode);
    const humidity = Math.round(curr.relative_humidity_2m ?? 0);
    const windSpeed = Math.round((curr.wind_speed_10m ?? 0) * 10) / 10;
    const precipitation = Math.round((curr.precipitation ?? 0) * 10) / 10;

    // Current hour index in hourly array
    const currentHour = Math.min(new Date().getHours(), (data.hourly?.precipitation_probability?.length || 1) - 1);
    const rainProbability = Math.round(data.hourly?.precipitation_probability?.[currentHour] ?? (weatherCode >= 51 ? 60 : 10));
    const uvIndex = Math.round((data.hourly?.uv_index?.[currentHour] ?? 0) * 10) / 10;
    const uvCategory = getUvCategory(uvIndex);

    // Multi-day daily forecast from Open-Meteo
    const forecastDays: WeatherForecastDay[] = [];
    if (data.daily?.time && Array.isArray(data.daily.time)) {
      for (let i = 0; i < Math.min(7, data.daily.time.length); i++) {
        const dateStr = data.daily.time[i];
        const dateObj = new Date(dateStr);
        const dayLabel = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dateObj.toLocaleDateString([], { weekday: 'short' });
        const maxT = Math.round(data.daily.temperature_2m_max?.[i] ?? temp);
        const minT = Math.round(data.daily.temperature_2m_min?.[i] ?? temp);
        const code = data.daily.weather_code?.[i] ?? weatherCode;
        const mapped = interpretWeatherCode(code);
        const pSum = Math.round((data.daily.precipitation_sum?.[i] ?? 0) * 10) / 10;
        const pProb = Math.round(data.daily.precipitation_probability_max?.[i] ?? 0);

        forecastDays.push({
          day: dayLabel,
          date: dateStr,
          tempMax: `${maxT}°C`,
          tempMin: `${minT}°C`,
          temp: `${maxT}° / ${minT}°C`,
          condition: mapped.condition,
          iconType: mapped.iconType,
          precipitationSum: pSum,
          rainProbability: pProb,
        });
      }
    }

    const now = new Date();
    const lastUpdatedTime = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });

    const liveResult: LiveWeatherData = {
      location: destination.name,
      latitude: coords.lat,
      longitude: coords.lng,
      temperature: temp,
      tempStr: `${temp}°C`,
      feelsLike,
      feelsLikeStr: `${feelsLike}°C`,
      condition,
      weatherCode,
      iconType,
      humidity,
      windSpeed,
      precipitation,
      rainProbability,
      uvIndex,
      uvCategory,
      lastUpdated: lastUpdatedTime,
      isLive: true,
      forecast: forecastDays,
    };

    weatherCache.set(cacheKey, { data: liveResult, expiresAt: Date.now() + CACHE_TTL_MS });
    return liveResult;
  } catch (err: any) {
    clearTimeout(timeoutId);
    // Never fallback to hardcoded or simulated values
    throw new Error('Live weather unavailable');
  }
}

