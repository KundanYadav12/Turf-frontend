'use client';
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { PLAY_STORE_URL } from '../../lib/appConfig';

export default function QrCode({ size = 112 }) {
  if (!PLAY_STORE_URL) return null;

  return (
    <div
      className="tournament-home-qr-desktop"
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.4rem',
        padding: '0.75rem',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e2e8f0'
      }}
    >
      <QRCodeSVG value={PLAY_STORE_URL} size={size} level="M" includeMargin={false} />
      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0f172a' }}>
        Scan to download
      </span>
    </div>
  );
}

