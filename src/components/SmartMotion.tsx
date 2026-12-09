import React, { useEffect, useMemo, useRef, useState } from 'react';
import lottie, { type AnimationItem } from 'lottie-web';
import { motion } from 'motion/react';
import type {
  AnimationPreset,
  AnimationSpeed,
  ElementAnimationConfig,
} from '../data/siteConfigDefault.ts';

interface LottieLayerLike {
  ty?: number;
  nm?: string;
  [key: string]: unknown;
}

interface LottieJsonLike {
  v?: string;
  fr?: number;
  ip?: number;
  op?: number;
  layers?: LottieLayerLike[];
  assets?: Array<{ layers?: LottieLayerLike[]; [key: string]: unknown }>;
  fonts?: unknown;
  chars?: unknown;
  [key: string]: unknown;
}

/**
 * Removes all text layers (ty === 5) and embedded glyph font characters from a Lottie JSON
 * so only motion/particles/shapes remain and only the website's own words/logo render.
 */
function stripLottieTextLayers(raw: LottieJsonLike): LottieJsonLike {
  const filterLayers = (layers?: LottieLayerLike[]): LottieLayerLike[] | undefined => {
    if (!Array.isArray(layers)) return layers;
    return layers.filter((layer) => layer && layer.ty !== 5);
  };

  const cloned: LottieJsonLike = {
    ...raw,
    layers: filterLayers(raw.layers),
  };
  if (Array.isArray(raw.assets)) {
    cloned.assets = raw.assets.map((asset) =>
      asset && Array.isArray(asset.layers)
        ? { ...asset, layers: filterLayers(asset.layers) }
        : asset
    );
  }
  delete cloned.fonts;
  delete cloned.chars;
  return cloned;
}

function resolveSpeedMultiplier(speed: AnimationSpeed | undefined): number {
  if (speed === 'slow') return 1.6;
  if (speed === 'fast') return 0.65;
  return 1;
}

function inferPresetFromUrl(url: string, fallback: AnimationPreset): AnimationPreset {
  if (fallback && fallback !== 'none') return fallback;
  const lower = url.toLowerCase();
  if (!lower) return 'none';
  if (lower.includes('letter') || lower.includes('wave') || lower.includes('type')) {
    return 'letter-wave';
  }
  if (lower.includes('shimmer') || lower.includes('gold') || lower.includes('shine')) {
    return 'gold-shimmer';
  }
  if (lower.includes('float') || lower.includes('hover') || lower.includes('levitate')) {
    return 'float-3d';
  }
  if (lower.includes('zoom') || lower.includes('scale') || lower.includes('cinematic')) {
    return 'cinematic-zoom';
  }
  if (lower.includes('pulse') || lower.includes('glow') || lower.includes('heart')) {
    return 'glow-pulse';
  }
  if (lower.includes('tilt') || lower.includes('swing') || lower.includes('wobble') || lower.includes('3d')) {
    return 'kinetic-tilt';
  }
  return 'slide-sweep';
}

