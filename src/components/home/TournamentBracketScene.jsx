'use client';
import React from 'react';
import { Trophy } from 'lucide-react';

export default function TournamentBracketScene({ progress = 1, reducedMotion = false, mode = 'hero' }) {
  const clamped = Math.max(0.2, Math.min(1, progress));
  const showWinners = mode === 'bracket' || clamped > 0.75;

  const teams16 = [
    'Super Kings', 'Daredevils', 'Warriors', 'Knightriders',
    'Bearing XI', 'Strikers', 'Blasters', 'Aces',
    'Smashers', 'Royals', 'Chargers', 'Titans',
    'Falcons', 'Riders', 'Lions', 'Eagles'
  ];

  return (
    <div aria-hidden="true" style={{ width: '100%', position: 'relative' }}>
      <style>{`
        @keyframes bracketLineDraw {
          from { stroke-dashoffset: 260; }
          to   { stroke-dashoffset: 0; }
        }
        @keyframes trophyGlint {
          0%, 100% { filter: drop-shadow(0 0 6px rgba(217,164,65,0.45)); transform: scale(1); }
          50%      { filter: drop-shadow(0 0 14px rgba(217,164,65,0.85)); transform: scale(1.04); }
        }
      `}</style>

      {/* Bracket SVG: 16 -> 8 -> 4 -> 2 -> Trophy */}
      <svg viewBox="0 0 560 280" width="100%" style={{ display: 'block', height: 'auto', overflow: 'visible' }}>
        {/* Round 16 -> 8 connector lines */}
        {[22, 54, 86, 118, 150, 182, 214, 246].map((y, idx) => (
          <path
            key={`r1-${idx}`}
            d={`M 110 ${y} H 152 V ${idx % 2 === 0 ? y + 16 : y - 16} H 192`}
            fill="none"
            stroke="#059669"
            strokeWidth="2"
            strokeDasharray="260"
            strokeDashoffset={reducedMotion ? 0 : undefined}
            style={{
              opacity: 0.75,
              animation: reducedMotion ? 'none' : `bracketLineDraw 1.4s ease-out ${idx * 0.08}s both`
            }}
          />
        ))}

        {/* Round 8 -> 4 connector lines */}
        {[38, 102, 166, 230].map((y, idx) => (
          <path
            key={`r2-${idx}`}
            d={`M 264 ${y} H 302 V ${idx % 2 === 0 ? y + 32 : y - 32} H 338`}
            fill="none"
            stroke="#059669"
            strokeWidth="2.2"
            strokeDasharray="260"
            style={{
              opacity: 0.85,
              animation: reducedMotion ? 'none' : `bracketLineDraw 1.4s ease-out ${0.4 + idx * 0.1}s both`
            }}
          />
        ))}

        {/* Round 4 -> 2 -> Trophy */}
        <path
          d="M 410 70 H 442 V 134 H 478"
          fill="none"
          stroke="#D9A441"
          strokeWidth="2.6"
          strokeDasharray="260"
          style={{ animation: reducedMotion ? 'none' : 'bracketLineDraw 1.6s ease-out 0.8s both' }}
        />
        <path
          d="M 410 198 H 442 V 134"
          fill="none"
          stroke="#D9A441"
          strokeWidth="2.6"
          strokeDasharray="260"
          style={{ animation: reducedMotion ? 'none' : 'bracketLineDraw 1.6s ease-out 0.9s both' }}
        />

        {/* 16 Team Chips (paired) */}
        {teams16.slice(0, 8).map((name, i) => {
          const y = 12 + i * 32;
          return (
            <g key={name}>
              <rect x="6" y={y} width="104" height="20" rx="6" fill="rgba(244,241,230,0.1)" stroke="rgba(244,241,230,0.22)" />
              <text x="14" y={y + 13} fill="#F4F1E6" fontSize="9.5" fontWeight="700">{name}</text>
            </g>
          );
        })}

        {/* Quarter Final Slots (8 -> 4) */}
        {[28, 92, 156, 220].map((y, i) => (
          <g key={`qf-${i}`}>
            <rect x="192" y={y} width="72" height="20" rx="6" fill="rgba(5,150,105,0.22)" stroke="#059669" />
            <text x="200" y={y + 13} fill="#F4F1E6" fontSize="9" fontWeight="700">
              {showWinners ? ['Super Kings', 'Daredevils', 'Moksha', 'Ketan XI'][i] : `QF ${i + 1}`}
            </text>
          </g>
        ))}

        {/* Semi Final Slots (4 -> 2) */}
        {[60, 188].map((y, i) => (
          <g key={`sf-${i}`}>
            <rect x="338" y={y} width="72" height="22" rx="6" fill="rgba(5,150,105,0.32)" stroke="#10B981" />
            <text x="346" y={y + 14} fill="#F4F1E6" fontSize="9.5" fontWeight="800">
              {showWinners ? ['Super Kings', 'Daredevils'][i] : `SF ${i + 1}`}
            </text>
          </g>
        ))}

        {/* Gold Trophy Node */}
        <g
          transform="translate(506, 134)"
          style={{
            animation: reducedMotion ? 'none' : 'trophyGlint 4s ease-in-out infinite'
          }}
        >
          <circle cx="0" cy="0" r="24" fill="rgba(217,164,65,0.18)" stroke="#D9A441" strokeWidth="2" />
          <foreignObject x="-12" y="-12" width="24" height="24">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px' }}>
              <Trophy size={18} color="#D9A441" />
            </div>
          </foreignObject>
        </g>
      </svg>
    </div>
  );
}

