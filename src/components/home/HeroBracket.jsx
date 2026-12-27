'use client';
import React, { useEffect, useRef, useState } from 'react';
import { Trophy, RotateCcw } from 'lucide-react';

const QF_TEAMS = [
  'Super Kings', 'Daredevils',
  'Warriors', 'Knightriders',
  'Bearing XI', 'Strikers',
  'Blasters', 'Aces'
];

const SF_TEAMS = [
  { name: 'Super Kings', tag: 'Live', color: '#C6F432' },
  { name: 'Daredevils', tag: 'Live', color: '#C6F432' },
  { name: 'Warriors', tag: 'Winner QF 3', color: '#22D3EE' },
  { name: 'Ketan XI', tag: 'Winner QF 4', color: '#22D3EE' }
];

export default function HeroBracket({ reducedMotion = false }) {
  const wrapRef = useRef(null);
  const wasVisibleRef = useRef(false);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || reducedMotion || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !wasVisibleRef.current) {
          wasVisibleRef.current = true;
          setReplayKey((k) => k + 1);
        } else if (!entry.isIntersecting) {
          wasVisibleRef.current = false;
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  return (
    <div ref={wrapRef} style={{ width: '100%', maxWidth: '100%', minWidth: 0, marginTop: '48px', position: 'relative', overflow: 'hidden' }}>
      <style>{`
        @keyframes hbLineDraw {
          from { stroke-dashoffset: 320; }
          to   { stroke-dashoffset: 0; }
        }
        @keyframes hbSlotIn {
          from { opacity: 0; transform: translate3d(-8px, 0, 0); }
          to   { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes hbTrophyShimmer {
          0%, 100% { filter: drop-shadow(0 0 8px rgba(255,176,32,0.5)); transform: scale(1); }
          50%      { filter: drop-shadow(0 0 18px rgba(255,176,32,0.9)); transform: scale(1.05); }
        }
        @keyframes hbPulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%      { opacity: 0.45; transform: scale(1.35); }
        }
        .hb-scroll-wrap {
          width: 100%;
          max-width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          padding-bottom: 10px;
        }
        .hb-svg-box {
          min-width: 780px;
          width: 100%;
        }
        @media (min-width: 768px) and (max-width: 1279px) {
          .hb-scroll-wrap {
            overflow-x: visible;
          }
          .hb-svg-box {
            min-width: 0;
          }
        }
      `}</style>

      {/* Header bar with accessible Replay button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <span style={{ fontSize: '14px', fontWeight: 700, color: 'rgba(255,251,239,0.88)' }}>
          Tournament bracket • Quarter finals to Final
        </span>
        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          aria-label="Replay bracket animation"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            minHeight: '36px',
            padding: '0 12px',
            borderRadius: '999px',
            border: '1px solid rgba(255,251,239,0.3)',
            backgroundColor: 'rgba(10,15,13,0.35)',
            color: '#FFFBEF',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <RotateCcw size={14} /> Replay
        </button>
      </div>

      <div className="hb-scroll-wrap">
        <div key={replayKey} className="hb-svg-box">
          <svg viewBox="0 0 1120 356" width="100%" style={{ display: 'block', height: 'auto', overflow: 'visible' }}>
            {/* Round Labels (14px+) */}
            <text x="12" y="18" fill="rgba(255,251,239,0.85)" fontSize="14" fontWeight="700">Quarter finals</text>
            <text x="340" y="18" fill="rgba(255,251,239,0.85)" fontSize="14" fontWeight="700">Semi finals</text>
            <text x="680" y="18" fill="#FFB020" fontSize="14" fontWeight="700">Final</text>

            {/* QF -> SF Connector Lines */}
            {[46, 88, 130, 172, 214, 256, 298, 340].map((y, idx) => {
              const targetY = idx < 2 ? 78 : idx < 4 ? 154 : idx < 6 ? 230 : 306;
              const col = idx < 4 ? '#FFD60A' : '#22D3EE';
              return (
                <path
                  key={`qf-line-${idx}`}
                  d={`M 218 ${y} H 276 V ${targetY} H 340`}
                  fill="none"
                  stroke={col}
                  strokeWidth="2.4"
                  strokeDasharray="320"
                  style={{
                    opacity: 0.85,
                    animation: reducedMotion ? 'none' : `hbLineDraw 1.1s ease-out ${idx * 0.08}s both`
                  }}
                />
              );
            })}

            {/* SF -> Final Connector Lines */}
            {[78, 154].map((y, idx) => (
              <path
                key={`sf-line-1-${idx}`}
                d={`M 560 ${y} H 620 V 116 H 680`}
                fill="none"
                stroke="#C6F432"
                strokeWidth="2.6"
                strokeDasharray="320"
                style={{
                  animation: reducedMotion ? 'none' : `hbLineDraw 1.1s ease-out ${0.9 + idx * 0.15}s both`
                }}
              />
            ))}
            {[230, 306].map((y, idx) => (
              <path
                key={`sf-line-2-${idx}`}
                d={`M 560 ${y} H 620 V 268 H 680`}
                fill="none"
                stroke="#22D3EE"
                strokeWidth="2.6"
                strokeDasharray="320"
                style={{
                  animation: reducedMotion ? 'none' : `hbLineDraw 1.1s ease-out ${1.1 + idx * 0.15}s both`
                }}
              />
            ))}

            {/* Final -> Trophy Connector Line */}
            <path
              d="M 910 116 H 965 V 192 H 1018"
              fill="none"
              stroke="#FFB020"
              strokeWidth="3"
              strokeDasharray="320"
              style={{ animation: reducedMotion ? 'none' : 'hbLineDraw 1.2s ease-out 1.8s both' }}
            />
            <path
              d="M 910 268 H 965 V 192"
              fill="none"
              stroke="#FFB020"
              strokeWidth="3"
              strokeDasharray="320"
              style={{ animation: reducedMotion ? 'none' : 'hbLineDraw 1.2s ease-out 1.9s both' }}
            />

            {/* End Pulse Dot at Trophy */}
            <circle
              cx="1018"
              cy="192"
              r="5"
              fill="#C6F432"
              style={{
                transformOrigin: '1018px 192px',
                animation: reducedMotion ? 'none' : 'hbPulseDot 2s ease-in-out infinite'
              }}
            />

            {/* 8 Quarter Final Team Slots (minHeight 36px, 14px text) */}
            {QF_TEAMS.map((team, idx) => {
              const y = 28 + idx * 42;
              const isWinner = idx % 2 === 0;
              return (
                <g
                  key={team}
                  style={{
                    animation: reducedMotion ? 'none' : `hbSlotIn 0.45s ease-out ${idx * 0.06}s both`
                  }}
                >
                  <rect
                    x="12"
                    y={y}
                    width="206"
                    height="36"
                    rx="8"
                    fill={isWinner ? 'rgba(10,15,13,0.52)' : 'rgba(10,15,13,0.32)'}
                    stroke={isWinner ? '#C6F432' : 'rgba(255,251,239,0.28)'}
                    strokeWidth="1.5"
                  />
                  <text x="26" y={y + 23} fill="#FFFBEF" fontSize="14" fontWeight={isWinner ? '700' : '500'}>
                    {team}
                  </text>
                </g>
              );
            })}

            {/* 4 Semi Final Slots (SF 1 Live matching Phone, SF 2 decided QF winners) */}
            {SF_TEAMS.map((sf, idx) => {
              const y = [60, 136, 212, 288][idx];
              return (
                <g
                  key={sf.name}
                  style={{
                    animation: reducedMotion ? 'none' : `hbSlotIn 0.5s ease-out ${0.8 + idx * 0.1}s both`
                  }}
                >
                  <rect
                    x="340"
                    y={y}
                    width="220"
                    height="38"
                    rx="8"
                    fill="rgba(10,15,13,0.58)"
                    stroke={sf.color}
                    strokeWidth="1.8"
                  />
                  <text x="354" y={y + 24} fill="#FFFBEF" fontSize="14" fontWeight="700">
                    {sf.name}
                  </text>
                  <text x="546" y={y + 23} textAnchor="end" fill={sf.color} fontSize="12" fontWeight="800">
                    {sf.tag}
                  </text>
                </g>
              );
            })}

            {/* 2 Final Slots (To be decided — consistent with live SF in phone!) */}
            {[98, 250].map((y, idx) => (
              <g
                key={`final-${idx}`}
                style={{
                  animation: reducedMotion ? 'none' : `hbSlotIn 0.5s ease-out ${1.5 + idx * 0.12}s both`
                }}
              >
                <rect
                  x="680"
                  y={y}
                  width="230"
                  height="38"
                  rx="8"
                  fill="rgba(10,15,13,0.45)"
                  stroke="#FFB020"
                  strokeWidth="1.6"
                  strokeDasharray="5 4"
                />
                <text x="696" y={y + 24} fill="rgba(255,251,239,0.88)" fontSize="14" fontWeight="600">
                  To be decided (SF {idx + 1})
                </text>
              </g>
            ))}

            {/* Gold Trophy at the far right end */}
            <g transform="translate(1062, 192)">
              <g
                style={{
                  animation: reducedMotion ? 'none' : 'hbTrophyShimmer 3.6s ease-in-out infinite'
                }}
              >
                <circle cx="0" cy="0" r="36" fill="rgba(255,176,32,0.22)" stroke="#FFB020" strokeWidth="2.4" />
                <foreignObject x="-18" y="-18" width="36" height="36">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px' }}>
                    <Trophy size={26} color="#FFB020" />
                  </div>
                </foreignObject>
              </g>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

