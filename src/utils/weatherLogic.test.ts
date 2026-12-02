import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyUsAqi,
  deriveMeteorologicalAlerts,
  describeWeatherCode,
  formatHourFromLocalIso,
  formatIsoDayLabel,
  formatTemp,
  formatWindSpeed,
  getCompassDirection,
  normalizeWeatherBundle,
  parseNwsAlerts,
} from './weatherLogic';
import type { AirQualityData, CurrentWeather, DailyForecastItem, LocationResult } from '../types/weather';

test('temperature and wind formatting converts accurately between metric and imperial', () => {
  assert.equal(formatTemp(0, 'metric'), '0°C');
  assert.equal(formatTemp(0, 'imperial'), '32°F');
  assert.equal(formatTemp(20, 'imperial'), '68°F');
  assert.equal(formatWindSpeed(100, 'metric'), '100 km/h');
  assert.equal(formatWindSpeed(100, 'imperial'), '62 mph');
});

test('getCompassDirection maps degrees to 16-point compass rose', () => {
  assert.equal(getCompassDirection(0), 'N');
  assert.equal(getCompassDirection(90), 'E');
  assert.equal(getCompassDirection(180), 'S');
  assert.equal(getCompassDirection(270), 'W');
  assert.equal(getCompassDirection(315), 'NW');
  assert.equal(getCompassDirection(-90), 'W');
});

test('describeWeatherCode classifies day/night clear and severe thunderstorm codes', () => {
  assert.deepEqual(describeWeatherCode(0, true), { label: 'Clear Sky', icon: 'sun', isSevere: false });
  assert.deepEqual(describeWeatherCode(0, false), { label: 'Clear Sky', icon: 'moon', isSevere: false });
  const storm = describeWeatherCode(99, true);
  assert.equal(storm.isSevere, true);
  assert.equal(storm.icon, 'thunderstorm');
});

test('classifyUsAqi classifies all 6 US EPA AQI bands accurately', () => {
  assert.equal(classifyUsAqi(28).category, 'Good');
  assert.equal(classifyUsAqi(75).category, 'Moderate');
  assert.equal(classifyUsAqi(125).category, 'Unhealthy for Sensitive Groups');
  assert.equal(classifyUsAqi(175).category, 'Unhealthy');
  assert.equal(classifyUsAqi(240).category, 'Very Unhealthy');
  assert.equal(classifyUsAqi(350).category, 'Hazardous');
  assert.equal(classifyUsAqi(null).category, 'Unavailable');
});

test('parseNwsAlerts deduplicates and maps NWS severity levels', () => {
  const alerts = parseNwsAlerts([
    {
      id: 'nws-1',
      properties: {
        id: 'nws-1',
        event: 'Severe Thunderstorm Warning',
        severity: 'Severe',
        headline: 'Severe Thunderstorm Warning issued',
        description: 'Damaging winds and hail expected.',
        instruction: 'Move to an interior room.',
        expires: '2026-11-15T23:00:00Z',
      },
    },
    {
      id: 'nws-1-dup',
      properties: {
        id: 'nws-1-dup',
        event: 'Severe Thunderstorm Warning',
        severity: 'Severe',
        expires: '2026-11-15T23:00:00Z',
      },
    },
  ]);

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].severity, 'Severe');
  assert.equal(alerts[0].source, 'NWS');
  assert.equal(alerts[0].instruction, 'Move to an interior room.');
});

