import type {
  AirQualityData,
  AlertSeverity,
  AqiClassification,
  CurrentWeather,
  DailyForecastItem,
  HourlyForecastPoint,
  LocationResult,
  UnitSystem,
  WeatherAlert,
  WeatherBundle,
  WeatherIconKey,
} from '../types/weather';

export function celsiusToFahrenheit(c: number): number {
  return (c * 9) / 5 + 32;
}

export function formatTempValue(tempC: number, unit: UnitSystem): number {
  const raw = unit === 'imperial' ? celsiusToFahrenheit(tempC) : tempC;
  return Math.round(raw);
}

export function formatTemp(tempC: number, unit: UnitSystem): string {
  return `${formatTempValue(tempC, unit)}°${unit === 'imperial' ? 'F' : 'C'}`;
}

export function kmhToMph(kmh: number): number {
  return kmh * 0.621371;
}

export function formatWindValue(kmh: number, unit: UnitSystem): number {
  const raw = unit === 'imperial' ? kmhToMph(kmh) : kmh;
  return Math.round(raw);
}

export function formatWindSpeed(kmh: number, unit: UnitSystem): string {
  return `${formatWindValue(kmh, unit)} ${unit === 'imperial' ? 'mph' : 'km/h'}`;
}

export function formatPrecipAmount(mm: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    const inches = mm * 0.0393701;
    return `${inches.toFixed(2)} in`;
  }
  return `${mm.toFixed(1)} mm`;
}

export function getCompassDirection(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(normalized / 22.5) % 16;
  return directions[index];
}

export interface WeatherCodeInfo {
  label: string;
  icon: WeatherIconKey;
  isSevere: boolean;
}

export function describeWeatherCode(code: number, isDay = true): WeatherCodeInfo {
  switch (code) {
    case 0:
      return { label: 'Clear Sky', icon: isDay ? 'sun' : 'moon', isSevere: false };
    case 1:
      return { label: 'Mainly Clear', icon: isDay ? 'sun' : 'moon', isSevere: false };
    case 2:
      return { label: 'Partly Cloudy', icon: 'partly-cloudy', isSevere: false };
    case 3:
      return { label: 'Overcast', icon: 'cloud', isSevere: false };
    case 45:
    case 48:
      return { label: 'Foggy', icon: 'fog', isSevere: false };
    case 51:
    case 53:
    case 55:
      return { label: 'Drizzle', icon: 'drizzle', isSevere: false };
    case 56:
    case 57:
      return { label: 'Freezing Drizzle', icon: 'sleet', isSevere: true };
    case 61:
    case 63:
      return { label: 'Rain', icon: 'rain', isSevere: false };
    case 65:
      return { label: 'Heavy Rain', icon: 'heavy-rain', isSevere: true };
    case 66:
    case 67:
      return { label: 'Freezing Rain', icon: 'sleet', isSevere: true };
    case 71:
    case 73:
      return { label: 'Snow', icon: 'snow', isSevere: false };
    case 75:
      return { label: 'Heavy Snow', icon: 'snow', isSevere: true };
    case 77:
      return { label: 'Snow Grains', icon: 'snow', isSevere: false };
    case 80:
    case 81:
      return { label: 'Rain Showers', icon: 'rain', isSevere: false };
    case 82:
      return { label: 'Violent Rain Showers', icon: 'heavy-rain', isSevere: true };
    case 85:
      return { label: 'Snow Showers', icon: 'snow', isSevere: false };
    case 86:
      return { label: 'Heavy Snow Showers', icon: 'snow', isSevere: true };
    case 95:
      return { label: 'Thunderstorm', icon: 'thunderstorm', isSevere: true };
    case 96:
    case 99:
      return { label: 'Thunderstorm with Hail', icon: 'thunderstorm', isSevere: true };
    default:
      return { label: 'Variable Conditions', icon: 'cloud', isSevere: false };
  }
}

