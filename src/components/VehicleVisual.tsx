import React, { useState } from 'react';

interface VehicleVisualProps {
  image: string;
  name: string;
  brand: string;
  category: string;
  className?: string;
}

export const VehicleVisual: React.FC<VehicleVisualProps> = ({
  image,
  name,
  brand,
  category,
  className = 'w-full h-full object-cover',
}) => {
  const [imgError, setImgError] = useState(false);

  const isSvgMode = image.startsWith('svg:') || imgError || !image;

  if (isSvgMode) {
    const isSuv = category === 'SUV' || image === 'svg:g63-amg';
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#171A20] via-[#0F1216] to-[#090B0E] p-6 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 45%, rgba(198,161,91,0.18), transparent 65%)',
          }}
        />
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 w-full max-w-[300px] drop-shadow-[0_14px_24px_rgba(0,0,0,0.8)]"
          aria-label={name}
        >
          <line x1="20" y1="126" x2="340" y2="126" stroke="#C6A15B" strokeOpacity="0.35" strokeWidth="1" />
          {isSuv ? (
            <>
              {/* Architectural G-Class / Expedition SUV silhouette */}
              <path
                d="M48 106V66L68 62L84 36H226L252 62L302 68C310 70 315 76 315 84V106H282C280 94 270 86 258 86C246 86 236 94 234 106H126C124 94 114 86 102 86C90 86 80 94 78 106H48Z"
                stroke="#C6A15B"
                strokeWidth="1.75"
                fill="#0D1014"
              />
              <path d="M92 62L102 42H154V62H92Z" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
              <path d="M162 42H216L238 62H162V42Z" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
              <circle cx="102" cy="106" r="19" stroke="#C6A15B" strokeWidth="2" fill="#090B0E" />
              <circle cx="102" cy="106" r="8" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
              <circle cx="258" cy="106" r="19" stroke="#C6A15B" strokeWidth="2" fill="#090B0E" />
              <circle cx="258" cy="106" r="8" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
              <rect x="297" y="76" width="14" height="6" rx="2" fill="#C6A15B" />
            </>
          ) : (
            <>
              {/* Sleek Executive Sedan silhouette */}
              <path
                d="M36 105C36 92 44 82 58 79L108 71L146 44H228L278 72L318 79C328 81 334 89 334 99V105H296C294 93 284 85 272 85C260 85 250 93 248 105H122C120 93 110 85 98 85C86 85 76 93 74 105H36Z"
                stroke="#C6A15B"
                strokeWidth="1.75"
                fill="#0D1014"
              />
              <path d="M122 70L150 49H190V70H122Z" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
              <path d="M198 49H226L264 70H198V49Z" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
              <circle cx="98" cy="105" r="18" stroke="#C6A15B" strokeWidth="2" fill="#090B0E" />
              <circle cx="98" cy="105" r="7.5" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
              <circle cx="272" cy="105" r="18" stroke="#C6A15B" strokeWidth="2" fill="#090B0E" />
              <circle cx="272" cy="105" r="7.5" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
              <path d="M312 83L329 85" stroke="#C6A15B" strokeWidth="2.2" strokeLinecap="round" />
            </>
          )}
        </svg>
        <div className="relative z-10 mt-2 text-center">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#C6A15B]">{brand}</p>
          <p className="text-xs text-[#A7A7A7] mt-0.5">{name}</p>
        </div>
      </div>
    );
  }

  return (
    <img
      src={image}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={className}
    />
  );
};
