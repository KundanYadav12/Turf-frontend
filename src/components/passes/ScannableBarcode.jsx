'use client';
import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { QRCodeSVG } from 'qrcode.react';

/**
 * Renders a scannable Code 128 barcode or QR code optimized for gate cameras and USB scanners.
 */
export default function ScannableBarcode({
  value,
  type = 'CODE128', // 'CODE128' | 'QR'
  size = 'md',
  showText = true,
  className = '',
  style = {}
}) {
  const svgRef = useRef(null);
  const isSmall = size === 'sm';
  const isLarge = size === 'lg';
  const normalizedType = String(type || 'CODE128').toUpperCase();
  const isQr = normalizedType === 'QR' || normalizedType === 'QRCODE';

  useEffect(() => {
    if (!value || isQr || !svgRef.current) return;
    try {
      JsBarcode(svgRef.current, String(value), {
        format: 'CODE128',
        width: isSmall ? 1.2 : isLarge ? 2.1 : 1.7,
        height: isSmall ? 28 : isLarge ? 72 : 48,
        displayValue: showText && !isSmall,
        fontSize: isLarge ? 15 : 12,
        font: 'monospace',
        fontOptions: 'bold',
        textMargin: 4,
        margin: isSmall ? 4 : 8,
        background: '#ffffff',
        lineColor: '#0f172a'
      });
    } catch (err) {
      console.warn('[ScannableBarcode] Failed to render CODE128:', err);
    }
  }, [value, isQr, isSmall, isLarge, showText]);

  if (!value) return null;

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#ffffff',
        padding: isSmall ? '4px' : '8px 10px',
        borderRadius: isSmall ? '6px' : '10px',
        border: '1px solid #e2e8f0',
        maxWidth: '100%',
        overflow: 'hidden',
        ...style
      }}
    >
      {isQr ? (
        <>
          <QRCodeSVG
            value={String(value)}
            size={isSmall ? 56 : isLarge ? 128 : 88}
            bgColor="#ffffff"
            fgColor="#0f172a"
            level="M"
          />
          {showText && !isSmall && (
            <span
              style={{
                marginTop: '4px',
                fontFamily: 'monospace',
                fontWeight: 800,
                fontSize: isLarge ? '13px' : '11px',
                color: '#0f172a',
                letterSpacing: '0.06em'
              }}
            >
              {value}
            </span>
          )}
        </>
      ) : (
        <svg ref={svgRef} style={{ display: 'block', maxWidth: '100%', height: 'auto' }} />
      )}
    </div>
  );
}
