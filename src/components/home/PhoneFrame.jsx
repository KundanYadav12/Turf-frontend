'use client';
import React, { useRef, useState } from 'react';
import { Wifi, BatteryCharging, Signal } from 'lucide-react';

export default function PhoneFrame({
  children,
  screenKey = 'overview',
  ariaLabel = 'ScoreAvenue live tournament screen',
  reducedMotion = false,
  compact = false,
  isLight = true,
  showSportGlow = false
}) {
  const frameRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [ripple, setRipple] = useState(null);

  const width = compact ? 276 : 312;
  const height = compact ? 520 : 600;

  const handleMouseMove = (e) => {
    if (reducedMotion || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 10).toFixed(2)), // max ~5deg
      ry: Number((nx * 10).toFixed(2))
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const handleDemoTap = (e) => {
    if (reducedMotion || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    setRipple({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      key: Date.now()
    });
  };

  const screenBg = isLight ? '#F8FAFC' : '#0F172A';
  const statusColor = isLight ? '#0A0F0D' : '#F4F1E6';

  return (
    <div style={{ position: 'relative', display: 'inline-block', margin: '0 auto' }}>
      <style>{`
        @keyframes phoneSportGlowShift {
          0%   { background-color: rgba(255, 59, 48, 0.34); }
          25%  { background-color: rgba(255, 214, 10, 0.32); }
          50%  { background-color: rgba(34, 211, 238, 0.32); }
          75%  { background-color: rgba(255, 176, 32, 0.34); }
          100% { background-color: rgba(255, 59, 48, 0.34); }
        }
      `}</style>
      {showSportGlow && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '-18px',
            borderRadius: '56px',
            backgroundColor: 'rgba(198, 244, 50, 0.28)',
            opacity: 0.75,
            filter: 'blur(26px)',
            animation: reducedMotion ? 'none' : 'phoneSportGlowShift 12s ease-in-out infinite',
            pointerEvents: 'none',
            zIndex: 0
          }}
        />
      )}
      <div
        ref={frameRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleDemoTap}
        role="img"
        aria-label={ariaLabel}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          margin: '0 auto',
          position: 'relative',
          zIndex: 1,
          borderRadius: '44px',
          padding: '10px',
          background: 'linear-gradient(145deg, #273230 0%, #0A0F0D 55%, #1A2320 100%)',
          border: '1.5px solid rgba(255, 251, 239, 0.28)',
          boxShadow: '0 28px 60px rgba(0, 0, 0, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.24)',
          transform: reducedMotion
            ? 'none'
            : `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 0.22s ease-out',
          flexShrink: 0
        }}
      >
      <style>{`
        @keyframes phoneScreenEnter {
          from { opacity: 0; transform: translate3d(0, 10px, 0); }
          to   { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes phoneTapRipple {
          0%   { transform: translate(-50%, -50%) scale(0.3); opacity: 0.75; }
          100% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; }
        }
      `}</style>

      {/* Inner Display */}
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '34px',
          overflow: 'hidden',
          backgroundColor: screenBg,
          display: 'flex',
          flexDirection: 'column',
          position: 'relative'
        }}
      >
        {/* Flagship Status Bar + Punch-hole Camera */}
        <div
          aria-hidden="true"
          style={{
            height: '30px',
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            fontWeight: 700,
            color: statusColor,
            flexShrink: 0,
            position: 'relative'
          }}
        >
          <span>9:41</span>
          {/* Punch-hole camera */}
          <span
            style={{
              width: '11px',
              height: '11px',
              borderRadius: '999px',
              backgroundColor: '#0A0F0D',
              border: '1px solid #334155',
              position: 'absolute',
              left: '50%',
              transform: 'translateX(-50%)'
            }}
          />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Signal size={11} />
            <Wifi size={11} />
            <BatteryCharging size={12} />
          </span>
        </div>

        {/* Animated Inner Screen Content */}
        <div
          key={screenKey}
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            animation: reducedMotion ? 'none' : 'phoneScreenEnter 0.28s ease-out'
          }}
        >
          {children}
        </div>

        {/* Simulated Touch Ripple */}
        {ripple && !reducedMotion && (
          <span
            key={ripple.key}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: ripple.x,
              top: ripple.y,
              width: '36px',
              height: '36px',
              borderRadius: '999px',
              border: '2px solid #059669',
              backgroundColor: 'rgba(5, 150, 105, 0.2)',
              pointerEvents: 'none',
              animation: 'phoneTapRipple 0.55s ease-out forwards'
            }}
          />
        )}
      </div>
      </div>
      {showSportGlow && (
        <div
          aria-hidden="true"
          style={{
            width: '74%',
            height: '16px',
            margin: '10px auto 0 auto',
            borderRadius: '999px',
            background: 'radial-gradient(ellipse at center, rgba(10,15,13,0.45) 0%, rgba(10,15,13,0) 75%)'
          }}
        />
      )}
    </div>
  );
}

