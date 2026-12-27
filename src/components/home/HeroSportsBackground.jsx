'use client';
import React, { useEffect, useRef, useState } from 'react';

const MID_ICONS = [
  { id: 'ico-bat', x: 74, y: 18, size: 52, color: '#FF3B30', op: 0.34, dur: 9, delay: 0.1 },
  { id: 'ico-cball', x: 46, y: 24, size: 32, color: '#FF3B30', op: 0.4, dur: 7, delay: 0.2 },
  { id: 'ico-stumps', x: 89, y: 34, size: 64, color: '#FFB020', op: 0.3, dur: 11, delay: 0.35 },
  { id: 'ico-racket', x: 54, y: 58, size: 58, color: '#22D3EE', op: 0.32, dur: 10, delay: 0.15 },
  { id: 'ico-shuttle', x: 64, y: 14, size: 38, color: '#22D3EE', op: 0.38, dur: 8, delay: 0.45 },
  { id: 'ico-paddle', x: 92, y: 66, size: 56, color: '#FFD60A', op: 0.34, dur: 9.5, delay: 0.25 },
  { id: 'ico-pball', x: 44, y: 74, size: 34, color: '#FFD60A', op: 0.42, dur: 7.5, delay: 0.5 },
  { id: 'ico-tennis', x: 82, y: 80, size: 36, color: '#C6F432', op: 0.34, dur: 8.5, delay: 0.6 },
  { id: 'ico-football', x: 10, y: 84, size: 48, color: '#FFFBEF', op: 0.26, dur: 10.5, delay: 0.3 },
  { id: 'ico-bball', x: 35, y: 12, size: 44, color: '#FFB020', op: 0.28, dur: 9.2, delay: 0.7 },
  { id: 'ico-whistle', x: 58, y: 84, size: 40, color: '#22D3EE', op: 0.32, dur: 8.8, delay: 0.55 },
  { id: 'ico-cball', x: 95, y: 16, size: 28, color: '#FF3B30', op: 0.36, dur: 7.2, delay: 0.8 }
];

const NEAR_ICONS = [
  { id: 'ico-paddle', x: 94, y: 48, size: 108, color: '#FFD60A', op: 0.16, dur: 12 },
  { id: 'ico-bat', x: 4, y: 58, size: 98, color: '#FF3B30', op: 0.14, dur: 11 },
  { id: 'ico-racket', x: 86, y: 8, size: 92, color: '#22D3EE', op: 0.15, dur: 13 }
];

const SPORT_COLORS = ['#FF3B30', '#FFD60A', '#22D3EE', '#FFB020', '#C6F432'];