function isVisualMediaAnimUrl(url: string): boolean {
  return /\.(mp4|webm|gif|webp)(\?|#|$)/i.test(url.trim());
}

function isVideoAnimUrl(url: string): boolean {
  return /\.(mp4|webm)(\?|#|$)/i.test(url.trim());
}

function isLikelyJsonAnimUrl(url: string): boolean {
  const clean = url.trim().toLowerCase();
  return (
    clean.endsWith('.json') ||
    clean.includes('.json?') ||
    clean.includes('lottiefiles.com') ||
    clean.includes('lottie.host')
  );
}

interface AmbientUrlBackdropProps {
  animationUrl: string;
  stripSourceWords: boolean;
  speed: AnimationSpeed;
}

const AmbientUrlBackdrop: React.FC<AmbientUrlBackdropProps> = ({
  animationUrl,
  stripSourceWords,
  speed,
}) => {
  const lottieContainerRef = useRef<HTMLDivElement>(null);
  const [lottieReady, setLottieReady] = useState(false);

  const cleanUrl = animationUrl.trim();
  const isMedia = isVisualMediaAnimUrl(cleanUrl);
  const isVideo = isVideoAnimUrl(cleanUrl);
  const tryLottie = Boolean(cleanUrl && !isMedia && (isLikelyJsonAnimUrl(cleanUrl) || cleanUrl.startsWith('https://')));

  useEffect(() => {
    if (!tryLottie || !lottieContainerRef.current) return;
    let cancelled = false;
    let instance: AnimationItem | null = null;

    const load = async () => {
      try {
        const res = await fetch(cleanUrl);
        if (!res.ok) return;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('json') && !cleanUrl.toLowerCase().includes('.json')) {
          return;
        }
        const json = (await res.json()) as LottieJsonLike;
        if (!json || !Array.isArray(json.layers) || cancelled || !lottieContainerRef.current) {
          return;
        }
        const safeData = stripSourceWords ? stripLottieTextLayers(json) : json;
        instance = lottie.loadAnimation({
          container: lottieContainerRef.current,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          animationData: safeData,
        });
        instance.setSpeed(speed === 'slow' ? 0.65 : speed === 'fast' ? 1.5 : 1);
        setLottieReady(true);
      } catch {
        // Fallback smoothly to CSS/Motion preset animation on CORS or non-JSON links
      }
    };

    load();
    return () => {
      cancelled = true;
      setLottieReady(false);
      if (instance) {
        instance.destroy();
      }
    };
  }, [cleanUrl, stripSourceWords, speed, tryLottie]);

  if (!cleanUrl) return null;

  if (isMedia) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] opacity-30 mix-blend-screen z-0"
      >
        {isVideo ? (
          <video
            src={cleanUrl}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={cleanUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}
      </div>
    );
  }

  return (
    <div
      ref={lottieContainerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] z-0 transition-opacity duration-500 ${
        lottieReady ? 'opacity-45 mix-blend-screen' : 'opacity-0'
      }`}
    />
  );
};

interface SmartMotionWrapperProps {
  config?: ElementAnimationConfig;
  accentColor?: string;
  className?: string;
  inline?: boolean;
  children: React.ReactNode;
}

export const SmartMotionWrapper: React.FC<SmartMotionWrapperProps> = ({
  config,
  accentColor = '#C6A15B',
  className = '',
  inline = false,
  children,
}) => {
  const preset = inferPresetFromUrl(config?.animationUrl || '', config?.preset || 'none');
  const durationScale = resolveSpeedMultiplier(config?.speed);
  const hasUrl = Boolean(config?.animationUrl?.trim());
  const stripWords = config?.stripSourceWords !== false;

  const motionProps = useMemo(() => {
    switch (preset) {
      case 'float-3d':
        return {
          animate: { y: [0, -6, 0], rotateX: [0, 2, 0] },
          transition: {
            duration: 3.4 * durationScale,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        };
      case 'glow-pulse':
        return {
          animate: {
            scale: [1, 1.02, 1],
            filter: [
              'drop-shadow(0 0 0px rgba(198,161,91,0))',
              `drop-shadow(0 0 14px ${accentColor}66)`,
              'drop-shadow(0 0 0px rgba(198,161,91,0))',
            ],
          },
          transition: {
            duration: 2.6 * durationScale,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        };
      case 'cinematic-zoom':
        return {
          initial: { opacity: 0, scale: 0.94 },
          whileInView: { opacity: 1, scale: 1 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.85 * durationScale, ease: [0.16, 1, 0.3, 1] as const },
        };
      case 'slide-sweep':
        return {
          initial: { opacity: 0, x: -24 },
          whileInView: { opacity: 1, x: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.7 * durationScale, ease: [0.16, 1, 0.3, 1] as const },
        };
      case 'kinetic-tilt':
        return {
          animate: { rotate: [-1.2, 1.2, -1.2], y: [0, -3, 0] },
          transition: {
            duration: 3.2 * durationScale,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        };
      case 'gold-shimmer':
        return {
          animate: {
            opacity: [0.92, 1, 0.92],
            filter: [
              'brightness(1)',
              'brightness(1.18)',
              'brightness(1)',
            ],
          },
          transition: {
            duration: 2.4 * durationScale,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        };
      case 'letter-wave':
        return {
          animate: { y: [0, -4, 0] },
          transition: {
            duration: 2.2 * durationScale,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        };
      default:
        return {};
    }
  }, [preset, durationScale, accentColor]);

  if (preset === 'none' && !hasUrl) {
    return inline ? <span className={className}>{children}</span> : <div className={className}>{children}</div>;
  }

  const Tag = inline ? motion.span : motion.div;

  return (
    <Tag
      className={`relative ${inline ? 'inline-flex items-center' : ''} ${className}`}
      {...motionProps}
    >
      {hasUrl && (
        <AmbientUrlBackdrop
          animationUrl={config!.animationUrl}
          stripSourceWords={stripWords}
          speed={config?.speed || 'normal'}
        />
      )}
      <span className={inline ? 'relative z-10 inline-flex items-center' : 'relative z-10 block w-full'}>
        {children}
      </span>
    </Tag>
  );
};

interface SmartAnimatedTextProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  className?: string;
  accentWordIndexes?: number[];
  accentColor?: string;
  triggerOnMount?: boolean;
  delay?: number;
  config?: ElementAnimationConfig;
}

/**
 * Renders strictly the website's own words and letters while applying
 * per-letter or per-word kinetic choreography and any sanitized animation URL aura.
 */
export const SmartAnimatedText: React.FC<SmartAnimatedTextProps> = ({
  text,
  as = 'h2',
  className = '',
  accentWordIndexes = [],
  accentColor = '#C6A15B',
  triggerOnMount = false,
  delay = 0,
  config,
}) => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const Tag = as;
  const preset = inferPresetFromUrl(config?.animationUrl || '', config?.preset || 'none');
  const durationScale = resolveSpeedMultiplier(config?.speed);
  const perLetter = Boolean(config?.applyToLetters || preset === 'letter-wave');
  const hasUrl = Boolean(config?.animationUrl?.trim());
  const wordStagger = Math.min(0.075, 0.45 / Math.max(words.length, 1));

  return (
    <div className="relative">
      {hasUrl && (
        <AmbientUrlBackdrop
          animationUrl={config!.animationUrl}
          stripSourceWords={config?.stripSourceWords !== false}
          speed={config?.speed || 'normal'}
        />
      )}
      <Tag className={`relative z-10 [text-wrap:balance] ${className}`} aria-label={text}>
        {words.map((word, wordIdx) => {
          const isAccent = accentWordIndexes.includes(wordIdx);

          if (perLetter) {
            const chars = Array.from(word);
            return (
              <span
                key={`${word}-${wordIdx}`}
                className="inline-block whitespace-nowrap mr-[0.28em] last:mr-0"
              >
                {chars.map((char, charIdx) => {
                  const totalIdx = wordIdx * 4 + charIdx;
                  const loopAnim =
                    preset === 'letter-wave'
                      ? { y: [0, -5, 0], opacity: [0.88, 1, 0.88] }
                      : preset === 'glow-pulse'
                        ? { scale: [1, 1.08, 1], color: [isAccent ? accentColor : '#FFFFFF', accentColor, isAccent ? accentColor : '#FFFFFF'] }
                        : preset === 'kinetic-tilt'
                          ? { rotate: [-4, 4, -4], y: [0, -3, 0] }
                          : { y: '0%', opacity: 1 };

                  const isLoop = ['letter-wave', 'glow-pulse', 'kinetic-tilt', 'float-3d', 'gold-shimmer'].includes(preset);

                  return (
                    <motion.span
                      key={`${char}-${charIdx}`}
                      style={isAccent ? { color: accentColor } : undefined}
                      className="inline-block will-change-transform"
                      initial={isLoop ? { opacity: 1, y: 0 } : { y: '95%', opacity: 0 }}
                      animate={
                        isLoop
                          ? loopAnim
                          : triggerOnMount
                            ? { y: '0%', opacity: 1 }
                            : undefined
                      }
                      whileInView={
                        isLoop || triggerOnMount ? undefined : { y: '0%', opacity: 1 }
                      }
                      viewport={isLoop || triggerOnMount ? undefined : { once: true, amount: 0.25 }}
                      transition={{
                        duration: (isLoop ? 1.8 : 0.55) * durationScale,
                        delay: (isLoop ? 0 : delay) + totalIdx * 0.032 * durationScale,
                        repeat: isLoop ? Infinity : 0,
                        ease: isLoop ? 'easeInOut' : [0.16, 1, 0.3, 1],
                      }}
                    >
                      {char}
                    </motion.span>
                  );
                })}
              </span>
            );
          }

          const loopContainerAnim =
            preset === 'float-3d'
              ? { y: [0, -4, 0] }
              : preset === 'gold-shimmer'
                ? { opacity: [0.85, 1, 0.85] }
                : preset === 'glow-pulse'
                  ? { scale: [1, 1.03, 1] }
                  : null;

          return (
            <span
              key={`${word}-${wordIdx}`}
              className="inline-block overflow-hidden align-bottom mr-[0.28em] last:mr-0 pb-[0.06em]"
            >
              <motion.span
                style={isAccent ? { color: accentColor } : undefined}
                className="inline-block will-change-transform"
                initial={{ y: '108%', opacity: 0 }}
                animate={
                  loopContainerAnim
                    ? { y: '0%', ...loopContainerAnim }
                    : triggerOnMount
                      ? { y: '0%', opacity: 1 }
                      : undefined
                }
                whileInView={
                  loopContainerAnim || triggerOnMount ? undefined : { y: '0%', opacity: 1 }
                }
                viewport={
                  loopContainerAnim || triggerOnMount ? undefined : { once: true, amount: 0.35 }
                }
                transition={
                  loopContainerAnim
                    ? {
                        duration: 2.5 * durationScale,
                        delay: wordIdx * 0.08 * durationScale,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                    : {
                        duration: 0.72 * durationScale,
                        delay: delay + wordIdx * wordStagger,
                        ease: [0.16, 1, 0.3, 1],
                      }
                }
              >
                {word}
              </motion.span>
            </span>
          );
        })}
      </Tag>
    </div>
  );
};
