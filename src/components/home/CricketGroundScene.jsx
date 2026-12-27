'use client';
import React, { useEffect, useRef, useState } from 'react';

export default function CricketGroundScene({ reducedMotion = false }) {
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

  const fielders = [
    [130, 52], [270, 52], [84, 105], [316, 105],
    [125, 165], [275, 165], [200, 32], [242, 145]
  ];

  return (
    <div ref={wrapRef} aria-hidden="true" style={{ width: '100%', maxWidth: '520px', overflow: 'hidden' }}>
      <style>{`
        @keyframes cricketDeliveryShot {
          0%   { transform: translate3d(200px, 76px, 0); opacity: 1; }
          35%  { transform: translate3d(200px, 126px, 0); opacity: 1; }
          75%  { transform: translate3d(346px, 60px, 0); opacity: 1; }
          100% { transform: translate3d(346px, 60px, 0); opacity: 0; }
        }
        @keyframes fourBurst {
          0%, 68% { opacity: 0; transform: translate3d(325px, 46px, 0) scale(0.7); }
          78%, 92% { opacity: 1; transform: translate3d(325px, 46px, 0) scale(1); }
          100% { opacity: 0; transform: translate3d(325px, 46px, 0) scale(1.05); }
        }
      `}</style>
      <svg viewBox="0 0 400 220" width="100%" style={{ display: 'block', height: 'auto' }}>
        <ellipse cx="200" cy="110" rx="172" ry="92" fill="rgba(11, 61, 46, 0.72)" stroke="#F4F1E6" strokeWidth="2.5" />
        <ellipse cx="200" cy="110" rx="92" ry="54" fill="none" stroke="rgba(244,241,230,0.65)" strokeWidth="1.5" strokeDasharray="5 4" />
        <rect x="188" y="72" width="24" height="76" rx="2" fill="#D6C29F" />
        <line x1="186" y1="82" x2="214" y2="82" stroke="#F4F1E6" strokeWidth="1.5" />
        <line x1="186" y1="138" x2="214" y2="138" stroke="#F4F1E6" strokeWidth="1.5" />

        {fielders.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="4.5" fill="#F4F1E6" opacity="0.9" />
        ))}

        <line x1="200" y1="126" x2="346" y2="60" stroke="#F4F1E6" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.6" />

        <circle
          cx="0"
          cy="0"
          r="6"
          fill="#DC2626"
          stroke="#F4F1E6"
          strokeWidth="1.2"
          style={{
            transform: 'translate3d(290px, 85px, 0)',
            animation: animate ? 'cricketDeliveryShot 10s ease-in-out infinite' : 'none'
          }}
        />

        <g
          style={{
            transform: 'translate3d(325px, 46px, 0)',
            opacity: animate ? 0 : 1,
            animation: animate ? 'fourBurst 10s ease-in-out infinite' : 'none'
          }}
        >
          <circle cx="0" cy="0" r="14" fill="#DC2626" stroke="#F4F1E6" strokeWidth="1.5" />
          <text x="0" y="5" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800">4</text>
        </g>
      </svg>
    </div>
  );
}
