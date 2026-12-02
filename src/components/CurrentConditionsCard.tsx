import type { UnitSystem, WeatherBundle } from '../types/weather';
import {
  describeWeatherCode,
  formatCurrentClockInTimezone,
  formatPrecipAmount,
  formatTemp,
  formatWindSpeed,
  getCompassDirection,
} from '../utils/weatherLogic';
import { WeatherIcon } from './WeatherIcon';

interface CurrentConditionsCardProps {
  bundle: WeatherBundle;
  unit: UnitSystem;
}

export function CurrentConditionsCard({ bundle, unit }: CurrentConditionsCardProps) {
  const { location, current, daily, timezone, airQuality } = bundle;
  const condition = describeWeatherCode(current.weatherCode, current.isDay);
  const today = daily[0];
  const localClock = formatCurrentClockInTimezone(timezone);
  const locationSubtitle = [location.region, location.country].filter(Boolean).join(', ');
  const windCompass = getCompassDirection(current.windDirectionDeg);
  const uvDisplay =
    airQuality.uvIndex !== null ? airQuality.uvIndex.toFixed(1) : today ? today.uvIndexMax.toFixed(1) : '—';

  const metrics = [
    {
      label: 'Humidity',
      value: `${Math.round(current.humidityPercent)}%`,
      detail: today ? `Daily avg ${today.humidityMeanPercent}%` : 'Relative humidity',
    },
    {
      label: 'Wind Speed',
      value: formatWindSpeed(current.windSpeedKmh, unit),
      detail: `${windCompass} · Gusts ${formatWindSpeed(current.windGustsKmh, unit)}`,
    },
    {
      label: 'Pressure',
      value: `${Math.round(current.pressureHpa)} hPa`,
      detail: `Cloud cover ${Math.round(current.cloudCoverPercent)}%`,
    },
    {
      label: 'Precipitation',
      value: formatPrecipAmount(current.precipitationMm, unit),
      detail: `UV index ${uvDisplay}`,
    },
  ];

  return (
    <section
      id="conditions"
      aria-labelledby="current-conditions-heading"
      className="h-full bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Real-time observation</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{localClock}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
            </span>
          </div>

          <h1
            id="current-conditions-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance"
          >
            {location.name}
          </h1>
          {locationSubtitle ? (
            <p className="text-sm font-medium text-slate-500">{locationSubtitle}</p>
          ) : null}

          <p className="text-sm text-slate-600 pt-0.5">
            {condition.label}
            <span aria-hidden="true"> · </span>
            Feels like <span className="font-mono tabular-nums font-medium text-slate-900">{formatTemp(current.apparentTemperatureC, unit)}</span>
            {today ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>
                  H <span className="font-mono tabular-nums">{formatTemp(today.tempMaxC, unit)}</span> / L{' '}
                  <span className="font-mono tabular-nums">{formatTemp(today.tempMinC, unit)}</span>
                </span>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <WeatherIcon icon={condition.icon} className="w-12 h-12 shrink-0" />
          <div
            data-testid="current-temperature"
            className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-slate-900 font-mono tabular-nums"
          >
            {formatTemp(current.temperatureC, unit)}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-5 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="space-y-1">
            <div className="text-xs font-medium text-slate-500">{metric.label}</div>
            <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums">{metric.value}</div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">{metric.detail}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