export function classifyUsAqi(aqi: number | null): AqiClassification {
  if (aqi === null || Number.isNaN(aqi)) {
    return {
      category: 'Unavailable',
      guidance: 'Air quality telemetry is currently unavailable for this location.',
      tone: 'good',
      scalePercent: 0,
    };
  }

  const clamped = Math.max(0, Math.min(500, Math.round(aqi)));
  const scalePercent = Math.min(100, Math.max(2, Math.round((clamped / 300) * 100)));

  if (clamped <= 50) {
    return {
      category: 'Good',
      guidance: 'Air quality is satisfactory and poses little or no risk.',
      tone: 'good',
      scalePercent,
    };
  }
  if (clamped <= 100) {
    return {
      category: 'Moderate',
      guidance: 'Acceptable air quality; sensitive individuals should watch for symptoms.',
      tone: 'moderate',
      scalePercent,
    };
  }
  if (clamped <= 150) {
    return {
      category: 'Unhealthy for Sensitive Groups',
      guidance: 'Active children, older adults, and people with lung disease should reduce prolonged outdoor exertion.',
      tone: 'sensitive',
      scalePercent,
    };
  }
  if (clamped <= 200) {
    return {
      category: 'Unhealthy',
      guidance: 'Everyone may begin to experience health effects; limit prolonged outdoor exertion.',
      tone: 'unhealthy',
      scalePercent,
    };
  }
  if (clamped <= 300) {
    return {
      category: 'Very Unhealthy',
      guidance: 'Health alert: everyone should avoid prolonged or heavy outdoor exertion.',
      tone: 'very-unhealthy',
      scalePercent,
    };
  }
  return {
    category: 'Hazardous',
    guidance: 'Emergency conditions: remain indoors with filtered air and avoid outdoor activity.',
    tone: 'hazardous',
    scalePercent: 100,
  };
}

export function formatIsoDayLabel(dateKey: string, index: number): { dayLabel: string; shortDateLabel: string } {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return { dayLabel: dateKey, shortDateLabel: dateKey };
  }
  const [year, month, day] = parts;
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(utcDate);
  const shortDateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(utcDate);

  return {
    dayLabel: index === 0 ? 'Today' : weekday,
    shortDateLabel,
  };
}

export function formatHourFromLocalIso(localIso: string): string {
  const timePart = localIso.split('T')[1] ?? '';
  const hourStr = timePart.split(':')[0];
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return localIso;
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

export function formatClockTimeFromLocalIso(localIso: string): string {
  const timePart = localIso.split('T')[1] ?? '';
  const [hourStr, minStr = '00'] = timePart.split(':');
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return localIso;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minStr.slice(0, 2)} ${suffix}`;
}

export function formatCurrentClockInTimezone(timezone: string, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(now);
  } catch {
    return now.toUTCString();
  }
}

export function mapNwsSeverity(rawSeverity?: string): AlertSeverity {
  const val = (rawSeverity ?? '').toLowerCase();
  if (val === 'extreme') return 'Extreme';
  if (val === 'severe') return 'Severe';
  if (val === 'moderate') return 'Moderate';
  return 'Advisory';
}

export interface RawNwsFeature {
  id?: string;
  properties?: {
    id?: string;
    event?: string;
    severity?: string;
    headline?: string;
    description?: string;
    instruction?: string | null;
    effective?: string;
    expires?: string;
  };
}

export function parseNwsAlerts(features: RawNwsFeature[] | undefined): WeatherAlert[] {
  if (!Array.isArray(features)) return [];
  const seen = new Set<string>();
  const alerts: WeatherAlert[] = [];

  for (const feature of features) {
    const props = feature.properties;
    if (!props?.event) continue;
    const dedupKey = `${props.event}:${props.expires ?? ''}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    alerts.push({
      id: props.id ?? feature.id ?? dedupKey,
      event: props.event,
      severity: mapNwsSeverity(props.severity),
      source: 'NWS',
      headline: props.headline ?? props.event,
      description: props.description ?? 'Official National Weather Service bulletin.',
      instruction: props.instruction ?? undefined,
      effectiveIso: props.effective,
      expiresIso: props.expires,
    });
  }

  return alerts;
}

