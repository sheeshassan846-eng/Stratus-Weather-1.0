export type UnitSystem = 'imperial' | 'metric';

export type WeatherIconKey =
  | 'sun'
  | 'moon'
  | 'partly-cloudy'
  | 'cloud'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy-rain'
  | 'snow'
  | 'sleet'
  | 'thunderstorm';

export interface LocationResult {
  id: string;
  name: string;
  region?: string;
  country: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface CurrentWeather {
  temperatureC: number;
  apparentTemperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  windGustsKmh: number;
  windDirectionDeg: number;
  pressureHpa: number;
  cloudCoverPercent: number;
  precipitationMm: number;
  weatherCode: number;
  isDay: boolean;
  observedAtIso: string;
}

export interface HourlyForecastPoint {
  timeIso: string;
  dateKey: string;
  hourLabel: string;
  temperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  precipitationProbPercent: number;
  weatherCode: number;
  uvIndex: number;
}

export interface DailyForecastItem {
  dateKey: string;
  dayLabel: string;
  shortDateLabel: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  humidityMeanPercent: number;
  windSpeedMaxKmh: number;
  windGustsMaxKmh: number;
  precipitationProbMaxPercent: number;
  precipitationSumMm: number;
  uvIndexMax: number;
  sunriseIso: string;
  sunsetIso: string;
}

export type AqiTone =
  | 'good'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'very-unhealthy'
  | 'hazardous';

export interface AqiClassification {
  category: string;
  guidance: string;
  tone: AqiTone;
  scalePercent: number;
}

export interface AirQualityData {
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogenDioxide: number | null;
  sulphurDioxide: number | null;
  carbonMonoxide: number | null;
  uvIndex: number | null;
  hourlyUsAqi: Array<{ timeIso: string; value: number }>;
}

export type AlertSeverity = 'Extreme' | 'Severe' | 'Moderate' | 'Advisory';

export interface WeatherAlert {
  id: string;
  event: string;
  severity: AlertSeverity;
  source: 'NWS' | 'Meteorological Monitor';
  headline: string;
  description: string;
  instruction?: string;
  effectiveIso?: string;
  expiresIso?: string;
}

export interface WeatherBundle {
  location: LocationResult;
  timezone: string;
  utcOffsetSeconds: number;
  fetchedAtIso: string;
  current: CurrentWeather;
  daily: DailyForecastItem[];
  hourly: HourlyForecastPoint[];
  airQuality: AirQualityData;
  alerts: WeatherAlert[];
}
