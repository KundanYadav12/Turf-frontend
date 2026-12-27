'use client';
import React, { useEffect, useRef, useState } from 'react';

export default function PickleballCourtScene({ reducedMotion = false }) {
  const wrapRef = useRef(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting && !document.hidden),
      { threshold: 0.08 }
    );
    io.observe(el);
    const onVis = () => setInView(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const animate = inView && !reducedMotion;

  return (
    <div ref={wrapRef} aria-hidden="true" style={{ width: '100%', maxWidth: '520px', overflow: 'hidden' }}>
      <style>{`
        @keyframes pbBallRally {
          0%   { transform: translate3d(70px, 55px, 0) scale(1); }
          25%  { transform: translate3d(200px, 92px, 0) scale(1.22); }
          50%  { transform: translate3d(330px, 128px, 0) scale(1); }
          75%  { transform: translate3d(200px, 84px, 0) scale(1.22); }
          100% { transform: translate3d(70px, 55px, 0) scale(1); }
        }
        @keyframes pbShadowRally {
          0%   { transform: translate3d(70px, 68px, 0) scale(1); opacity: 0.35; }
          25%  { transform: translate3d(200px, 114px, 0) scale(0.75); opacity: 0.2; }
          50%  { transform: translate3d(330px, 141px, 0) scale(1); opacity: 0.35; }
          75%  { transform: translate3d(200px, 106px, 0) scale(0.75); opacity: 0.2; }
          100% { transform: translate3d(70px, 68px, 0) scale(1); opacity: 0.35; }
        }
      `}</style>
      <svg viewBox="0 0 400 200" width="100%" style={{ display: 'block', height: 'auto' }}>
        <rect x="24" y="20" width="352" height="160" fill="rgba(11, 61, 46, 0.72)" stroke="#F4F1E6" strokeWidth="2.5" />
        <rect x="136" y="20" width="128" height="160" fill="rgba(5, 150, 105, 0.28)" stroke="#F4F1E6" strokeWidth="2" />
        <line x1="24" y1="100" x2="136" y2="100" stroke="#F4F1E6" strokeWidth="2" />
        <line x1="264" y1="100" x2="376" y2="100" stroke="#F4F1E6" strokeWidth="2" />
        <line x1="200" y1="14" x2="200" y2="186" stroke="#F4F1E6" strokeWidth="3.5" strokeDasharray="5 3" />

        <ellipse
          cx="0"
          cy="0"
          rx="8"
          ry="4"
          fill="#000000"
          style={{
            transform: 'translate3d(200px, 106px, 0)',
            opacity: 0.3,
            animation: animate ? 'pbShadowRally 9s ease-in-out infinite' : 'none'
          }}
        />
        <circle
          cx="0"
          cy="0"
          r="8"
          fill="#F2C230"
          stroke="#F4F1E6"
          strokeWidth="1.5"
          style={{
            transform: 'translate3d(200px, 90px, 0)',
            animation: animate ? 'pbBallRally 9s ease-in-out infinite' : 'none'
          }}
        />
      </svg>
    </div>
  );
}