test('deriveMeteorologicalAlerts detects high gusts, severe storms, and high AQI', () => {
  const current: CurrentWeather = {
    temperatureC: 18,
    apparentTemperatureC: 18,
    humidityPercent: 72,
    windSpeedKmh: 45,
    windGustsKmh: 82,
    windDirectionDeg: 240,
    pressureHpa: 1004,
    cloudCoverPercent: 90,
    precipitationMm: 4.5,
    weatherCode: 95,
    isDay: true,
    observedAtIso: '2026-11-15T14:00',
  };
  const daily: DailyForecastItem[] = [
    {
      dateKey: '2026-11-15',
      dayLabel: 'Today',
      shortDateLabel: 'Nov 15',
      weatherCode: 95,
      tempMaxC: 20,
      tempMinC: 12,
      humidityMeanPercent: 70,
      windSpeedMaxKmh: 48,
      windGustsMaxKmh: 82,
      precipitationProbMaxPercent: 85,
      precipitationSumMm: 12,
      uvIndexMax: 4,
      sunriseIso: '2026-11-15T06:45',
      sunsetIso: '2026-11-15T17:00',
    },
  ];
  const aqi: AirQualityData = {
    usAqi: 165,
    europeanAqi: 85,
    pm25: 72,
    pm10: 95,
    ozone: 40,
    nitrogenDioxide: 25,
    sulphurDioxide: 4,
    carbonMonoxide: 320,
    uvIndex: 4,
    hourlyUsAqi: [],
  };

  const alerts = deriveMeteorologicalAlerts(current, daily, aqi);
  const events = alerts.map((a) => a.event);
  assert.ok(events.includes('Thunderstorm Advisory'));
  assert.ok(events.includes('High Wind Warning'));
  assert.ok(events.some((e) => e.startsWith('Air Quality Alert')));
});

test('normalizeWeatherBundle builds a 5-day forecast and calculates mean humidity fallback', () => {
  const location: LocationResult = {
    id: 'sf',
    name: 'San Francisco',
    region: 'California',
    country: 'United States',
    latitude: 37.7749,
    longitude: -122.4194,
    timezone: 'America/Los_Angeles',
  };

  const bundle = normalizeWeatherBundle({
    location,
    forecast: {
      timezone: 'America/Los_Angeles',
      utc_offset_seconds: -28800,
      current: {
        time: '2026-11-15T14:00',
        temperature_2m: 16.4,
        relative_humidity_2m: 68,
        apparent_temperature: 15.8,
        is_day: 1,
        precipitation: 0,
        weather_code: 2,
        cloud_cover: 40,
        surface_pressure: 1016,
        wind_speed_10m: 19,
        wind_direction_10m: 285,
        wind_gusts_10m: 31,
      },
      hourly: {
        time: ['2026-11-15T13:00', '2026-11-15T14:00'],
        temperature_2m: [15.5, 16.4],
        relative_humidity_2m: [70, 60],
        precipitation_probability: [10, 15],
        weather_code: [2, 2],
        wind_speed_10m: [18, 19],
        uv_index: [3.2, 3.8],
      },
      daily: {
        time: ['2026-11-15', '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'],
        weather_code: [2, 1, 61, 3, 0, 0],
        temperature_2m_max: [18, 19, 15, 16, 20, 21],
        temperature_2m_min: [11, 10, 9, 10, 11, 12],
        sunrise: ['2026-11-15T06:50', '2026-11-16T06:51', '2026-11-17T06:52', '2026-11-18T06:53', '2026-11-19T06:54', '2026-11-20T06:55'],
        sunset: ['2026-11-15T16:58', '2026-11-16T16:57', '2026-11-17T16:56', '2026-11-18T16:56', '2026-11-19T16:55', '2026-11-20T16:55'],
        uv_index_max: [4, 4, 2, 3, 5, 5],
        precipitation_sum: [0, 0, 8.4, 0.2, 0, 0],
        precipitation_probability_max: [15, 10, 80, 25, 5, 5],
        wind_speed_10m_max: [22, 18, 30, 20, 14, 15],
        wind_gusts_10m_max: [35, 28, 48, 31, 22, 24],
      },
    },
    airQualityRaw: {
      current: {
        us_aqi: 34,
        pm2_5: 7.2,
        pm10: 14.1,
        ozone: 58,
      },
    },
  });

  assert.equal(bundle.daily.length, 5);
  assert.equal(bundle.daily[0].dayLabel, 'Today');
  assert.equal(bundle.daily[0].humidityMeanPercent, 65);
  assert.equal(bundle.airQuality.usAqi, 34);
  assert.equal(formatHourFromLocalIso('2026-11-15T14:00'), '2 PM');
  assert.deepEqual(formatIsoDayLabel('2026-11-15', 0), { dayLabel: 'Today', shortDateLabel: 'Nov 15' });
});
