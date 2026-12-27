'use client';
import React from 'react';

const STAGES = ['League', 'Quarter final', 'Semi final', 'Final'];

export default function TournamentPathScene({ progress = 1, isLight = true }) {
  const clamped = Math.max(0.15, Math.min(1, progress));
  const strokeMuted = isLight ? '#cbd5e1' : '#334155';
  const textCol = isLight ? '#0f172a' : '#f8fafc';

  return (
    <div style={{ width: '100%', maxWidth: '460px', padding: '1rem 0', overflow: 'hidden' }} aria-hidden="true">
      <svg viewBox="0 0 420 90" width="100%" style={{ display: 'block', height: 'auto' }}>
        <line x1="36" y1="36" x2="384" y2="36" stroke={strokeMuted} strokeWidth="4" strokeLinecap="round" />
        <line
          x1="36"
          y1="36"
          x2="384"
          y2="36"
          stroke="#059669"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="348"
          strokeDashoffset={348 * (1 - clamped)}
        />
        {STAGES.map((stage, i) => {
          const x = 36 + i * 116;
          const active = clamped >= (i / 3) * 0.9;
          return (
            <g key={stage}>
              <circle
                cx={x}
                cy="36"
                r="10"
                fill={active ? '#059669' : (isLight ? '#ffffff' : '#0f172a')}
                stroke={active ? '#059669' : strokeMuted}
                strokeWidth="3"
              />
              <text x={x} y="68" textAnchor="middle" fill={textCol} fontSize="12" fontWeight={active ? '800' : '600'}>
                {stage}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

