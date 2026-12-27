'use client';
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import confetti from 'canvas-confetti';

gsap.registerPlugin(ScrollTrigger);

export default function ScrollStory({
  containerRef,
  chapters = [],
  reducedMotion = false,
  onScreenChange,
  onProgressChange,
  onGlobalProgress
}) {
  useEffect(() => {
    const root = containerRef?.current;
    if (!root) return;

    let confettiPlayed = false;

    const ctx = gsap.context(() => {
      // Global scroll progress drives PageBackdrop 5-layer crossfade & dotted ball path
      ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => onGlobalProgress?.(self.progress)
      });

      // Chapter triggers swap PhoneFrame screen deterministically as user scrolls
      chapters.forEach(({ selector, screen }) => {
        const el = root.querySelector(selector);
        if (!el) return;

        ScrollTrigger.create({
          trigger: el,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => onScreenChange?.(screen),
          onEnterBack: () => onScreenChange?.(screen),
          onUpdate: (self) => onProgressChange?.(self.progress)
        });

        // Line-mask headline reveal once per section
        if (!reducedMotion) {
          const heading = el.querySelector('[data-reveal="headline"]');
          if (heading) {
            gsap.fromTo(
              heading,
              { opacity: 0.25, y: 18 },
              {
                opacity: 1,
                y: 0,
                duration: 0.55,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 78%',
                  once: true
                }
              }
            );
          }
        }
      });

      // Restrained Champion confetti burst once (~1.5s)
      const championEl = root.querySelector('[data-chapter="champion"]');
      if (championEl && !reducedMotion) {
        ScrollTrigger.create({
          trigger: championEl,
          start: 'top 58%',
          once: true,
          onEnter: () => {
            if (confettiPlayed) return;
            confettiPlayed = true;
            try {
              confetti({
                particleCount: 48,
                spread: 62,
                origin: { y: 0.62 },
                colors: ['#059669', '#D9A441', '#F4F1E6', '#F2C230'],
                disableForReducedMotion: true
              });
            } catch (e) {}
          }
        });
      }
    }, root);

    return () => {
      ctx.revert();
    };
  }, [containerRef, chapters, reducedMotion, onScreenChange, onProgressChange, onGlobalProgress]);

  return null;
}

