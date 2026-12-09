import React from 'react';
import { motion } from 'motion/react';
import type { ElementAnimationConfig } from '../data/siteConfigDefault.ts';
import { SmartAnimatedText } from './SmartMotion.tsx';

interface AnimatedHeadlineProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  accentWordIndexes?: number[];
  accentColor?: string;
  triggerOnMount?: boolean;
  delay?: number;
  animationConfig?: ElementAnimationConfig;
}

export const AnimatedHeadline: React.FC<AnimatedHeadlineProps> = ({
  text,
  as = 'h2',
  className = '',
  accentWordIndexes = [],
  accentColor = '#C6A15B',
  triggerOnMount = false,
  delay = 0,
  animationConfig,
}) => {
  const hasCustomAnim = Boolean(
    animationConfig &&
      (animationConfig.preset !== 'none' ||
        animationConfig.animationUrl.trim() ||
        animationConfig.applyToLetters)
  );

  if (hasCustomAnim) {
    return (
      <SmartAnimatedText
        text={text}
        as={as}
        className={`font-display ${className}`}
        accentWordIndexes={accentWordIndexes}
        accentColor={accentColor}
        triggerOnMount={triggerOnMount}
        delay={delay}
        config={animationConfig}
      />
    );
  }

  const words = text.trim().split(/\s+/).filter(Boolean);
  const Tag = as;
  const wordStagger = Math.min(0.075, 0.45 / Math.max(words.length, 1));

  return (
    <Tag
      className={`font-display [text-wrap:balance] ${className}`}
      aria-label={text}
    >
      {words.map((word, index) => {
        const isAccent = accentWordIndexes.includes(index);
        return (
          <span
            key={`${word}-${index}`}
            className="inline-block overflow-hidden align-bottom mr-[0.28em] last:mr-0 pb-[0.06em]"
          >
            <motion.span
              style={isAccent ? { color: accentColor } : undefined}
              className="inline-block will-change-transform"
              initial={{ y: '108%', opacity: 0 }}
              {...(triggerOnMount
                ? { animate: { y: '0%', opacity: 1 } }
                : {
                    whileInView: { y: '0%', opacity: 1 },
                    viewport: { once: true, amount: 0.35 },
                  })}
              transition={{
                duration: 0.72,
                delay: delay + index * wordStagger,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
};
