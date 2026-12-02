import type { LocationResult, WeatherBundle } from '../types/weather';
import {
  normalizeWeatherBundle,
  type RawNwsFeature,
  type RawOpenMeteoAirQuality,
  type RawOpenMeteoForecast,
} from '../utils/weatherLogic';

export const PRESET_LOCATIONS: LocationResult[] = [
  {
    id: 'san-francisco-us',
    name: 'San Francisco',
    region: 'California',
    country: 'United States',
    countryCode: 'US',
    latitude: 37.7749,
    longitude: -122.4194,
    timezone: 'America/Los_Angeles',
  },
  {
    id: 'new-york-us',
    name: 'New York',
    region: 'New York',
    country: 'United States',
    countryCode: 'US',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
  },
  {
    id: 'london-gb',
    name: 'London',
    region: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
  },
  {
    id: 'tokyo-jp',
    name: 'Tokyo',
    region: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
  },
  {
    id: 'miami-us',
    name: 'Miami',
    region: 'Florida',
    country: 'United States',
    countryCode: 'US',
    latitude: 25.7617,
    longitude: -80.1918,
    timezone: 'America/New_York',
  },
];

interface GeocodingApiResponse {
  results?: Array<{
    id: number;
    name: string;
    admin1?: string;
    country?: string;
    country_code?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  }>;
}

export async function searchLocations(query: string, signal?: AbortSignal): Promise<LocationResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) {
    throw new Error(`Location lookup failed (${res.status}).`);
  }

  const data = (await res.json()) as GeocodingApiResponse;
  if (!Array.isArray(data.results)) return [];

  return data.results.map((item) => ({
    id: `${item.id}-${item.latitude.toFixed(2)}-${item.longitude.toFixed(2)}`,
    name: item.name,
    region: item.admin1,
    country: item.country ?? '',
    countryCode: item.country_code,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone ?? 'auto',
  }));
}

export async function reverseGeocode(lat: number, lon: number): Promise<LocationResult> {
  const fallback: LocationResult = {
    id: `coords-${lat.toFixed(3)}-${lon.toFixed(3)}`,
    name: `Current Location`,
    region: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
    country: '',
    latitude: lat,
    longitude: lon,
    timezone: 'auto',
  };

  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
    const res = await fetch(url);
    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
      countryCode?: string;
    };
    const cityName = data.city || data.locality || 'Current Location';
    return {
      id: `geo-${lat.toFixed(3)}-${lon.toFixed(3)}`,
      name: cityName,
      region: data.principalSubdivision || undefined,
      country: data.countryName || '',
      countryCode: data.countryCode || undefined,
      latitude: lat,
      longitude: lon,
      timezone: 'auto',
    };
  } catch {
    return fallback;
  }
}

export async function fetchWeatherForLocation(
  location: LocationResult,
  signal?: AbortSignal
): Promise<WeatherBundle> {
  const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
  forecastUrl.searchParams.set('latitude', location.latitude.toString());
  forecastUrl.searchParams.set('longitude', location.longitude.toString());
  forecastUrl.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
    ].join(',')
  );
  forecastUrl.searchParams.set(
    'hourly',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'precipitation_probability',
      'weather_code',
      'wind_speed_10m',
      'uv_index',
    ].join(',')
  );
  forecastUrl.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'wind_gusts_10m_max',
      'relative_humidity_2m_mean',
    ].join(',')
  );
  forecastUrl.searchParams.set('forecast_days', '5');
  forecastUrl.searchParams.set('timezone', 'auto');

  const airUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  airUrl.searchParams.set('latitude', location.latitude.toString());
  airUrl.searchParams.set('longitude', location.longitude.toString());
  airUrl.searchParams.set(
    'current',
    ['us_aqi', 'european_aqi', 'pm10', 'pm2_5', 'carbon_monoxide', 'nitrogen_dioxide', 'sulphur_dioxide', 'ozone', 'uv_index'].join(',')
  );
  airUrl.searchParams.set('hourly', 'us_aqi');
  airUrl.searchParams.set('forecast_days', '2');
  airUrl.searchParams.set('timezone', 'auto');

  const isLikelyUsLocation =
    location.countryCode === 'US' ||
    (!location.countryCode &&
      location.latitude >= 17 &&
      location.latitude <= 72 &&
      location.longitude >= -180 &&
      location.longitude <= -64);

  const nwsUrl = `https://api.weather.gov/alerts/active?point=${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}`;

  const [forecastRes, airRes, nwsRes] = await Promise.allSettled([
    fetch(forecastUrl.toString(), { signal }),
    fetch(airUrl.toString(), { signal }),
    isLikelyUsLocation
      ? fetch(nwsUrl, {
          signal,
          headers: { Accept: 'application/geo+json' },
        })
      : Promise.resolve(null),
  ]);

  if (forecastRes.status === 'rejected') {
    throw forecastRes.reason;
  }
  if (!forecastRes.value.ok) {
    throw new Error(`Unable to fetch weather forecast (${forecastRes.value.status}).`);
  }

  const forecastJson = (await forecastRes.value.json()) as RawOpenMeteoForecast;

  let airQualityJson: RawOpenMeteoAirQuality | null = null;
  if (airRes.status === 'fulfilled' && airRes.value.ok) {
    airQualityJson = (await airRes.value.json()) as RawOpenMeteoAirQuality;
  }

  let nwsFeatures: RawNwsFeature[] | undefined;
  if (nwsRes.status === 'fulfilled' && nwsRes.value && nwsRes.value.ok) {
    try {
      const nwsJson = (await nwsRes.value.json()) as { features?: RawNwsFeature[] };
      nwsFeatures = nwsJson.features;
    } catch {
      nwsFeatures = undefined;
    }
  }

  return normalizeWeatherBundle({
    location,
    forecast: forecastJson,
    airQualityRaw: airQualityJson,
    nwsFeatures,
  });
}
