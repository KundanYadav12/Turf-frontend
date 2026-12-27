'use client';
import React, { useEffect, useState } from 'react';

export function getEffectiveReduceMotion() {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('motion') === 'force' && process.env.NODE_ENV !== 'production') {
      return false;
    }
    const stored = localStorage.getItem('turf_reduce_motion');
    if (stored === 'true') return true;
    if (stored === 'false') return false;
  } catch (e) {}
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

export default function ReduceMotionToggle() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(getEffectiveReduceMotion());
    const rm = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(getEffectiveReduceMotion());
    rm?.addEventListener?.('change', sync);
    window.addEventListener('turf:reduce-motion', sync);
    return () => {
      rm?.removeEventListener?.('change', sync);
      window.removeEventListener('turf:reduce-motion', sync);
    };
  }, []);

  const toggle = () => {
    const next = !reduced;
    setReduced(next);
    try {
      localStorage.setItem('turf_reduce_motion', String(next));
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('turf:reduce-motion', { detail: next }));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={reduced}
      aria-label="Reduce motion"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.45rem',
        padding: '0.35rem 0.75rem',
        minHeight: '36px',
        borderRadius: '999px',
        border: '1px solid var(--border-color, #e2e8f0)',
        backgroundColor: reduced ? 'rgba(5,150,105,0.12)' : 'transparent',
        color: reduced ? '#059669' : 'var(--text-muted, #64748b)',
        fontSize: '0.78rem',
        fontWeight: 700,
        cursor: 'pointer'
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '999px',
          backgroundColor: reduced ? '#059669' : '#94a3b8'
        }}
      />
      Reduce motion: {reduced ? 'On' : 'Off'}
    </button>
  );
}

