'use client';
import React from 'react';
import { PLAY_STORE_URL } from '../../lib/appConfig';

export default function PlayStoreBadge({ size = 'md' }) {
  if (!PLAY_STORE_URL) return null;

  const height = size === 'lg' ? 48 : 44;

  return (
    <a
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Get it on Google Play"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.65rem',
        height: `${height}px`,
        padding: '0 1.05rem',
        borderRadius: '10px',
        backgroundColor: '#000000',
        border: '1px solid #a6a6a6',
        color: '#ffffff',
        textDecoration: 'none',
        flexShrink: 0
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.46-1.2V3.014c0-.466.174-.9.46-1.2z" />
        <path fill="#34A853" d="M17.27 8.523L13.793 12l3.477 3.477 3.92-2.238c.78-.445.78-1.573 0-2.018l-3.92-2.698z" />
        <path fill="#FBBC05" d="M3.61 22.186L13.793 12l3.477 3.477-11.98 6.84c-.62.354-1.356.256-1.68-.131z" />
        <path fill="#EA4335" d="M17.27 8.523L5.29 1.683c-.62-.354-1.356-.256-1.68.131L13.793 12l3.477-3.477z" />
      </svg>
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1, textAlign: 'left' }}>
        <span style={{ fontSize: '0.6rem', fontWeight: 500, letterSpacing: '0.03em' }}>GET IT ON</span>
        <span style={{ fontSize: '0.98rem', fontWeight: 700, letterSpacing: '-0.01em' }}>Google Play</span>
      </span>
    </a>
  );
}

