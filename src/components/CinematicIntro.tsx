import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RoyalLogo } from './RoyalLogo.tsx';

interface CinematicIntroProps {
  brandName?: string;
  tagline?: string;
  logoUrl?: string;
  accentColor?: string;
  onComplete: () => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({
  brandName = 'ROYAL DRIVE',
  tagline = 'YOUR JOURNEY. OUR PRIORITY.',
  logoUrl = '',
  accentColor = '#C6A15B',
  onComplete,
}) => {
  const [visible, setVisible] = useState(true);
  const letters = brandName.toUpperCase().split('');
  const lastSpaceIdx = brandName.trim().lastIndexOf(' ');

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisible(false);
      onComplete();
      return;
    }

    const exitTimer = window.setTimeout(() => {
      setVisible(false);
    }, 2400);

    const finishTimer = window.setTimeout(() => {
      onComplete();
    }, 3050);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setVisible(false);
    window.setTimeout(onComplete, 420);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#090B0E] overflow-hidden select-none"
          aria-label={`${brandName} Introduction`}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(198,161,91,0.12) 0%, rgba(9,11,14,0.96) 58%, #090B0E 100%)',
            }}
          />

          <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#C6A15B]/15 to-transparent blur-xl animate-gold-sweep" />

          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.84 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="mb-7"
            >
              <RoyalLogo
                size="lg"
                showWordmark={false}
                logoUrl={logoUrl}
                brandName={brandName}
                accentColor={accentColor}
              />
            </motion.div>

            <div className="overflow-hidden py-1">
              <div className="flex items-center justify-center font-display text-3xl sm:text-5xl md:text-6xl font-semibold tracking-[0.28em] text-white">
                {letters.map((char, idx) => (
                  <motion.span
                    key={`${char}-${idx}`}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.55,
                      delay: 0.35 + idx * 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={
                      lastSpaceIdx !== -1 && idx > lastSpaceIdx ? { color: accentColor } : undefined
                    }
                    className="inline-block"
                  >
                    {char === ' ' ? '\u00A0\u00A0' : char}
                  </motion.span>
                ))}
              </div>
            </div>

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.95, ease: [0.16, 1, 0.3, 1] }}
              className="my-5 h-[1px] w-48 origin-center bg-gradient-to-r from-transparent via-[#C6A15B] to-transparent"
            />

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1.25, ease: [0.16, 1, 0.3, 1] }}
              className="font-sans text-xs sm:text-sm tracking-[0.36em] text-[#A7A7A7] uppercase"
            >
              {tagline}
            </motion.p>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="absolute bottom-8 right-8 text-xs tracking-[0.2em] uppercase text-[#A7A7A7] hover:text-[#C6A15B] transition-colors cursor-pointer"
          >
            Enter Site
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
