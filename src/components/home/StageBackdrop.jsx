'use client';
import React from 'react';

export default function StageBackdrop({ reducedMotion = false }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        backgroundColor: '#0A0F0D',
        pointerEvents: 'none',
        zIndex: 0
      }}
    >
      <style>{`
        @keyframes floodlightShimmer {
          0%, 100% { opacity: 0.16; }
          50% { opacity: 0.24; }
        }
      `}</style>

      {/* Deep Pitch Green Stage Base */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse 90% 60% at 62% 22%, #0B3D2E 0%, #071E17 55%, #0A0F0D 100%)'
        }}
      />

      {/* Floodlight Beams (#F4F1E6) */}
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0.18,
          animation: reducedMotion ? 'none' : 'floodlightShimmer 7s ease-in-out infinite'
        }}
      >
        <polygon points="180,0 560,720 40,720" fill="#F4F1E6" opacity="0.14" />
        <polygon points="1020,0 1160,720 620,720" fill="#F4F1E6" opacity="0.14" />
        <circle cx="180" cy="12" r="6" fill="#F4F1E6" opacity="0.9" />
        <circle cx="1020" cy="12" r="6" fill="#F4F1E6" opacity="0.9" />
      </svg>

      {/* Perspective Court Floor */}
      <svg
        viewBox="0 0 1200 320"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '38%',
          opacity: 0.26
        }}
      >
        <line x1="0" y1="40" x2="1200" y2="40" stroke="#F4F1E6" strokeWidth="1" opacity="0.35" />
        <line x1="120" y1="130" x2="1080" y2="130" stroke="#F4F1E6" strokeWidth="1.2" opacity="0.45" />
        <line x1="0" y1="260" x2="1200" y2="260" stroke="#F4F1E6" strokeWidth="1.5" opacity="0.5" />
        <line x1="340" y1="40" x2="80" y2="320" stroke="#F4F1E6" strokeWidth="1.2" opacity="0.35" />
        <line x1="600" y1="40" x2="600" y2="320" stroke="#F4F1E6" strokeWidth="1.2" opacity="0.4" />
        <line x1="860" y1="40" x2="1120" y2="320" stroke="#F4F1E6" strokeWidth="1.2" opacity="0.35" />
      </svg>
    </div>
  );
}

