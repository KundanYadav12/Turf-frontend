'use client';
import React, { useEffect, useState } from 'react';

const BACKDROP_ICONS = [
  { id: 'pb-bat', x: 76, y: 14, size: 52, color: '#FF3B30', op: 0.34, dur: 9 },
  { id: 'pb-cball', x: 54, y: 22, size: 30, color: '#FF3B30', op: 0.38, dur: 7 },
  { id: 'pb-stumps', x: 91, y: 28, size: 58, color: '#FFB020', op: 0.28, dur: 11 },
  { id: 'pb-racket', x: 58, y: 54, size: 54, color: '#22D3EE', op: 0.3, dur: 10 },
  { id: 'pb-shuttle', x: 66, y: 12, size: 36, color: '#22D3EE', op: 0.36, dur: 8 },
  { id: 'pb-paddle', x: 92, y: 64, size: 54, color: '#FFD60A', op: 0.32, dur: 9.5 },
  { id: 'pb-pball', x: 52, y: 74, size: 32, color: '#FFD60A', op: 0.38, dur: 7.5 },
  { id: 'pb-tennis', x: 84, y: 82, size: 36, color: '#C6F432', op: 0.32, dur: 8.5 },
  { id: 'pb-football', x: 3, y: 86, size: 42, color: '#FFFBEF', op: 0.24, dur: 10.5 },
  { id: 'pb-whistle', x: 62, y: 86, size: 38, color: '#22D3EE', op: 0.3, dur: 8.8 },
  { id: 'pb-cball', x: 95, y: 16, size: 28, color: '#FF3B30', op: 0.34, dur: 7.2 },
  { id: 'pb-paddle', x: 4, y: 16, size: 44, color: '#FFD60A', op: 0.24, dur: 11.5 }
];

