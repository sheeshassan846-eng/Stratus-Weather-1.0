import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
} from 'lucide-react';
import type { WeatherIconKey } from '../types/weather';

interface WeatherIconProps {
  icon: WeatherIconKey;
  className?: string;
}

export function WeatherIcon({ icon, className = 'w-6 h-6' }: WeatherIconProps) {
  switch (icon) {
    case 'sun':
      return <Sun className={`${className} text-amber-500`} aria-hidden="true" />;
    case 'moon':
      return <Moon className={`${className} text-slate-600`} aria-hidden="true" />;
    case 'partly-cloudy':
      return <CloudSun className={`${className} text-amber-500`} aria-hidden="true" />;
    case 'cloud':
      return <Cloud className={`${className} text-slate-500`} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={`${className} text-slate-500`} aria-hidden="true" />;
    case 'drizzle':
      return <CloudDrizzle className={`${className} text-sky-500`} aria-hidden="true" />;
    case 'rain':
    case 'heavy-rain':
      return <CloudRain className={`${className} text-sky-600`} aria-hidden="true" />;
    case 'sleet':
      return <CloudSnow className={`${className} text-sky-600`} aria-hidden="true" />;
    case 'snow':
      return <Snowflake className={`${className} text-sky-500`} aria-hidden="true" />;
    case 'thunderstorm':
      return <CloudLightning className={`${className} text-amber-600`} aria-hidden="true" />;
  }
}
