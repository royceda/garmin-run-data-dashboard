import { tr } from '../i18n/core';

interface LogoMarkProps {
  size?: number;
  className?: string;
}

export function LogoMark({ size = 36, className }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="18" fill="#D4FF3F" />
      <path
        d="M14 42.5c8.2-2 12.2-9.2 14.3-17.2C30.4 18 35.4 14 42.6 14c4.2 0 8.4 2.2 8.4 6.4 0 5.2-4.4 8.4-11.3 8.4-9.2 0-16.3 2.2-21.7 8.6"
        stroke="#0A0E13"
        strokeWidth="7.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="49" cy="45" r="6" fill="#FF6B4A" />
    </svg>
  );
}

interface BrandProps {
  compact?: boolean;
  markSize?: number;
}

export function Brand({ compact = false, markSize = 36 }: BrandProps) {
  return (
    <span className={`brand ${compact ? 'brand--compact' : ''}`}>
      <LogoMark size={markSize} />
      {!compact && (
        <span className="brand__text">
          <span className="brand__name">
            STRIDE<span className="brand__dot">.</span>
          </span>
          <span className="brand__tag">{tr('Running lab')}</span>
        </span>
      )}
    </span>
  );
}
