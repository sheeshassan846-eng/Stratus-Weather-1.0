import { ShieldAlert, ShieldCheck, Wind } from 'lucide-react';
import type { AirQualityData, AqiTone } from '../types/weather';
import { classifyUsAqi } from '../utils/weatherLogic';

interface AirQualityCardProps {
  airQuality: AirQualityData;
}

const TONE_STYLES: Record<AqiTone, { text: string; bar: string; surface: string }> = {
  good: {
    text: 'text-emerald-700',
    bar: 'bg-emerald-600',
    surface: 'bg-emerald-50 border-emerald-200',
  },
  moderate: {
    text: 'text-amber-700',
    bar: 'bg-amber-500',
    surface: 'bg-amber-50 border-amber-200',
  },
  sensitive: {
    text: 'text-orange-700',
    bar: 'bg-orange-500',
    surface: 'bg-orange-50 border-orange-200',
  },
  unhealthy: {
    text: 'text-rose-700',
    bar: 'bg-rose-600',
    surface: 'bg-rose-50 border-rose-200',
  },
  'very-unhealthy': {
    text: 'text-red-800',
    bar: 'bg-red-700',
    surface: 'bg-red-50 border-red-200',
  },
  hazardous: {
    text: 'text-red-900',
    bar: 'bg-red-900',
    surface: 'bg-red-100 border-red-300',
  },
};

function formatPollutant(value: number | null, unit: string): string {
  if (value === null || Number.isNaN(value)) return '—';
  return `${value.toFixed(1)} ${unit}`;
}

export function AirQualityCard({ airQuality }: AirQualityCardProps) {
  const classification = classifyUsAqi(airQuality.usAqi);
  const tone = TONE_STYLES[classification.tone];
  const isElevated = airQuality.usAqi !== null && airQuality.usAqi > 100;

  const pollutants = [
    { label: 'PM2.5', value: formatPollutant(airQuality.pm25, 'µg/m³') },
    { label: 'PM10', value: formatPollutant(airQuality.pm10, 'µg/m³') },
    { label: 'Ozone (O₃)', value: formatPollutant(airQuality.ozone, 'µg/m³') },
    { label: 'NO₂', value: formatPollutant(airQuality.nitrogenDioxide, 'µg/m³') },
  ];

  const peak24hAqi =
    airQuality.hourlyUsAqi.length > 0
      ? Math.max(...airQuality.hourlyUsAqi.map((pt) => pt.value))
      : null;

  return (
    <section
      id="air-quality"
      aria-labelledby="air-quality-heading"
      className="h-full bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="air-quality-heading" className="font-display text-base font-semibold text-slate-900">
              Air Quality Index
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">US EPA standard · Real-time particulates</p>
          </div>
          <div className="text-right text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
            {airQuality.europeanAqi !== null && <div>EU AQI {Math.round(airQuality.europeanAqi)}</div>}
            {peak24hAqi !== null && <div className="text-slate-400">24h peak {Math.round(peak24hAqi)}</div>}
          </div>
        </div>

        <div className="flex items-baseline justify-between gap-4 pt-1">
          <div className="flex items-baseline gap-3">
            <span
              data-testid="aqi-value"
              className="font-display text-4xl font-bold tracking-tight text-slate-900 font-mono tabular-nums"
            >
              {airQuality.usAqi !== null ? Math.round(airQuality.usAqi) : '—'}
            </span>
            <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${tone.text}`}>
              {isElevated ? (
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : airQuality.usAqi !== null ? (
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Wind className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{classification.category}</span>
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div
            role="meter"
            aria-label="US Air Quality Index scale"
            aria-valuemin={0}
            aria-valuemax={300}
            aria-valuenow={airQuality.usAqi !== null ? Math.round(airQuality.usAqi) : 0}
            className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/80"
          >
            <div
              className={`h-full transition-all duration-300 ${tone.bar}`}
              style={{ width: `${classification.scalePercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
            <span>0 Good</span>
            <span>100 Mod</span>
            <span>150 Sens</span>
            <span>300+ Haz</span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-600">{classification.guidance}</p>
      </div>

      <div className="border-t border-slate-200 pt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-x-6 gap-y-3">
        {pollutants.map((item) => (
          <div key={item.label} className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-slate-500">{item.label}</span>
            <span className="text-xs font-medium text-slate-900 font-mono tabular-nums">{item.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
