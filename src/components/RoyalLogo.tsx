import React from 'react';

interface RoyalLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showLogoText?: boolean;
  brandName?: string;
  logoUrl?: string;
  accentColor?: string;
}

export const RoyalLogo: React.FC<RoyalLogoProps> = ({
  className = '',
  size = 'md',
  showWordmark = true,
  showLogoText = true,
  brandName = 'ROYAL DRIVE',
  logoUrl = '',
  accentColor = '#C6A15B',
}) => {
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 48 : 30;
  const imgHeightClass =
    size === 'sm'
      ? 'h-6 max-w-[120px]'
      : size === 'lg'
        ? 'h-14 sm:h-16 max-w-[260px]'
        : 'h-8 sm:h-9 max-w-[170px]';

  const trimmedName = brandName.trim();
  const isLongName = trimmedName.length > 16;
  const isVeryLongName = trimmedName.length > 26;

  const textSize =
    size === 'sm'
      ? isLongName
        ? 'text-xs sm:text-sm tracking-[0.12em]'
        : 'text-base tracking-[0.2em]'
      : size === 'lg'
        ? isLongName
          ? 'text-xl sm:text-2xl tracking-[0.16em]'
          : 'text-2xl sm:text-3xl tracking-[0.28em]'
        : isVeryLongName
          ? 'text-xs sm:text-sm tracking-[0.08em] sm:tracking-[0.12em]'
          : isLongName
            ? 'text-xs sm:text-sm md:text-base tracking-[0.1em] sm:tracking-[0.14em]'
            : 'text-lg tracking-[0.22em]';

  const parts = trimmedName.split(/\s+/);
  const firstPart = parts.length > 1 ? parts.slice(0, -1).join(' ') : trimmedName;
  const lastPart = parts.length > 1 ? parts[parts.length - 1] : '';
  const hasCustomLogo = Boolean(logoUrl && logoUrl.trim());

  return (
    <span
      className={`inline-flex items-center ${isLongName ? 'gap-2.5' : 'gap-3'} select-none whitespace-nowrap min-w-0 max-w-full ${className}`}
    >
      {hasCustomLogo ? (
        <img
          src={logoUrl.trim()}
          alt={brandName}
          referrerPolicy="no-referrer"
          className={`${imgHeightClass} w-auto object-contain shrink-0`}
        />
      ) : (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M24 3L43 12V25C43 35.4 34.8 42.6 24 45.5C13.2 42.6 5 35.4 5 25V12L24 3Z"
            stroke={accentColor}
            strokeWidth="1.5"
          />
          <path
            d="M14 29L17 18L24 23.5L31 18L34 29H14Z"
            stroke={accentColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M16 33H32" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="24" cy="14" r="1.5" fill={accentColor} />
        </svg>
      )}
      {showWordmark && (!hasCustomLogo || showLogoText) && (
        <span
          className={`font-display font-semibold text-white uppercase truncate ${textSize}`}
        >
          {firstPart}
          {lastPart ? (
            <>
              {' '}
              <span style={{ color: accentColor }}>{lastPart}</span>
            </>
          ) : null}
        </span>
      )}
    </span>
  );
};