export default function HeroSportsBackground({ reducedMotion = false }) {
  const wrapRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [arcIndex, setArcIndex] = useState(0); // 0: cricket, 1: pickleball, 2: shuttlecock
  const [bursts, setBursts] = useState([]);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 60);
    const checkMob = () => setIsMobile(window.innerWidth < 768);
    checkMob();
    window.addEventListener('resize', checkMob, { passive: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', checkMob);
    };
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting && !document.hidden),
      { threshold: 0.05 }
    );
    io.observe(el);
    const onVis = () => setInView(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const animate = ready && inView && !reducedMotion;

  // Turn-taking dotted arc every 7.5s
  useEffect(() => {
    if (!animate) return;
    const iv = setInterval(() => {
      setArcIndex((prev) => (prev + 1) % 3);
    }, 7500);
    return () => clearInterval(iv);
  }, [animate]);

  // Desktop pointer parallax (4-14px)
  useEffect(() => {
    if (!animate || isMobile) return;
    if (!window.matchMedia?.('(pointer: fine)')?.matches) return;
    const onMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x: nx * 12, y: ny * 10 });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [animate, isMobile]);

  const handleBackgroundClick = (e) => {
    if (reducedMotion || isMobile) return;
    if (e.target.closest('a, button, input, select')) return;
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now();
    const particles = Array.from({ length: 7 }).map((_, i) => ({
      dx: Math.cos((i / 7) * Math.PI * 2) * (28 + (i % 3) * 12),
      dy: Math.sin((i / 7) * Math.PI * 2) * (22 + (i % 2) * 14) + 18,
      color: SPORT_COLORS[i % SPORT_COLORS.length]
    }));
    setBursts((prev) => [...prev.slice(-2), { id, x, y, particles }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 900);
  };

  const visibleMid = isMobile ? MID_ICONS.slice(0, 6) : MID_ICONS;

  return (
    <div
      ref={wrapRef}
      onClick={handleBackgroundClick}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        zIndex: 0,
        background: 'linear-gradient(135deg, #047857 0%, #0E9F6E 52%, #0F766E 100%)'
      }}
    >
      <style>{`
        @keyframes heroBeamSweepA {
          0%, 100% { transform: rotate(-16deg) translate3d(-2%, 0, 0); opacity: 0.22; }
          50%      { transform: rotate(-11deg) translate3d(2%, 0, 0); opacity: 0.34; }
        }
        @keyframes heroBeamSweepB {
          0%, 100% { transform: rotate(15deg) translate3d(2%, 0, 0); opacity: 0.2; }
          50%      { transform: rotate(10deg) translate3d(-2%, 0, 0); opacity: 0.32; }
        }
        @keyframes heroIconPop {
          0%   { transform: scale(0.35); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes heroIconFloat {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50%      { transform: translate3d(0, -10px, 0) rotate(8deg); }
        }
        @keyframes heroArcTravel {
          0%   { offset-distance: 0%; opacity: 0; }
          15%  { opacity: 1; }
          85%  { opacity: 1; }
          100% { offset-distance: 100%; opacity: 0; }
        }
        @keyframes heroClickBurst {
          0%   { transform: translate3d(0, 0, 0) scale(1); opacity: 0.95; }
          100% { transform: translate3d(var(--dx), var(--dy), 0) scale(0.3); opacity: 0; }
        }
        .hero-mid-icon:hover {
          transform: scale(1.14) rotate(-8deg) !important;
        }
      `}</style>

      {/* Inline SVG Sprite Definitions (<symbol> reused via <use>) */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}>
        <defs>
          <symbol id="ico-bat" viewBox="0 0 48 48">
            <rect x="20" y="4" width="8" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <line x1="24" y1="30" x2="24" y2="44" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          </symbol>
          <symbol id="ico-cball" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <path d="M16 10c5 8 5 20 0 28M32 10c-5 8-5 20 0 28" fill="none" stroke="#FFFBEF" strokeWidth="1.8" strokeDasharray="3 2.5" />
          </symbol>
          <symbol id="ico-stumps" viewBox="0 0 48 48">
            <line x1="14" y1="12" x2="14" y2="42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="24" y1="12" x2="24" y2="42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="34" y1="12" x2="34" y2="42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="12" y1="10" x2="23" y2="10" stroke="#FFFBEF" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="25" y1="10" x2="36" y2="10" stroke="#FFFBEF" strokeWidth="2.4" strokeLinecap="round" />
          </symbol>
          <symbol id="ico-racket" viewBox="0 0 48 48">
            <ellipse cx="24" cy="18" rx="11" ry="14" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <line x1="24" y1="32" x2="24" y2="45" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            <line x1="16" y1="18" x2="32" y2="18" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
            <line x1="24" y1="8" x2="24" y2="28" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
          </symbol>
          <symbol id="ico-shuttle" viewBox="0 0 48 48">
            <path d="M14 10 L21 30 L27 30 L34 10 Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="24" cy="35" r="5" fill="currentColor" opacity="0.6" />
          </symbol>
          <symbol id="ico-paddle" viewBox="0 0 48 48">
            <rect x="13" y="6" width="22" height="26" rx="8" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <line x1="24" y1="32" x2="24" y2="44" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </symbol>
          <symbol id="ico-pball" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <circle cx="19" cy="19" r="2.2" fill="currentColor" />
            <circle cx="29" cy="19" r="2.2" fill="currentColor" />
            <circle cx="24" cy="28" r="2.2" fill="currentColor" />
          </symbol>
          <symbol id="ico-tennis" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <path d="M12 15c6 5 6 13 0 18M36 15c-6 5-6 13 0 18" fill="none" stroke="#FFFBEF" strokeWidth="1.8" />
          </symbol>
          <symbol id="ico-football" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <polygon points="24,15 31,21 28,29 20,29 17,21" fill="none" stroke="currentColor" strokeWidth="2" />
          </symbol>
          <symbol id="ico-bball" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <line x1="8" y1="24" x2="40" y2="24" stroke="currentColor" strokeWidth="1.8" />
            <line x1="24" y1="8" x2="24" y2="40" stroke="currentColor" strokeWidth="1.8" />
          </symbol>
          <symbol id="ico-whistle" viewBox="0 0 48 48">
            <circle cx="19" cy="28" r="10" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <path d="M24 20 H40 V26 H29" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          </symbol>
        </defs>
      </svg>

      {/* Soft Radial Floodlight Glow Behind Phone */}
      <div
        style={{
          position: 'absolute',
          right: '8%',
          top: '12%',
          width: '480px',
          height: '480px',
          borderRadius: '9999px',
          background: 'radial-gradient(circle, rgba(255,251,239,0.22) 0%, rgba(255,251,239,0) 70%)',
          pointerEvents: 'none'
        }}
      />

      {/* Two Soft Angled Warm-White Light Beams */}
      <div
        style={{
          position: 'absolute',
          top: '-15%',
          left: '16%',
          width: '260px',
          height: '130%',
          background: 'linear-gradient(180deg, rgba(255,251,239,0.22) 0%, rgba(255,251,239,0) 78%)',
          transform: 'rotate(-14deg)',
          animation: animate ? 'heroBeamSweepA 11s ease-in-out infinite' : 'none',
          pointerEvents: 'none'
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '-15%',
          right: '14%',
          width: '280px',
          height: '130%',
          background: 'linear-gradient(180deg, rgba(255,251,239,0.2) 0%, rgba(255,251,239,0) 78%)',
          transform: 'rotate(13deg)',
          animation: animate ? 'heroBeamSweepB 13s ease-in-out infinite' : 'none',
          pointerEvents: 'none'
        }}
      />

      {/* Far Layer: Perspective Floor (Pickleball Kitchen, Cricket Pitch, Badminton Court) */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '48%',
          opacity: 0.18,
          transform: `translate3d(${(parallax.x * 0.35).toFixed(1)}px, ${(parallax.y * 0.35).toFixed(1)}px, 0)`,
          pointerEvents: 'none'
        }}
      >
        {/* Pickleball Court with kitchen lines (left-center) */}
        <polygon points="120,180 500,180 420,390 40,390" fill="none" stroke="#FFFBEF" strokeWidth="2" />
        <line x1="225" y1="180" x2="145" y2="390" stroke="#FFFBEF" strokeWidth="1.8" />
        <line x1="395" y1="180" x2="315" y2="390" stroke="#FFFBEF" strokeWidth="1.8" />
        <line x1="310" y1="180" x2="230" y2="390" stroke="#FFD60A" strokeWidth="2.2" strokeDasharray="6 4" />
        {/* Cricket Pitch Strip with creases (center) */}
        <polygon points="680,150 760,150 800,395 640,395" fill="rgba(255,251,239,0.2)" stroke="#FFFBEF" strokeWidth="2" />
        <line x1="670" y1="190" x2="770" y2="190" stroke="#FFFBEF" strokeWidth="2" />
        <line x1="652" y1="345" x2="788" y2="345" stroke="#FFFBEF" strokeWidth="2" />
        {/* Badminton Court (right) */}
        <polygon points="940,170 1340,170 1400,390 980,390" fill="none" stroke="#FFFBEF" strokeWidth="2" />
        <line x1="1140" y1="170" x2="1190" y2="390" stroke="#22D3EE" strokeWidth="2" />
        <line x1="960" y1="275" x2="1370" y2="275" stroke="#FFFBEF" strokeWidth="1.6" />
      </svg>

      {/* Mid Layer: Floating Sport Icons (masked away from left headline/CTA zone) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate3d(${(parallax.x * 0.7).toFixed(1)}px, ${(parallax.y * 0.7).toFixed(1)}px, 0)`,
          pointerEvents: 'none'
        }}
      >
        {visibleMid.map((ic, idx) => (
          <div
            key={`${ic.id}-${idx}`}
            className="hero-mid-icon"
            style={{
              position: 'absolute',
              left: `${ic.x}%`,
              top: `${ic.y}%`,
              width: `${ic.size}px`,
              height: `${ic.size}px`,
              color: ic.color,
              opacity: ic.op,
              transition: 'transform 0.25s ease',
              animation: animate
                ? `heroIconPop 0.6s ease-out ${ic.delay}s both, heroIconFloat ${ic.dur}s ease-in-out ${ic.delay + 0.5}s infinite`
                : 'none'
            }}
          >
            <svg width="100%" height="100%"><use href={`#${ic.id}`} /></svg>
          </div>
        ))}
      </div>

      {/* Near Layer: Larger Edge Icons */}
      {!isMobile && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translate3d(${parallax.x.toFixed(1)}px, ${parallax.y.toFixed(1)}px, 0)`,
            pointerEvents: 'none'
          }}
        >
          {NEAR_ICONS.map((ic, idx) => (
            <div
              key={`near-${idx}`}
              style={{
                position: 'absolute',
                left: `${ic.x}%`,
                top: `${ic.y}%`,
                width: `${ic.size}px`,
                height: `${ic.size}px`,
                color: ic.color,
                opacity: ic.op,
                animation: animate ? `heroIconFloat ${ic.dur}s ease-in-out infinite` : 'none'
              }}
            >
              <svg width="100%" height="100%"><use href={`#${ic.id}`} /></svg>
            </div>
          ))}
        </div>
      )}

      {/* Turn-taking Dotted Arc Ball (Cricket -> Pickleball -> Badminton) */}
      <svg
        viewBox="0 0 1200 600"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <path
          d="M 140 460 Q 580 120 1040 340"
          fill="none"
          stroke="rgba(255,251,239,0.28)"
          strokeWidth="2"
          strokeDasharray="6 8"
        />
        {animate && (
          <circle
            key={arcIndex}
            r="9"
            fill={arcIndex === 0 ? '#FF3B30' : arcIndex === 1 ? '#FFD60A' : '#22D3EE'}
            stroke="#FFFBEF"
            strokeWidth="2"
            style={{
              offsetPath: "path('M 140 460 Q 580 120 1040 340')",
              animation: 'heroArcTravel 4.8s ease-in-out forwards'
            }}
          />
        )}
      </svg>

      {/* Click Mini-Ball Burst */}
      {bursts.map((b) => (
        <div key={b.id} style={{ position: 'absolute', left: b.x, top: b.y, pointerEvents: 'none' }}>
          {b.particles.map((pt, i) => (
            <span
              key={i}
              style={{
                position: 'absolute',
                width: '10px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: pt.color,
                '--dx': `${pt.dx}px`,
                '--dy': `${pt.dy}px`,
                animation: 'heroClickBurst 0.85s ease-out forwards'
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

