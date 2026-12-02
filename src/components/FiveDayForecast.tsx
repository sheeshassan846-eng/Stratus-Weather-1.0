import { Droplets, Sunrise, Sunset, Wind } from 'lucide-react';
import type { DailyForecastItem, HourlyForecastPoint, UnitSystem } from '../types/weather';
import {
  describeWeatherCode,
  formatClockTimeFromLocalIso,
  formatPrecipAmount,
  formatTemp,
  formatTempValue,
  formatWindSpeed,
} from '../utils/weatherLogic';
import { WeatherIcon } from './WeatherIcon';

interface FiveDayForecastProps {
  daily: DailyForecastItem[];
  hourly: HourlyForecastPoint[];
  selectedDateKey: string;
  onSelectDay: (dateKey: string) => void;
  unit: UnitSystem;
}

export function FiveDayForecast({
  daily,
  hourly,
  selectedDateKey,
  onSelectDay,
  unit,
}: FiveDayForecastProps) {
  const minWeekC = daily.length > 0 ? Math.min(...daily.map((d) => d.tempMinC)) : 0;
  const maxWeekC = daily.length > 0 ? Math.max(...daily.map((d) => d.tempMaxC)) : 30;
  const tempSpan = Math.max(1, maxWeekC - minWeekC);

  const selectedDay = daily.find((d) => d.dateKey === selectedDateKey) ?? daily[0];
  const dayHourly = selectedDay
    ? hourly.filter((pt) => pt.dateKey === selectedDay.dateKey).filter((_, idx) => idx % 3 === 0)
    : [];

  return (
    <section
      id="forecast"
      aria-labelledby="forecast-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 id="forecast-heading" className="font-display text-lg font-semibold text-slate-900">
            5-Day Forecast
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a day to inspect 3-hour temperature, humidity, precipitation, and wind intervals.
          </p>
        </div>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          Range {formatTemp(minWeekC, unit)} – {formatTemp(maxWeekC, unit)}
        </span>
      </div>

      <div role="list" aria-label="5 day weather forecast" className="divide-y divide-slate-200">
        {daily.map((day) => {
          const isSelected = day.dateKey === selectedDay?.dateKey;
          const info = describeWeatherCode(day.weatherCode, true);
          const leftPercent = ((day.tempMinC - minWeekC) / tempSpan) * 100;
          const widthPercent = Math.max(8, ((day.tempMaxC - day.tempMinC) / tempSpan) * 100);

          return (
            <div key={day.dateKey} role="listitem">
              <button
                type="button"
                onClick={() => onSelectDay(day.dateKey)}
                aria-pressed={isSelected}
                className={`w-full text-left px-6 py-4 grid grid-cols-12 items-center gap-3 transition-colors cursor-pointer ${
                  isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="col-span-5 sm:col-span-3 flex items-center gap-3 min-w-0">
                  <WeatherIcon icon={info.icon} className="w-6 h-6 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{day.dayLabel}</div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums truncate">
                      {day.shortDateLabel} · {info.label}
                    </div>
                  </div>
                </div>

                <div className="col-span-3 sm:col-span-2 flex items-center gap-1.5 text-xs text-slate-600 font-mono tabular-nums">
                  <Droplets className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden="true" />
                  <span>{day.humidityMeanPercent}%</span>
                  <span className="hidden md:inline text-slate-400">RH</span>
                </div>

                <div className="hidden sm:flex sm:col-span-2 items-center gap-1.5 text-xs text-slate-600 font-mono tabular-nums">
                  <Wind className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                  <span>{formatWindSpeed(day.windSpeedMaxKmh, unit)}</span>
                </div>

                <div className="hidden md:block md:col-span-2 text-xs text-slate-500 font-mono tabular-nums">
                  Precip {day.precipitationProbMaxPercent}%
                </div>

                <div className="col-span-4 sm:col-span-5 md:col-span-3 flex items-center justify-end gap-3">
                  <span className="text-xs font-mono tabular-nums text-slate-500 w-10 text-right">
                    {formatTempValue(day.tempMinC, unit)}°
                  </span>
                  <div
                    aria-hidden="true"
                    className="hidden sm:block flex-1 max-w-[110px] h-1.5 bg-slate-100 rounded-full relative overflow-hidden"
                  >
                    <div
                      className="absolute top-0 bottom-0 bg-sky-600 rounded-full"
                      style={{ left: `${leftPercent}%`, width: `${widthPercent}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 w-10 text-right">
                    {formatTemp(day.tempMaxC, unit)}
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {selectedDay && (
        <div
          data-testid="selected-day-details"
          className="border-t border-slate-200 bg-slate-50/70 px-6 py-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-sm font-semibold text-slate-900">
              {selectedDay.dayLabel} ({selectedDay.shortDateLabel}) Breakdown
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 font-mono tabular-nums">
              <span>Precip total {formatPrecipAmount(selectedDay.precipitationSumMm, unit)}</span>
              <span>Max gusts {formatWindSpeed(selectedDay.windGustsMaxKmh, unit)}</span>
              <span>UV max {selectedDay.uvIndexMax.toFixed(1)}</span>
              {selectedDay.sunriseIso && (
                <span className="inline-flex items-center gap-1">
                  <Sunrise className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  {formatClockTimeFromLocalIso(selectedDay.sunriseIso)}
                </span>
              )}
              {selectedDay.sunsetIso && (
                <span className="inline-flex items-center gap-1">
                  <Sunset className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  {formatClockTimeFromLocalIso(selectedDay.sunsetIso)}
                </span>
              )}
            </div>
          </div>

          {dayHourly.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2 pr-4 font-medium">Time</th>
                    <th className="py-2 px-4 font-medium">Condition</th>
                    <th className="py-2 px-4 font-medium text-right">Temp</th>
                    <th className="py-2 px-4 font-medium text-right">Humidity</th>
                    <th className="py-2 px-4 font-medium text-right">Wind</th>
                    <th className="py-2 pl-4 font-medium text-right">Precip Prob</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 text-xs">
                  {dayHourly.map((pt) => {
                    const ptCondition = describeWeatherCode(pt.weatherCode, true);
                    return (
                      <tr key={pt.timeIso} className="hover:bg-white/70">
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {pt.hourLabel}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <WeatherIcon icon={ptCondition.icon} className="w-4 h-4 shrink-0" />
                            <span>{ptCondition.label}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-900 text-right">
                          {formatTemp(pt.temperatureC, unit)}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 text-right">
                          {Math.round(pt.humidityPercent)}%
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 text-right">
                          {formatWindSpeed(pt.windSpeedKmh, unit)}
                        </td>
                        <td className="py-2.5 pl-4 font-mono tabular-nums text-slate-600 text-right">
                          {Math.round(pt.precipitationProbPercent)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