export function deriveMeteorologicalAlerts(
  current: CurrentWeather,
  daily: DailyForecastItem[],
  airQuality: AirQualityData
): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];
  const codeInfo = describeWeatherCode(current.weatherCode, current.isDay);

  if (current.weatherCode === 96 || current.weatherCode === 99) {
    alerts.push({
      id: 'meteo-hail-storm',
      event: 'Severe Thunderstorm & Hail Advisory',
      severity: 'Severe',
      source: 'Meteorological Monitor',
      headline: `Active ${codeInfo.label.toLowerCase()} detected in current conditions.`,
      description: 'Live atmospheric telemetry indicates convective storm activity with potential hail and sudden wind gusts.',
      instruction: 'Seek shelter indoors away from windows and avoid open areas.',
    });
  } else if (current.weatherCode === 95) {
    alerts.push({
      id: 'meteo-thunderstorm',
      event: 'Thunderstorm Advisory',
      severity: 'Moderate',
      source: 'Meteorological Monitor',
      headline: 'Active thunderstorm conditions reported at observation station.',
      description: 'Lightning, localized downpours, and gusty winds are possible in the immediate area.',
      instruction: 'Monitor local radar and move indoors if thunder is audible.',
    });
  } else if ([56, 57, 66, 67].includes(current.weatherCode)) {
    alerts.push({
      id: 'meteo-freezing-precip',
      event: 'Freezing Precipitation Advisory',
      severity: 'Severe',
      source: 'Meteorological Monitor',
      headline: `${codeInfo.label} observed (${Math.round(current.temperatureC)}°C / ${Math.round(celsiusToFahrenheit(current.temperatureC))}°F).`,
      description: 'Surface glaze and icy road conditions are likely due to freezing precipitation.',
      instruction: 'Exercise caution when walking or driving on untreated surfaces.',
    });
  }

  const peakGustKmh = Math.max(current.windGustsKmh, daily[0]?.windGustsMaxKmh ?? 0);
  if (peakGustKmh >= 75) {
    alerts.push({
      id: 'meteo-high-wind',
      event: 'High Wind Warning',
      severity: 'Severe',
      source: 'Meteorological Monitor',
      headline: `Damaging wind gusts up to ${Math.round(peakGustKmh)} km/h (${Math.round(kmhToMph(peakGustKmh))} mph) forecast.`,
      description: 'Strong gusts may down unsecured objects, tree limbs, and affect high-profile vehicles.',
      instruction: 'Secure loose outdoor items and use caution on exposed roadways.',
    });
  } else if (peakGustKmh >= 55) {
    alerts.push({
      id: 'meteo-wind-advisory',
      event: 'Wind Advisory',
      severity: 'Advisory',
      source: 'Meteorological Monitor',
      headline: `Strong wind gusts reaching ${Math.round(peakGustKmh)} km/h (${Math.round(kmhToMph(peakGustKmh))} mph).`,
      description: 'Breezy to windy conditions may cause difficult travel for lightweight or high-profile vehicles.',
    });
  }

  if (current.apparentTemperatureC >= 40) {
    alerts.push({
      id: 'meteo-extreme-heat',
      event: 'Excessive Heat Advisory',
      severity: 'Severe',
      source: 'Meteorological Monitor',
      headline: `Heat index feels like ${Math.round(current.apparentTemperatureC)}°C (${Math.round(celsiusToFahrenheit(current.apparentTemperatureC))}°F).`,
      description: 'Prolonged exposure to elevated heat and humidity increases the risk of heat-related illness.',
      instruction: 'Stay hydrated and limit strenuous outdoor activity during peak afternoon hours.',
    });
  } else if (current.apparentTemperatureC <= -18) {
    alerts.push({
      id: 'meteo-extreme-cold',
      event: 'Extreme Cold Advisory',
      severity: 'Severe',
      source: 'Meteorological Monitor',
      headline: `Wind chill feels like ${Math.round(current.apparentTemperatureC)}°C (${Math.round(celsiusToFahrenheit(current.apparentTemperatureC))}°F).`,
      description: 'Dangerously cold wind chills can cause frostbite on exposed skin in short periods.',
      instruction: 'Wear insulated layers and cover exposed skin outdoors.',
    });
  }

  if (airQuality.usAqi !== null && airQuality.usAqi >= 151) {
    const aqiInfo = classifyUsAqi(airQuality.usAqi);
    alerts.push({
      id: 'meteo-aqi-alert',
      event: `Air Quality Alert (${aqiInfo.category})`,
      severity: airQuality.usAqi >= 201 ? 'Severe' : 'Moderate',
      source: 'Meteorological Monitor',
      headline: `US Air Quality Index reached ${Math.round(airQuality.usAqi)}.`,
      description: aqiInfo.guidance,
    });
  }

  return alerts;
}

export interface RawOpenMeteoForecast {
  timezone?: string;
  utc_offset_seconds?: number;
  current?: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    surface_pressure: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
    wind_speed_10m: number[];
    uv_index?: number[];
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    wind_gusts_10m_max: number[];
    relative_humidity_2m_mean?: number[];
  };
}

export interface RawOpenMeteoAirQuality {
  current?: {
    us_aqi?: number | null;
    european_aqi?: number | null;
    pm10?: number | null;
    pm2_5?: number | null;
    carbon_monoxide?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
    uv_index?: number | null;
  };
  hourly?: {
    time: string[];
    us_aqi?: Array<number | null>;
  };
}

