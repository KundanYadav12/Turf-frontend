'use client';
import React from 'react';
import { Zap } from 'lucide-react';

/**
 * Amber indicator chip shown when the upcoming legal delivery is a Power Ball.
 */
export function PowerBallChip({ nextPowerBallInfo, compact = false }) {
  if (!nextPowerBallInfo || !nextPowerBallInfo.isPowerBall) return null;

  const overDisp = Math.max(0, (Number(nextPowerBallInfo.overNumber) || 1) - 1);
  const ballDisp = Number(nextPowerBallInfo.legalBallNumber) || 1;
  const mult = Number(nextPowerBallInfo.multiplier) || 2;

  return (
    <span
      role="status"
      aria-label={`Next ball ${overDisp}.${ballDisp} is Power ball ${mult}x`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        padding: compact ? '0.2rem 0.55rem' : '0.35rem 0.75rem',
        borderRadius: '9999px',
        background: 'rgba(245, 158, 11, 0.16)',
        border: '1px solid rgba(245, 158, 11, 0.55)',
        color: '#b45309',
        fontWeight: 800,
        fontSize: compact ? '0.72rem' : '0.8rem',
        letterSpacing: '0.02em',
        fontVariantNumeric: 'tabular-nums'
      }}
    >
      <Zap size={compact ? 12 : 14} color="#d97706" aria-hidden="true" />
      <span>
        {compact ? `Power ball ${mult}x` : `Next: ${overDisp}.${ballDisp} • Power ball ${mult}x`}
      </span>
    </span>
  );
}

/**
 * Accessible live-region toast shown for ~3 seconds after a Power Ball is bowled.
 */
export function PowerBallToast({ event }) {
  if (!event || !event.message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.55rem 0.95rem',
        borderRadius: '10px',
        background: '#fef3c7',
        border: '1px solid #f59e0b',
        color: '#78350f',
        fontWeight: 800,
        fontSize: '0.88rem',
        boxShadow: '0 4px 14px rgba(245, 158, 11, 0.25)',
        fontVariantNumeric: 'tabular-nums'
      }}
    >
      <Zap size={16} color="#d97706" aria-hidden="true" />
      <span>{event.message}</span>
    </div>
  );
}

