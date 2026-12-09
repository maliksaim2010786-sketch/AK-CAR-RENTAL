import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ElementAnimationConfig } from '../data/siteConfigDefault.ts';
import { RoyalLogo } from './RoyalLogo.tsx';
import { SmartMotionWrapper } from './SmartMotion.tsx';

interface CinematicIntroProps {
  brandName?: string;
  tagline?: string;
  logoUrl?: string;
  accentColor?: string;
  logoAnimation?: ElementAnimationConfig;
  onComplete: () => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({
  brandName = 'ROYAL DRIVE',
  tagline = 'YOUR JOURNEY. OUR PRIORITY.',
  logoUrl = '',
  accentColor = '#C6A15B',
  logoAnimation,
  onComplete,
}) => {
  const [visible, setVisible] = useState(true);

  const normalizedBrand = (brandName || 'ROYAL DRIVE').trim().toUpperCase();
  const words = normalizedBrand.split(/\s+/).filter(Boolean);
  const charCount = normalizedBrand.length;
  const useSingleWordLetterReveal = words.length <= 1 && charCount <= 14;
  const letters = normalizedBrand.split('');

  const sizeTrackingClass =
    charCount <= 14
      ? 'text-3xl sm:text-5xl md:text-6xl tracking-[0.22em]'
      : charCount <= 26
        ? 'text-2xl sm:text-4xl md:text-5xl tracking-[0.12em] sm:tracking-[0.16em]'
        : 'text-xl sm:text-3xl md:text-4xl tracking-[0.08em] sm:tracking-[0.12em]';

  const wordStagger = Math.min(0.11, 0.55 / Math.max(words.length, 1));
  const revealCompleteDelay = useSingleWordLetterReveal
    ? 0.32 + letters.length * 0.045
    : 0.3 + Math.max(0, words.length - 1) * wordStagger + 0.35;

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisible(false);
      onComplete();
      return;
    }

    const exitTimer = window.setTimeout(() => {
      setVisible(false);
    }, 2600);

    const finishTimer = window.setTimeout(() => {
      onComplete();
    }, 3250);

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
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#090B0E] overflow-hidden select-none px-5"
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

          <div className="relative z-10 flex flex-col items-center w-full max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="mb-6 drop-shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
            >
              <SmartMotionWrapper config={logoAnimation} accentColor={accentColor} inline>
                <RoyalLogo
                  size="lg"
                  showWordmark={false}
                  logoUrl={logoUrl}
                  brandName={brandName}
                  accentColor={accentColor}
                />
              </SmartMotionWrapper>
            </motion.div>

            {useSingleWordLetterReveal ? (
              <div className="overflow-hidden py-1">
                <div
                  className={`flex flex-wrap items-center justify-center font-display font-semibold text-white leading-tight ${sizeTrackingClass}`}
                >
                  {letters.map((char, idx) => (
                    <motion.span
                      key={`${char}-${idx}`}
                      initial={{ opacity: 0, y: 22 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.52,
                        delay: 0.3 + idx * 0.045,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="inline-block"
                    >
                      {char === ' ' ? '\u00A0' : char}
                    </motion.span>
                  ))}
                </div>
              </div>
            ) : (
              <div
                className={`flex flex-wrap items-center justify-center gap-x-[0.38em] gap-y-2 font-display font-semibold text-white leading-[1.15] [text-wrap:balance] ${sizeTrackingClass}`}
              >
                {words.map((word, idx) => {
                  const isAccent = words.length > 1 && idx === words.length - 1;
                  return (
                    <span
                      key={`${word}-${idx}`}
                      className="inline-block overflow-hidden pb-1 align-bottom"
                    >
                      <motion.span
                        initial={{ opacity: 0, y: '108%' }}
                        animate={{ opacity: 1, y: '0%' }}
                        transition={{
                          duration: 0.65,
                          delay: 0.28 + idx * wordStagger,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={isAccent ? { color: accentColor } : undefined}
                        className="inline-block will-change-transform"
                      >
                        {word}
                      </motion.span>
                    </span>
                  );
                })}
              </div>
            )}

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: Math.min(0.95, revealCompleteDelay),
                ease: [0.16, 1, 0.3, 1],
              }}
              style={{
                backgroundImage: `linear-gradient(to right, transparent, ${accentColor}, transparent)`,
              }}
              className="my-5 h-[1px] w-40 sm:w-52 origin-center"
            />

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.65,
                delay: Math.min(1.15, revealCompleteDelay + 0.18),
                ease: [0.16, 1, 0.3, 1],
              }}
              className="font-sans text-[11px] sm:text-sm tracking-[0.22em] sm:tracking-[0.34em] text-[#A7A7A7] uppercase max-w-xl leading-relaxed"
            >
              {tagline}
            </motion.p>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="absolute bottom-7 right-7 text-xs tracking-[0.2em] uppercase text-[#A7A7A7] hover:text-[#C6A15B] transition-colors cursor-pointer"
          >
            Enter Site
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