export function normalizeWeatherBundle(params: {
  location: LocationResult;
  forecast: RawOpenMeteoForecast;
  airQualityRaw?: RawOpenMeteoAirQuality | null;
  nwsFeatures?: RawNwsFeature[];
  fetchedAtIso?: string;
}): WeatherBundle {
  const { location, forecast, airQualityRaw, nwsFeatures, fetchedAtIso = new Date().toISOString() } = params;
  const cur = forecast.current;
  if (!cur) {
    throw new Error('Forecast response missing current conditions.');
  }

  const current: CurrentWeather = {
    temperatureC: cur.temperature_2m,
    apparentTemperatureC: cur.apparent_temperature,
    humidityPercent: cur.relative_humidity_2m,
    windSpeedKmh: cur.wind_speed_10m,
    windGustsKmh: cur.wind_gusts_10m,
    windDirectionDeg: cur.wind_direction_10m,
    pressureHpa: cur.surface_pressure,
    cloudCoverPercent: cur.cloud_cover,
    precipitationMm: cur.precipitation,
    weatherCode: cur.weather_code,
    isDay: cur.is_day === 1,
    observedAtIso: cur.time,
  };

  const hourly: HourlyForecastPoint[] = [];
  const h = forecast.hourly;
  if (h?.time?.length) {
    for (let i = 0; i < h.time.length; i++) {
      const timeIso = h.time[i];
      hourly.push({
        timeIso,
        dateKey: timeIso.split('T')[0] ?? '',
        hourLabel: formatHourFromLocalIso(timeIso),
        temperatureC: h.temperature_2m[i] ?? cur.temperature_2m,
        humidityPercent: h.relative_humidity_2m[i] ?? cur.relative_humidity_2m,
        windSpeedKmh: h.wind_speed_10m[i] ?? cur.wind_speed_10m,
        precipitationProbPercent: h.precipitation_probability[i] ?? 0,
        weatherCode: h.weather_code[i] ?? cur.weather_code,
        uvIndex: h.uv_index?.[i] ?? 0,
      });
    }
  }

  const d = forecast.daily;
  const daily: DailyForecastItem[] = [];
  if (d?.time?.length) {
    const count = Math.min(5, d.time.length);
    for (let i = 0; i < count; i++) {
      const dateKey = d.time[i];
      const { dayLabel, shortDateLabel } = formatIsoDayLabel(dateKey, i);
      let humidityMean = d.relative_humidity_2m_mean?.[i];
      if (humidityMean === undefined || humidityMean === null || Number.isNaN(humidityMean)) {
        const dayHours = hourly.filter((pt) => pt.dateKey === dateKey);
        humidityMean = dayHours.length
          ? Math.round(dayHours.reduce((acc, pt) => acc + pt.humidityPercent, 0) / dayHours.length)
          : cur.relative_humidity_2m;
      }

      daily.push({
        dateKey,
        dayLabel,
        shortDateLabel,
        weatherCode: d.weather_code[i] ?? cur.weather_code,
        tempMaxC: d.temperature_2m_max[i] ?? cur.temperature_2m,
        tempMinC: d.temperature_2m_min[i] ?? cur.temperature_2m,
        humidityMeanPercent: Math.round(humidityMean),
        windSpeedMaxKmh: d.wind_speed_10m_max[i] ?? cur.wind_speed_10m,
        windGustsMaxKmh: d.wind_gusts_10m_max[i] ?? cur.wind_gusts_10m,
        precipitationProbMaxPercent: d.precipitation_probability_max[i] ?? 0,
        precipitationSumMm: d.precipitation_sum[i] ?? 0,
        uvIndexMax: d.uv_index_max[i] ?? 0,
        sunriseIso: d.sunrise[i] ?? '',
        sunsetIso: d.sunset[i] ?? '',
      });
    }
  }

  const aqCur = airQualityRaw?.current;
  const hourlyUsAqi: Array<{ timeIso: string; value: number }> = [];
  if (airQualityRaw?.hourly?.time && airQualityRaw.hourly.us_aqi) {
    for (let i = 0; i < Math.min(24, airQualityRaw.hourly.time.length); i++) {
      const val = airQualityRaw.hourly.us_aqi[i];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        hourlyUsAqi.push({ timeIso: airQualityRaw.hourly.time[i], value: val });
      }
    }
  }

  const airQuality: AirQualityData = {
    usAqi: aqCur?.us_aqi ?? null,
    europeanAqi: aqCur?.european_aqi ?? null,
    pm25: aqCur?.pm2_5 ?? null,
    pm10: aqCur?.pm10 ?? null,
    ozone: aqCur?.ozone ?? null,
    nitrogenDioxide: aqCur?.nitrogen_dioxide ?? null,
    sulphurDioxide: aqCur?.sulphur_dioxide ?? null,
    carbonMonoxide: aqCur?.carbon_monoxide ?? null,
    uvIndex: aqCur?.uv_index ?? null,
    hourlyUsAqi,
  };

  const nwsAlerts = parseNwsAlerts(nwsFeatures);
  const meteoAlerts = deriveMeteorologicalAlerts(current, daily, airQuality);
  const alerts: WeatherAlert[] = nwsAlerts.length > 0 ? [...nwsAlerts, ...meteoAlerts] : meteoAlerts;

  return {
    location: {
      ...location,
      timezone: forecast.timezone ?? location.timezone,
    },
    timezone: forecast.timezone ?? location.timezone,
    utcOffsetSeconds: forecast.utc_offset_seconds ?? 0,
    fetchedAtIso,
    current,
    daily,
    hourly,
    airQuality,
    alerts,
  };
}
