import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Info } from 'lucide-react';
import type { AlertSeverity, WeatherAlert } from '../types/weather';

interface SevereAlertsSectionProps {
  alerts: WeatherAlert[];
  locationName: string;
}

const SEVERITY_STYLES: Record<AlertSeverity, { container: string; heading: string; label: string }> = {
  Extreme: {
    container: 'bg-rose-50 border-rose-300',
    heading: 'text-rose-900',
    label: 'text-rose-700',
  },
  Severe: {
    container: 'bg-rose-50 border-rose-200',
    heading: 'text-rose-900',
    label: 'text-rose-700',
  },
  Moderate: {
    container: 'bg-amber-50 border-amber-200',
    heading: 'text-amber-900',
    label: 'text-amber-800',
  },
  Advisory: {
    container: 'bg-sky-50 border-sky-200',
    heading: 'text-slate-900',
    label: 'text-sky-800',
  },
};

function formatAlertTimestamp(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function SevereAlertsSection({ alerts, locationName }: SevereAlertsSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (alerts.length === 0) {
    return (
      <section
        id="alerts"
        aria-labelledby="alerts-heading"
        data-testid="alerts-panel"
        className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
          <div>
            <h2 id="alerts-heading" className="font-display text-sm font-semibold text-slate-900">
              No active severe weather alerts for {locationName}
            </h2>
            <p className="text-xs text-slate-500">
              Monitored against National Weather Service bulletins and live storm, wind, thermal, and AQI thresholds.
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
          Status: Nominal
        </span>
      </section>
    );
  }

  return (
    <section id="alerts" aria-labelledby="alerts-heading" data-testid="alerts-panel" className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="alerts-heading" className="font-display text-base font-semibold text-slate-900">
          Severe Weather &amp; Hazard Alerts ({alerts.length})
        </h2>
        <span className="text-xs text-slate-500">Active bulletins for {locationName}</span>
      </div>

      <div className="space-y-3">
        {alerts.map((alert) => {
          const style = SEVERITY_STYLES[alert.severity];
          const isExpanded = expandedId === alert.id;
          const expiresFormatted = formatAlertTimestamp(alert.expiresIso);

          return (
            <article key={alert.id} className={`border rounded-xl p-5 ${style.container}`}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${style.label}`}>
                      {alert.severity === 'Advisory' ? (
                        <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{alert.severity}</span>
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-slate-600">{alert.source}</span>
                    {expiresFormatted ? (
                      <>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-slate-600">Until {expiresFormatted}</span>
                      </>
                    ) : null}
                  </div>

                  <h3 className={`font-display text-base font-bold ${style.heading}`}>{alert.event}</h3>
                  <p className="text-sm text-slate-700">{alert.headline}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : alert.id)}
                  aria-expanded={isExpanded}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] bg-white/80 hover:bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isExpanded ? 'Hide details' : 'View details'}</span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-slate-900/10 space-y-2 text-xs leading-relaxed text-slate-700">
                  <p className="whitespace-pre-line">{alert.description}</p>
                  {alert.instruction ? (
                    <p className="font-medium text-slate-900">Recommended action: {alert.instruction}</p>
                  ) : null}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
