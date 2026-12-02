import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { AirQualityCard } from './components/AirQualityCard';
import { CurrentConditionsCard } from './components/CurrentConditionsCard';
import { FiveDayForecast } from './components/FiveDayForecast';
import { LocationSearchBar } from './components/LocationSearchBar';
import { SevereAlertsSection } from './components/SevereAlertsSection';
import { TopBar } from './components/TopBar';
import {
  fetchWeatherForLocation,
  PRESET_LOCATIONS,
  reverseGeocode,
} from './services/weatherApi';
import type { LocationResult, UnitSystem, WeatherBundle } from './types/weather';

const STORAGE_UNIT_KEY = 'stratus:unit';
const STORAGE_LOCATIONS_KEY = 'stratus:recentLocations';
const STORAGE_ACTIVE_KEY = 'stratus:activeLocation';

function readStoredUnit(): UnitSystem {
  try {
    const saved = window.localStorage.getItem(STORAGE_UNIT_KEY);
    if (saved === 'metric' || saved === 'imperial') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'imperial';
}

function readStoredLocations(): LocationResult[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_LOCATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocationResult[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return PRESET_LOCATIONS;
}

function readStoredActiveLocation(): LocationResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_ACTIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocationResult;
      if (parsed && typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return PRESET_LOCATIONS[0];
}

export default function App() {
  const [unit, setUnit] = useState<UnitSystem>(readStoredUnit);
  const [recentLocations, setRecentLocations] = useState<LocationResult[]>(readStoredLocations);
  const [activeLocation, setActiveLocation] = useState<LocationResult>(readStoredActiveLocation);
  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadWeather = useCallback(async (location: LocationResult, backgroundRefresh = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (backgroundRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const nextBundle = await fetchWeatherForLocation(location, controller.signal);
      setBundle(nextBundle);
      setSelectedDateKey(nextBundle.daily[0]?.dateKey ?? '');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve live weather telemetry for this location.'
        );
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(activeLocation, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [activeLocation, loadWeather]);

  function handleUnitChange(nextUnit: UnitSystem) {
    setUnit(nextUnit);
    try {
      window.localStorage.setItem(STORAGE_UNIT_KEY, nextUnit);
    } catch {
      // Ignore storage errors
    }
  }

  function handleSelectLocation(location: LocationResult) {
    setGeoNotice(null);
    setActiveLocation(location);
    setRecentLocations((prev) => {
      const filtered = prev.filter((item) => item.id !== location.id);
      const updated = [location, ...filtered].slice(0, 6);
      try {
        window.localStorage.setItem(STORAGE_LOCATIONS_KEY, JSON.stringify(updated));
        window.localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(location));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }

  function handleUseCurrentLocation() {
    setGeoNotice(null);
    if (!navigator.geolocation) {
      setGeoNotice('Browser geolocation is unavailable. Use the search bar to enter a city.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const resolved = await reverseGeocode(position.coords.latitude, position.coords.longitude);
          handleSelectLocation(resolved);
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
        setGeoNotice('Location access was declined or timed out. Search any city above instead.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar onUseCurrentLocation={handleUseCurrentLocation} isLocating={isLocating} />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        <LocationSearchBar
          activeLocation={activeLocation}
          recentLocations={recentLocations}
          unit={unit}
          onSelectLocation={handleSelectLocation}
          onUnitChange={handleUnitChange}
          onRefresh={() => loadWeather(activeLocation, true)}
          isRefreshing={isRefreshing}
        />

        {geoNotice && (
          <div
            role="status"
            className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-amber-900"
          >
            <span>{geoNotice}</span>
            <button
              type="button"
              onClick={() => setGeoNotice(null)}
              className="font-medium underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && !isLoading && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="font-display text-sm font-semibold text-rose-900">
                  Weather data unavailable
                </h2>
                <p className="text-xs text-rose-800">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadWeather(activeLocation, false)}
              className="px-4 py-2 min-h-[40px] bg-rose-700 hover:bg-rose-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry request
            </button>
          </div>
        )}

        {isLoading && (
          <div aria-busy="true" aria-label="Loading live weather telemetry" className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 h-[244px] animate-pulse space-y-6">
                <div className="flex justify-between">
                  <div className="space-y-2.5 w-2/3">
                    <div className="h-3 bg-slate-200 rounded w-48" />
                    <div className="h-8 bg-slate-200 rounded w-64" />
                    <div className="h-4 bg-slate-100 rounded w-56" />
                  </div>
                  <div className="h-14 w-28 bg-slate-200 rounded" />
                </div>
                <div className="border-t border-slate-100 pt-5 grid grid-cols-4 gap-4">
                  <div className="h-12 bg-slate-100 rounded" />
                  <div className="h-12 bg-slate-100 rounded" />
                  <div className="h-12 bg-slate-100 rounded" />
                  <div className="h-12 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 h-[244px] animate-pulse space-y-4">
                <div className="h-5 bg-slate-200 rounded w-36" />
                <div className="h-10 bg-slate-200 rounded w-44" />
                <div className="h-2 bg-slate-100 rounded w-full" />
                <div className="h-12 bg-slate-100 rounded w-full" />
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl h-16 animate-pulse" />
            <div className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
          </div>
        )}

        {!isLoading && bundle && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7 flex">
                <div className="w-full flex flex-col">
                  <CurrentConditionsCard bundle={bundle} unit={unit} />
                </div>
              </div>
              <div className="lg:col-span-5 flex">
                <div className="w-full flex flex-col">
                  <AirQualityCard airQuality={bundle.airQuality} />
                </div>
              </div>
            </div>

            <SevereAlertsSection alerts={bundle.alerts} locationName={bundle.location.name} />

            <FiveDayForecast
              daily={bundle.daily}
              hourly={bundle.hourly}
              selectedDateKey={selectedDateKey}
              onSelectDay={setSelectedDateKey}
              unit={unit}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>Stratus Weather</span>
          <span>Live meteorological &amp; air quality data via Open-Meteo and National Weather Service</span>
        </div>
      </footer>
    </div>
  );
}
