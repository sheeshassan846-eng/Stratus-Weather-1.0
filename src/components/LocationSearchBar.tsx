import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import type { LocationResult, UnitSystem } from '../types/weather';
import { searchLocations } from '../services/weatherApi';

interface LocationSearchBarProps {
  activeLocation: LocationResult;
  recentLocations: LocationResult[];
  unit: UnitSystem;
  onSelectLocation: (location: LocationResult) => void;
  onUnitChange: (unit: UnitSystem) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function LocationSearchBar({
  activeLocation,
  recentLocations,
  unit,
  onSelectLocation,
  onUnitChange,
  onRefresh,
  isRefreshing,
}: LocationSearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const found = await searchLocations(trimmed, controller.signal);
        setResults(found);
        setHighlightedIndex(found.length > 0 ? 0 : -1);
        setIsDropdownOpen(true);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError('Could not search locations. Please try again.');
          setResults([]);
        }
      } finally {
        setIsSearching(false);
      }
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function commitSelection(location: LocationResult) {
    onSelectLocation(location);
    setQuery('');
    setResults([]);
    setIsDropdownOpen(false);
    setSearchError(null);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (results.length > 0) {
      const target = highlightedIndex >= 0 && results[highlightedIndex] ? results[highlightedIndex] : results[0];
      commitSelection(target);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    try {
      const found = await searchLocations(trimmed);
      if (found.length > 0) {
        commitSelection(found[0]);
      } else {
        setResults([]);
        setSearchError(`No locations matched "${trimmed}". Try a city or postal name.`);
        setIsDropdownOpen(true);
      }
    } catch {
      setSearchError('Location search failed. Check your connection and try again.');
      setIsDropdownOpen(true);
    } finally {
      setIsSearching(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!isDropdownOpen || results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  }

  return (
    <section aria-label="Location search and controls" className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div ref={containerRef} className="relative flex-1 max-w-2xl">
          <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <label htmlFor="location-search-input" className="sr-only">
                Search city or location
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="location-search-input"
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim().length >= 2) {
                    setIsDropdownOpen(true);
                  } else {
                    setIsDropdownOpen(false);
                  }
                }}
                onFocus={() => {
                  if (results.length > 0 || searchError) {
                    setIsDropdownOpen(true);
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search city or region…"
                autoComplete="off"
                role="combobox"
                aria-expanded={isDropdownOpen}
                aria-controls="location-suggestions-list"
                aria-autocomplete="list"
                className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15 transition-colors"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                    setSearchError(null);
                    setIsDropdownOpen(false);
                  }}
                  aria-label="Clear search text"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isSearching || query.trim().length === 0}
              className="px-4 py-2.5 min-h-[44px] bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {isSearching ? 'Searching…' : 'Search'}
            </button>
          </form>

          {isDropdownOpen && (results.length > 0 || searchError || isSearching) && (
            <div
              id="location-suggestions-list"
              role="listbox"
              aria-label="Location suggestions"
              className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
            >
              {isSearching && results.length === 0 && (
                <div className="px-4 py-3 text-sm text-slate-500">Searching locations…</div>
              )}
              {searchError && !isSearching && (
                <div className="px-4 py-3 text-sm text-rose-700 bg-rose-50">{searchError}</div>
              )}
              {results.map((item, idx) => {
                const subtext = [item.region, item.country].filter(Boolean).join(', ');
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    onClick={() => commitSelection(item)}
                    className={`w-full text-left px-4 py-2.5 min-h-[44px] flex items-center justify-between gap-4 border-b last:border-b-0 border-slate-100 transition-colors cursor-pointer ${
                      isHighlighted ? 'bg-sky-50 text-slate-900' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className="text-sm font-medium truncate">
                      {item.name}
                      {subtext ? <span className="font-normal text-slate-500"> · {subtext}</span> : null}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                      {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <div
            role="group"
            aria-label="Measurement units"
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg border border-slate-200"
          >
            <button
              type="button"
              onClick={() => onUnitChange('imperial')}
              aria-pressed={unit === 'imperial'}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unit === 'imperial'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              °F · mph
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('metric')}
              aria-pressed={unit === 'metric'}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unit === 'metric'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              °C · km/h
            </button>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh live weather data"
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <nav aria-label="Saved locations" className="flex items-center gap-2 flex-wrap pt-0.5">
        <span className="text-xs font-medium text-slate-500 mr-1">Locations:</span>
        {recentLocations.map((loc) => {
          const isActive = loc.id === activeLocation.id;
          return (
            <button
              key={loc.id}
              type="button"
              onClick={() => commitSelection(loc)}
              aria-current={isActive ? 'location' : undefined}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-sky-50 text-sky-800 border border-sky-200'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {loc.name}
            </button>
          );
        })}
      </nav>
    </section>
  );
}
