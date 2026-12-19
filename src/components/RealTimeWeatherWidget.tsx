import React, { useState, useEffect, useCallback } from 'react';
import {
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudFog,
  CloudLightning,
  Wind,
  Droplets,
  RefreshCw,
  AlertCircle,
  MapPin,
  Clock,
  Compass,
  Umbrella,
  SunMedium,
  Thermometer,
} from 'lucide-react';
import { Destination } from '../types/travel';
import {
  LiveWeatherData,
  fetchRealTimeWeather,
  extractDestinationCoordinates,
} from '../utils/liveWeather';

interface RealTimeWeatherWidgetProps {
  destination: Destination | { name: string; lat?: number; lng?: number; latitude?: number; longitude?: number; coordinates?: { lat: number; lng: number }; state?: string; climate?: string };
  className?: string;
  compact?: boolean;
}

export const RealTimeWeatherWidget: React.FC<RealTimeWeatherWidgetProps> = ({
  destination,
  className = '',
  compact = false,
}) => {
  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Extract real latitude and longitude from destination search
  const coords = extractDestinationCoordinates(destination);

  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const data = await fetchRealTimeWeather(destination, { forceRefresh });
        setWeather(data);
        setErrorMessage(null);
      } catch (err: any) {
        // Strict compliance: If API fails, show "Live weather unavailable" and no fake data
        setWeather(null);
        setErrorMessage('Live weather unavailable');
      } finally {
        setIsLoading(false);
      }
    },
    [destination]
  );

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);

    fetchRealTimeWeather(destination, { forceRefresh: false })
      .then((data) => {
        if (isMounted) {
          setWeather(data);
          setErrorMessage(null);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setWeather(null);
          setErrorMessage('Live weather unavailable');
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [destination]);

  const handleRefresh = () => {
    loadWeather(true);
  };

  const getWeatherIcon = (iconType: LiveWeatherData['iconType'], className = 'w-6 h-6') => {
    switch (iconType) {
      case 'sun':
        return <Sun className={`${className} text-amber-400 animate-pulse`} />;
      case 'cloud-sun':
        return <CloudSun className={`${className} text-amber-300`} />;
      case 'cloud':
        return <Cloud className={`${className} text-slate-300`} />;
      case 'cloud-rain':
        return <CloudRain className={`${className} text-cyan-400`} />;
      case 'cloud-snow':
        return <CloudSnow className={`${className} text-sky-200`} />;
      case 'cloud-fog':
        return <CloudFog className={`${className} text-slate-400`} />;
      case 'cloud-lightning':
        return <CloudLightning className={`${className} text-amber-400`} />;
      default:
        return <CloudSun className={`${className} text-cyan-300`} />;
    }
  };

  return (
    <div
      id="real-time-weather-widget"
      className={`rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-slate-900 border border-slate-750 shadow-xl overflow-hidden relative ${className}`}
    >
      {/* Background ambient lighting */}
      <div className="absolute -top-16 -right-16 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header bar */}
      <div className="p-4 sm:p-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Real-Time Weather: {destination.name}</span>
            </h4>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
              <MapPin className="w-3 h-3 text-cyan-400" />
              <span>
                Coordinates: {coords.lat.toFixed(4)}°N, {coords.lng.toFixed(4)}°E (Open-Meteo)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {weather?.lastUpdated && (
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>Updated {weather.lastUpdated}</span>
            </div>
          )}

          {/* Refresh Weather Button */}
          <button
            id="refresh-weather-btn"
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 hover:border-cyan-500/40 text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-60"
            title="Refresh real-time weather from Open-Meteo"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-cyan-400' : 'text-cyan-400'}`} />
            <span>Refresh Weather</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-4 sm:p-5 relative z-10">
        {isLoading && !weather ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
            <RefreshCw className="w-7 h-7 text-cyan-400 animate-spin" />
            <div>
              <p className="text-sm font-bold text-slate-200">Fetching real-time weather...</p>
              <p className="text-xs text-slate-400">
                Querying Open-Meteo live sensors at {coords.lat.toFixed(4)}°N, {coords.lng.toFixed(4)}°E
              </p>
            </div>
          </div>
        ) : errorMessage || !weather ? (
          <div className="py-6 px-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-rose-400 font-bold text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>Live weather unavailable</span>
            </div>
            <p className="text-xs text-slate-300 max-w-md mx-auto">
              Unable to retrieve real-time weather telemetry from Open-Meteo for coordinates {coords.lat.toFixed(4)}°N, {coords.lng.toFixed(4)}°E.
            </p>
            <button
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-bold text-xs transition cursor-pointer active:scale-95"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Refresh Weather</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Top Overview Row: Current Temp, Feels-like, Condition */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-800/40 border border-slate-750/70">
              <div className="flex items-center gap-4">
                <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 shadow-inner">
                  {getWeatherIcon(weather.iconType, 'w-9 h-9')}
                </div>
                <div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                      {weather.tempStr}
                    </span>
                    <span className="text-xs font-semibold text-slate-300 px-2 py-0.5 rounded-md bg-slate-700/60 border border-slate-600/60">
                      Feels like {weather.feelsLikeStr}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm font-bold text-cyan-300">{weather.condition}</span>
                    <span className="text-slate-500">•</span>
                    <span className="text-xs text-slate-400">
                      WMO Code: {weather.weatherCode}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick status badge */}
              <div className="flex items-center gap-2 self-start sm:self-center">
                <div className="px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    Lat: {weather.latitude.toFixed(2)}°, Lng: {weather.longitude.toFixed(2)}°
                  </span>
                </div>
              </div>
            </div>

            {/* 5 Core Weather Telemetry Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {/* 1. Humidity */}
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-750/70 text-center flex flex-col justify-center">
                <div className="flex items-center justify-center gap-1 text-slate-400 text-xs">
                  <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Humidity</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white mt-1">{weather.humidity}%</p>
                <span className="text-[10px] text-slate-400">Moisture level</span>
              </div>

              {/* 2. Wind Speed */}
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-750/70 text-center flex flex-col justify-center">
                <div className="flex items-center justify-center gap-1 text-slate-400 text-xs">
                  <Wind className="w-3.5 h-3.5 text-teal-400" />
                  <span>Wind Speed</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white mt-1">{weather.windSpeed} km/h</p>
                <span className="text-[10px] text-slate-400">At 10m height</span>
              </div>

              {/* 3. Precipitation */}
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-750/70 text-center flex flex-col justify-center">
                <div className="flex items-center justify-center gap-1 text-slate-400 text-xs">
                  <Umbrella className="w-3.5 h-3.5 text-blue-400" />
                  <span>Precipitation</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white mt-1">{weather.precipitation} mm</p>
                <span className="text-[10px] text-slate-400">Current accumulation</span>
              </div>

              {/* 4. Rain Probability */}
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-750/70 text-center flex flex-col justify-center">
                <div className="flex items-center justify-center gap-1 text-slate-400 text-xs">
                  <CloudRain className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Rain Probability</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white mt-1">{weather.rainProbability}%</p>
                <span className="text-[10px] text-slate-400">Current hour</span>
              </div>

              {/* 5. UV Index */}
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-750/70 text-center col-span-2 sm:col-span-1 flex flex-col justify-center">
                <div className="flex items-center justify-center gap-1 text-slate-400 text-xs">
                  <SunMedium className="w-3.5 h-3.5 text-amber-400" />
                  <span>UV Index</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white mt-1">
                  {weather.uvIndex} <span className="text-xs font-normal text-amber-300">({weather.uvCategory})</span>
                </p>
                <span className="text-[10px] text-slate-400">Solar radiation</span>
              </div>
            </div>

            {/* Daily Forecast Strip */}
            {weather.forecast && weather.forecast.length > 0 && (
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    7-Day Open-Meteo Weather Forecast
                  </h5>
                  <span className="text-[11px] text-slate-400">Max / Min Temps</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {weather.forecast.map((day, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border flex flex-col items-center justify-between text-center transition-all ${
                        idx === 0
                          ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-200'
                          : 'bg-slate-800/40 border-slate-750/60 text-slate-300'
                      }`}
                    >
                      <span className="text-[11px] font-bold text-white">{day.day}</span>
                      <span className="text-[9px] text-slate-400 mb-1">
                        {day.date ? day.date.slice(5) : ''}
                      </span>
                      <div className="my-1">{getWeatherIcon(day.iconType, 'w-5 h-5')}</div>
                      <span className="text-xs font-black text-white">{day.temp}</span>
                      <span className="text-[10px] text-cyan-300 truncate max-w-full px-1">
                        {day.condition}
                      </span>
                      <span className="text-[9px] text-slate-400 mt-0.5">
                        🌧 {day.rainProbability}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer status line */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  Live sensor data from Open-Meteo API • Coordinates: {weather.latitude.toFixed(4)}°N, {weather.longitude.toFixed(4)}°E
                </span>
              </div>
              <div>
                <span>Last updated at {weather.lastUpdated}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