export default function PageBackdrop({
  scrollProgress = 0,
  reducedMotion = false,
  isLight = true
}) {
  const [isMobile, setIsMobile] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    const onVis = () => setTabHidden(document.hidden);
    window.addEventListener('resize', check, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('resize', check);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const animate = !reducedMotion && !tabHidden;
  const p = Math.max(0, Math.min(1, scrollProgress));

  // Layer opacities crossfade smoothly across 5 story stages
  const opHero = Math.max(0, 1 - p * 3.2);
  const opStages = Math.max(0, 1 - Math.abs(p - 0.24) * 3.8);
  const opScoring = Math.max(0, 1 - Math.abs(p - 0.48) * 3.6);
  const opStandings = Math.max(0, 1 - Math.abs(p - 0.72) * 3.6);
  const opClosing = Math.max(0, (p - 0.72) * 3.6);

  // Dark theme deepens gradient stops by ~15% without ever using black
  const darkTint = isLight ? 0 : 0.28;
  const visibleIcons = isMobile ? BACKDROP_ICONS.slice(0, 6) : BACKDROP_ICONS;

  // Ball path progress & active sport color
  const pathLen = 1400;
  const dashOffset = reducedMotion ? 0 : pathLen * (1 - p);
  const ballColor = p < 0.35 ? '#FF3B30' : p < 0.6 ? '#FFD60A' : p < 0.82 ? '#22D3EE' : '#FFB020';

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        backgroundColor: '#047857'
      }}
    >
      <style>{`
        @keyframes pbBackdropFloat {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50%      { transform: translate3d(0, -10px, 0) rotate(7deg); }
        }
        @keyframes pbBeamSweep {
          0%, 100% { opacity: 0.16; transform: rotate(-14deg) translate3d(-1%, 0, 0); }
          50%      { opacity: 0.26; transform: rotate(-10deg) translate3d(1%, 0, 0); }
        }
      `}</style>

      {/* Inline SVG Sprite (<60 KB) */}
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <symbol id="pb-bat" viewBox="0 0 48 48">
            <rect x="20" y="4" width="8" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <line x1="24" y1="30" x2="24" y2="44" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          </symbol>
          <symbol id="pb-cball" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <path d="M16 10c5 8 5 20 0 28M32 10c-5 8-5 20 0 28" fill="none" stroke="#FFFBEF" strokeWidth="1.8" strokeDasharray="3 2.5" />
          </symbol>
          <symbol id="pb-stumps" viewBox="0 0 48 48">
            <line x1="14" y1="12" x2="14" y2="42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="24" y1="12" x2="24" y2="42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="34" y1="12" x2="34" y2="42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="12" y1="10" x2="23" y2="10" stroke="#FFFBEF" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="25" y1="10" x2="36" y2="10" stroke="#FFFBEF" strokeWidth="2.4" strokeLinecap="round" />
          </symbol>
          <symbol id="pb-racket" viewBox="0 0 48 48">
            <ellipse cx="24" cy="18" rx="11" ry="14" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <line x1="24" y1="32" x2="24" y2="45" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </symbol>
          <symbol id="pb-shuttle" viewBox="0 0 48 48">
            <path d="M14 10 L21 30 L27 30 L34 10 Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="24" cy="35" r="5" fill="currentColor" opacity="0.6" />
          </symbol>
          <symbol id="pb-paddle" viewBox="0 0 48 48">
            <rect x="13" y="6" width="22" height="26" rx="8" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <line x1="24" y1="32" x2="24" y2="44" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </symbol>
          <symbol id="pb-pball" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <circle cx="19" cy="19" r="2.2" fill="currentColor" />
            <circle cx="29" cy="19" r="2.2" fill="currentColor" />
            <circle cx="24" cy="28" r="2.2" fill="currentColor" />
          </symbol>
          <symbol id="pb-tennis" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <path d="M12 15c6 5 6 13 0 18M36 15c-6 5-6 13 0 18" fill="none" stroke="#FFFBEF" strokeWidth="1.8" />
          </symbol>
          <symbol id="pb-football" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <polygon points="24,15 31,21 28,29 20,29 17,21" fill="none" stroke="currentColor" strokeWidth="2" />
          </symbol>
          <symbol id="pb-whistle" viewBox="0 0 48 48">
            <circle cx="19" cy="28" r="10" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <path d="M24 20 H40 V26 H29" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          </symbol>
        </defs>
      </svg>

      {/* 5 Stacked Scroll-Crossfaded Stadium Gradient Layers (opacity only) */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #047857 0%, #0E9F6E 52%, #0F766E 100%)', opacity: opHero }} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 72% 35%, rgba(34,211,238,0.22), transparent 55%), linear-gradient(135deg, #0F766E 0%, #047857 100%)', opacity: opStages }} />
      {!isMobile && (
        <>
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 70% 42%, rgba(255,214,10,0.2), transparent 50%), radial-gradient(circle at 30% 70%, rgba(255,59,48,0.16), transparent 52%), linear-gradient(135deg, #047857 0%, #0F766E 100%)', opacity: opScoring }} />
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 72% 35%, rgba(198,244,50,0.2), transparent 50%), radial-gradient(circle at 25% 75%, rgba(255,176,32,0.18), transparent 50%), linear-gradient(135deg, #0B6B5E 0%, #047857 100%)', opacity: opStandings }} />
        </>
      )}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 65% 75%, rgba(198,244,50,0.26), transparent 58%), linear-gradient(180deg, #047857 0%, #064E3B 100%)', opacity: opClosing }} />

      {/* Dark theme subtle deepening overlay (never black, deepest allowed #064E3B) */}
      {darkTint > 0 && (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: '#064E3B', opacity: darkTint }} />
      )}

      {/* Soft Angled Warm-White Floodlight Beams */}
      <div
        style={{
          position: 'absolute',
          top: '-15%',
          right: '14%',
          width: '280px',
          height: '130%',
          background: 'linear-gradient(180deg, rgba(255,251,239,0.2) 0%, rgba(255,251,239,0) 76%)',
          transform: 'rotate(12deg)',
          animation: animate ? 'pbBeamSweep 12s ease-in-out infinite' : 'none'
        }}
      />

      {/* Persistent Perspective Court & Pitch Floor Lines */}
      <svg viewBox="0 0 1440 420" preserveAspectRatio="none" style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: '42%', opacity: 0.16 }}>
        <polygon points="120,180 500,180 420,390 40,390" fill="none" stroke="#FFFBEF" strokeWidth="2" />
        <line x1="310" y1="180" x2="230" y2="390" stroke="#FFD60A" strokeWidth="2" strokeDasharray="6 4" />
        <polygon points="680,150 760,150 800,395 640,395" fill="rgba(255,251,239,0.16)" stroke="#FFFBEF" strokeWidth="2" />
        <polygon points="940,170 1340,170 1400,390 980,390" fill="none" stroke="#FFFBEF" strokeWidth="2" />
        <line x1="1140" y1="170" x2="1190" y2="390" stroke="#22D3EE" strokeWidth="2" />
      </svg>

      {/* Drifting Sport Icons (masked away from left text zone & bracket) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          WebkitMaskImage: 'linear-gradient(90deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.2) 45%, rgba(0,0,0,1) 62%)',
          maskImage: 'linear-gradient(90deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.2) 45%, rgba(0,0,0,1) 62%)'
        }}
      >
        {visibleIcons.map((ic, idx) => (
          <div
            key={`${ic.id}-${idx}`}
            style={{
              position: 'absolute',
              left: `${ic.x}%`,
              top: `${ic.y}%`,
              width: `${ic.size}px`,
              height: `${ic.size}px`,
              color: ic.color,
              opacity: ic.op,
              animation: animate ? `pbBackdropFloat ${ic.dur}s ease-in-out ${idx * 0.3}s infinite` : 'none'
            }}
          >
            <svg width="100%" height="100%"><use href={`#${ic.id}`} /></svg>
          </div>
        ))}
      </div>

      {/* Signature Scroll-Drawn Dotted Ball Path (Desktop/Tablet only) */}
      {!isMobile && (
        <svg viewBox="0 0 1440 900" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.5 }}>
          <path
            d="M 880 40 C 1220 180, 720 340, 1080 500 C 1320 620, 820 740, 1060 880"
            fill="none"
            stroke="#FFFBEF"
            strokeWidth="2.4"
            strokeDasharray="6 8"
            strokeDashoffset={dashOffset}
          />
          <circle
            cx={880 + Math.sin(p * Math.PI * 3) * 160}
            cy={40 + p * 820}
            r="9"
            fill={ballColor}
            stroke="#FFFBEF"
            strokeWidth="2"
          />
        </svg>
      )}
    </div>
  );
}

