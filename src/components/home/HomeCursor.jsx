'use client';
import React, { useEffect, useRef, useState } from 'react';
import { getEffectiveReduceMotion } from '../common/ReduceMotionToggle';

const INTERACTIVE_SELECTOR = 'a, button, [role="button"], .card-interactive, [data-cursor="interactive"]';
const TEXT_INPUT_SELECTOR = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]';

export default function HomeCursor() {
  const [enabled, setEnabled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isOverInput, setIsOverInput] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  const cursorRef = useRef(null);
  const posRef = useRef({ x: -100, y: -100, tx: -100, ty: -100, angle: 0, lastX: -100, lastY: -100 });
  const rafRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia?.('(pointer: fine)')?.matches;
    if (!finePointer) return;

    const rmQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    setReducedMotion(getEffectiveReduceMotion());
    setEnabled(true);

    const syncRm = () => setReducedMotion(getEffectiveReduceMotion());
    rmQuery?.addEventListener?.('change', syncRm);
    window.addEventListener('turf:reduce-motion', syncRm);
    return () => {
      rmQuery?.removeEventListener?.('change', syncRm);
      window.removeEventListener('turf:reduce-motion', syncRm);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    if (reducedMotion) {
      // Static ball CSS cursor or standard arrow — no rolling, spring, or ripple
      const svgCursor = encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/><path d="M7 6c4 5 4 11 0 16M21 6c-4 5-4 11 0 16" fill="none" stroke="#fef3c7" stroke-width="1.6" stroke-dasharray="2.5 2"/></svg>'
      );
      document.documentElement.style.cursor = `url("data:image/svg+xml,${svgCursor}") 14 14, auto`;
      return () => {
        document.documentElement.style.cursor = '';
      };
    }

    const styleEl = document.createElement('style');
    styleEl.id = 'home-cricket-cursor-style';
    styleEl.textContent = `
      html.home-cursor-active, html.home-cursor-active * { cursor: none !important; }
      html.home-cursor-active input,
      html.home-cursor-active textarea,
      html.home-cursor-active select,
      html.home-cursor-active [contenteditable="true"] { cursor: text !important; }
    `;
    document.head.appendChild(styleEl);

    const onMouseMove = (e) => {
      if (!hasMoved) {
        setHasMoved(true);
        document.documentElement.classList.add('home-cursor-active');
      }
      setIsVisible(true);
      posRef.current.tx = e.clientX;
      posRef.current.ty = e.clientY;
      if (posRef.current.x < -50) {
        posRef.current.x = e.clientX;
        posRef.current.y = e.clientY;
        posRef.current.lastX = e.clientX;
        posRef.current.lastY = e.clientY;
      }

      const target = e.target;
      const overText = Boolean(target?.closest?.(TEXT_INPUT_SELECTOR));
      setIsOverInput(overText);
      setIsInteractive(!overText && Boolean(target?.closest?.(INTERACTIVE_SELECTOR)));
    };

    const onMouseDown = () => {
      setIsPressed(true);
      setRippleKey((k) => k + 1);
    };
    const onMouseUp = () => setIsPressed(false);
    const onMouseLeave = () => setIsVisible(false);

    let lastScrollY = window.scrollY || 0;
    const onScrollSpin = () => {
      const sy = window.scrollY || 0;
      const delta = sy - lastScrollY;
      lastScrollY = sy;
      posRef.current.angle = (posRef.current.angle + delta * 0.65) % 360;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('mouseup', onMouseUp, { passive: true });
    window.addEventListener('scroll', onScrollSpin, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    const tick = () => {
      const p = posRef.current;
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      p.x += dx * 0.28;
      p.y += dy * 0.28;

      const stepX = p.x - p.lastX;
      const stepY = p.y - p.lastY;
      const dist = Math.hypot(stepX, stepY);
      const dir = stepX >= 0 ? 1 : -1;
      p.angle = (p.angle + dist * 2.2 * dir) % 360;
      p.lastX = p.x;
      p.lastY = p.y;

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
        const ball = cursorRef.current.firstElementChild;
        if (ball) {
          ball.style.transform = `translate(-50%, -50%) rotate(${p.angle.toFixed(1)}deg)`;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('scroll', onScrollSpin);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.documentElement.classList.remove('home-cursor-active');
      styleEl.remove();
    };
  }, [enabled, reducedMotion, hasMoved]);

  if (!enabled || reducedMotion || !hasMoved || !isVisible || isOverInput) {
    return null;
  }

  const size = isInteractive ? 44 : 28;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 9999,
        pointerEvents: 'none',
        willChange: 'transform'
      }}
    >
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          transition: 'width 0.16s ease, height 0.16s ease',
          position: 'relative',
          transform: 'translate(-50%, -50%)'
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 28 28"
          style={{
            display: 'block',
            transform: isPressed ? 'scale(0.86, 1.08)' : 'scale(1)',
            transition: 'transform 0.1s ease'
          }}
        >
          <defs>
            <radialGradient id="cricketBallGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="45%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
          </defs>
          <circle cx="14" cy="14" r="12.5" fill="url(#cricketBallGrad)" stroke="#7f1d1d" strokeWidth="1" />
          {/* Highlight */}
          <ellipse cx="10" cy="9" rx="3.2" ry="1.8" fill="rgba(255,255,255,0.28)" transform="rotate(-25 10 9)" />
          {/* Raised seam with cream stitch lines */}
          <path d="M8.5 3.5 C12.5 9.5, 12.5 18.5, 8.5 24.5" fill="none" stroke="#fef3c7" strokeWidth="1.35" strokeDasharray="2.2 1.6" />
          <path d="M11 3 C15 9.5, 15 18.5, 11 25" fill="none" stroke="#fef3c7" strokeWidth="1.35" strokeDasharray="2.2 1.6" />
        </svg>
        {isPressed && (
          <span
            key={rippleKey}
            style={{
              position: 'absolute',
              inset: -4,
              borderRadius: '9999px',
              border: '2px solid #fef3c7',
              opacity: 0.7,
              pointerEvents: 'none'
            }}
          />
        )}
      </div>
    </div>
  );
}

