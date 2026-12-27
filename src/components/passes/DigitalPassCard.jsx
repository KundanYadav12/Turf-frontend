'use client';
import React, { useState } from 'react';
import { Calendar, Clock, MapPin, Share2, Download, Check, Utensils, Ticket, User } from 'lucide-react';
import JsBarcode from 'jsbarcode';
import ScannableBarcode from './ScannableBarcode';

const STATUS_META = {
  VALID: { label: 'VALID', bg: '#059669', color: '#ffffff' },
  USED: { label: 'USED', bg: '#475569', color: '#f8fafc' },
  EXPIRED: { label: 'EXPIRED', bg: '#dc2626', color: '#ffffff' },
  DEACTIVATED: { label: 'DEACTIVATED', bg: '#64748b', color: '#f8fafc' }
};

function formatTime12h(hhmm) {
  if (!hhmm) return null;
  const [hStr, mStr] = String(hhmm).split(':');
  let h = parseInt(hStr, 10);
  if (isNaN(h)) return hhmm;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr || '00'} ${ampm}`;
}

export default function DigitalPassCard({ pass, showActions = true, compact = false }) {
  const [copied, setCopied] = useState(false);
  if (!pass) return null;

  const statusMeta = STATUS_META[pass.status] || STATUS_META.VALID;
  const isMeal = pass.passType === 'MEAL';
  const shareUrl = typeof window !== 'undefined' && pass.shareToken
    ? `${window.location.origin}/passes/share/${pass.shareToken}`
    : '';

  const slotText = pass.slotStartTime && pass.slotEndTime
    ? `${formatTime12h(pass.slotStartTime)} – ${formatTime12h(pass.slotEndTime)}`
    : 'All Day Access';

  const handleCopyShare = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy shareable pass link:', shareUrl);
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${pass.passName} — ${pass.tournamentName || 'Tournament Pass'}`,
          text: `Digital pass for ${pass.holderName} (${pass.passCode})`,
          url: shareUrl
        });
        return;
      } catch {}
    }
    handleCopyShare();
  };

  const handleDownloadPng = async () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');

      // Background
      if (pass.backgroundImage) {
        await new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            ctx.drawImage(img, 0, 0, 900, 540);
            ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
            ctx.fillRect(0, 0, 900, 540);
            resolve();
          };
          img.onerror = () => {
            ctx.fillStyle = pass.accentColor || '#064e3b';
            ctx.fillRect(0, 0, 900, 540);
            resolve();
          };
          img.src = pass.backgroundImage;
        });
      } else {
        ctx.fillStyle = pass.accentColor || '#064e3b';
        ctx.fillRect(0, 0, 900, 540);
      }

      // Header
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(pass.tournamentName || 'Tournament Pass', 40, 58);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`${pass.passName}${pass.mealCategory && isMeal ? ` (${pass.mealCategory})` : ''}`, 40, 96);

      // Status Pill
      ctx.fillStyle = statusMeta.bg;
      ctx.fillRect(720, 32, 140, 38);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(statusMeta.label, 755, 58);

      // Participant details
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(pass.holderName || 'Participant', 40, 170);
      ctx.font = '18px sans-serif';
      ctx.fillText(
        [pass.teamName, pass.holderPhone].filter(Boolean).join(' • ') || 'Registered Participant',
        40,
        204
      );

      ctx.fillText(`Valid: ${pass.validFrom || ''} to ${pass.validUntil || ''}`, 40, 250);
      ctx.fillText(`Time Slot: ${slotText}`, 40, 280);
      if (pass.venueName || pass.tournamentCity) {
        ctx.fillText(`Venue: ${[pass.venueName, pass.tournamentCity].filter(Boolean).join(', ')}`, 40, 310);
      }

      // Barcode Box
      const bcCanvas = document.createElement('canvas');
      JsBarcode(bcCanvas, String(pass.passCode), {
        format: 'CODE128',
        width: 2.5,
        height: 85,
        displayValue: true,
        fontSize: 18,
        font: 'monospace',
        fontOptions: 'bold',
        background: '#ffffff',
        lineColor: '#0f172a',
        margin: 10
      });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(40, 355, 820, 145);
      const bx = Math.max(40, (900 - bcCanvas.width) / 2);
      ctx.drawImage(bcCanvas, bx, 368);

      const link = document.createElement('a');
      link.download = `${pass.passCode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Failed to download pass PNG:', err);
    }
  };

  const customElements = Array.isArray(pass.layoutConfig?.elements) && pass.layoutConfig.elements.length > 0
    ? pass.layoutConfig.elements
    : null;
  const darkOverlay = Boolean(pass.layoutConfig?.darkOverlay);
  const defaultBarcodeType = pass.layoutConfig?.barcodeType || 'CODE128';
  const canvasW = pass.layoutConfig?.canvasWidth || 600;
  const canvasH = pass.layoutConfig?.canvasHeight || 840;

  const resolveFieldText = (el) => {
    switch (el.field) {
      case 'tournament_name':
        return pass.tournamentName || 'Tournament Pass';
      case 'category_name':
        return `${pass.passName || 'Pass'}${pass.mealCategory ? ` • ${pass.mealCategory}` : ''}`;
      case 'holder_name':
        return pass.holderName || 'Participant';
      case 'holder_phone':
        return [pass.holderPhone, pass.teamName].filter(Boolean).join(' • ') || '';
      case 'validity':
        return `${pass.validFrom || ''} to ${pass.validUntil || ''} | ${slotText}`;
      case 'pass_code':
        return pass.passCode || '';
      case 'custom_message':
        return el.text || pass.description || '';
      default:
        return el.text || '';
    }
  };

  return (
    <div
      style={{
        borderRadius: '16px',
        overflow: 'hidden',
        border: '1px solid rgba(148, 163, 184, 0.28)',
        background: pass.backgroundImage
          ? (darkOverlay
              ? `linear-gradient(180deg, rgba(2, 6, 23, 0.68) 0%, rgba(2, 6, 23, 0.85) 100%), url(${pass.backgroundImage}) center/cover no-repeat`
              : `url(${pass.backgroundImage}) center/cover no-repeat`)
          : `linear-gradient(135deg, ${pass.accentColor || '#064e3b'} 0%, #0f172a 100%)`,
        color: '#ffffff',
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      {customElements ? (
        <div style={{ position: 'relative', width: '100%', aspectRatio: `${canvasW} / ${canvasH}`, overflow: 'hidden' }}>
          <span
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              zIndex: 5,
              padding: '0.24rem 0.65rem',
              borderRadius: '9999px',
              fontSize: '0.7rem',
              fontWeight: 800,
              background: statusMeta.bg,
              color: statusMeta.color
            }}
          >
            {statusMeta.label}
          </span>
          {customElements.filter((el) => el.isVisible !== false).map((el) => (
            <div
              key={el.id}
              style={{
                position: 'absolute',
                left: `${(el.x / canvasW) * 100}%`,
                top: `${(el.y / canvasH) * 100}%`,
                width: `${((el.width || 300) / canvasW) * 100}%`,
                minHeight: `${((el.height || 32) / canvasH) * 100}%`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: el.textAlign === 'left' ? 'flex-start' : el.textAlign === 'right' ? 'flex-end' : 'center'
              }}
            >
              {el.type === 'barcode' ? (
                <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                  <ScannableBarcode value={pass.passCode} type={el.barcodeType || defaultBarcodeType} size={compact ? 'sm' : 'md'} showText={false} />
                </div>
              ) : (
                <span
                  style={{
                    fontSize: `${Math.max(10, Math.round((el.fontSize || 16) * (compact ? 0.55 : 0.7)))}px`,
                    fontWeight: 700,
                    color: el.fontColor || '#ffffff',
                    textAlign: el.textAlign || 'center',
                    width: '100%',
                    lineHeight: 1.2,
                    wordBreak: 'break-word'
                  }}
                >
                  {resolveFieldText(el)}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
      <div style={{ padding: compact ? '1rem' : '1.25rem' }}>
        {/* Top Row: Pass Type + Status */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', fontWeight: 700, color: '#fde68a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {isMeal ? <Utensils size={13} /> : <Ticket size={13} />}
              {isMeal ? `Meal Pass • ${pass.mealCategory || 'Meal'}` : 'General Entry Pass'}
            </div>
            <h3 style={{ margin: '0.2rem 0 0', fontSize: compact ? '1.05rem' : '1.2rem', fontWeight: 800, color: '#ffffff' }}>
              {pass.passName}
            </h3>
            {pass.tournamentName && (
              <div style={{ fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 600, marginTop: '2px' }}>
                {pass.tournamentName}
              </div>
            )}
          </div>

          <span
            style={{
              padding: '0.28rem 0.7rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 800,
              background: statusMeta.bg,
              color: statusMeta.color,
              flexShrink: 0
            }}
          >
            {statusMeta.label}
          </span>
        </div>

        {/* Participant Details */}
        <div style={{ background: 'rgba(255, 255, 255, 0.1)', borderRadius: '10px', padding: '0.7rem 0.85rem', marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '0.95rem' }}>
            <User size={15} color="#34d399" />
            <span>{pass.holderName}</span>
          </div>
          {(pass.teamName || pass.holderPhone) && (
            <div style={{ fontSize: '0.8rem', color: '#e2e8f0', marginTop: '3px' }}>
              {[pass.teamName, pass.holderPhone].filter(Boolean).join(' • ')}
            </div>
          )}
        </div>

        {/* Validity & Time Slot */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.8rem', color: '#e2e8f0', marginBottom: '0.6rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Calendar size={14} color="#34d399" />
            <span>{pass.validFrom} to {pass.validUntil}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Clock size={14} color="#fbbf24" />
            <span>{slotText}</span>
          </div>
          {(pass.venueName || pass.tournamentCity) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <MapPin size={14} color="#38bdf8" />
              <span>{[pass.venueName, pass.tournamentCity].filter(Boolean).join(', ')}</span>
            </div>
          )}
        </div>

        {/* Universal Barcode & Renewal Info */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: '#a7f3d0', marginBottom: '0.75rem', background: 'rgba(6, 78, 59, 0.55)', padding: '0.38rem 0.65rem', borderRadius: '8px' }}>
          <span style={{ fontWeight: 700 }}>Universal Tournament Barcode</span>
          {pass.renewalLabel && <span style={{ color: '#fde68a', fontWeight: 700 }}>{pass.renewalLabel}</span>}
          {pass.lastScannedFormatted && <span style={{ color: '#cbd5e1' }}>Last scan: {pass.lastScannedFormatted}</span>}
        </div>

        {/* Code 128 / QR Barcode */}
        {pass.description && (
          <div style={{ fontSize: '0.82rem', color: '#f8fafc', background: 'rgba(15, 23, 42, 0.45)', padding: '0.45rem 0.7rem', borderRadius: '8px', marginBottom: '0.75rem', textAlign: 'center' }}>
            {pass.description}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <ScannableBarcode value={pass.passCode} type={defaultBarcodeType} size={compact ? 'md' : 'lg'} />
        </div>
      </div>
      )}

      {/* Actions Footer */}
      {showActions && (
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            padding: '0.75rem 1.1rem',
            background: 'rgba(2, 6, 23, 0.72)',
            borderTop: '1px solid rgba(255, 255, 255, 0.12)',
            flexWrap: 'wrap'
          }}
        >
          <button
            type="button"
            onClick={handleDownloadPng}
            style={{
              flex: 1,
              minHeight: '40px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            <Download size={14} /> Download
          </button>

          {shareUrl && (
            <button
              type="button"
              onClick={handleNativeShare}
              style={{
                flex: 1,
                minHeight: '40px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                borderRadius: '8px',
                border: 'none',
                background: '#059669',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer'
              }}
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? 'Link Copied' : 'Share Pass'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

