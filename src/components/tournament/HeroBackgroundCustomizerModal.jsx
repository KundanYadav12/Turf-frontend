'use client';
import React, { useState } from 'react';
import axios from 'axios';
import { X, Palette, Image as ImageIcon, Upload, RotateCcw, Monitor, Smartphone, Check } from 'lucide-react';
import { compressAndOptimizeImage } from '../../lib/imageOptimizer';

const PRESET_COLORS = [
  { label: 'Default White', value: '#ffffff' },
  { label: 'Soft Slate', value: '#f8fafc' },
  { label: 'Emerald Tint', value: '#ecfdf5' },
  { label: 'Pitch Green', value: '#047857' },
  { label: 'Deep Forest', value: '#064e3b' },
  { label: 'Midnight Navy', value: '#0f172a' },
  { label: 'Royal Blue', value: '#1e3a8a' },
  { label: 'Crimson', value: '#7f1d1d' }
];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function HeroBackgroundCustomizerModal({
  isOpen,
  onClose,
  tournamentId,
  initialTheme,
  authHeaders,
  onSaved
}) {
  const [mode, setMode] = useState(initialTheme?.mode || 'solid');
  const [solidColor, setSolidColor] = useState(initialTheme?.solidColor || '#ffffff');
  const [desktopImageUrl, setDesktopImageUrl] = useState(initialTheme?.desktopImageUrl || '');
  const [mobileImageUrl, setMobileImageUrl] = useState(initialTheme?.mobileImageUrl || '');
  const [desktopInfo, setDesktopInfo] = useState('');
  const [mobileInfo, setMobileInfo] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleImagePick = async (e, target) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const opts = target === 'desktop'
        ? { maxWidth: 1600, maxHeight: 500, maxSizeBytes: 350 * 1024, quality: 0.82 }
        : { maxWidth: 800, maxHeight: 600, maxSizeBytes: 220 * 1024, quality: 0.82 };

      const optimized = await compressAndOptimizeImage(file, opts);
      const dataUrl = await fileToDataUrl(optimized.file);
      const kb = Math.max(1, Math.round((optimized.sizeBytes || 0) / 1024));
      const info = `Compressed to ${kb} KB (${optimized.width || '?'}×${optimized.height || '?'})`;

      if (target === 'desktop') {
        setDesktopImageUrl(dataUrl);
        setDesktopInfo(info);
      } else {
        setMobileImageUrl(dataUrl);
        setMobileInfo(info);
      }
      setMode('image');
    } catch (err) {
      setError(err?.message || 'Failed to compress image.');
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      const res = await axios.put(
        `/api/tournaments/${tournamentId}/hero-theme`,
        { mode, solidColor, desktopImageUrl, mobileImageUrl },
        { headers: authHeaders }
      );
      if (res.data?.success) {
        onSaved?.(res.data.data);
        onClose?.();
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to save background settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      setSaving(true);
      setError('');
      const res = await axios.put(
        `/api/tournaments/${tournamentId}/hero-theme`,
        { reset: true },
        { headers: authHeaders }
      );
      if (res.data?.success) {
        setMode('solid');
        setSolidColor('#ffffff');
        setDesktopImageUrl('');
        setMobileImageUrl('');
        setDesktopInfo('');
        setMobileInfo('');
        onSaved?.(null);
        onClose?.();
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to reset background.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Customize Tournament Banner"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          color: '#0f172a',
          borderRadius: '18px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.24)',
          padding: '1.35rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f1f5f9' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Customize Tournament Banner</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ border: 'none', background: '#f1f5f9', borderRadius: '8px', width: '34px', height: '34px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#334155' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode Switch */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.15rem' }}>
          <button
            type="button"
            onClick={() => setMode('solid')}
            style={{
              flex: 1,
              padding: '0.6rem',
              borderRadius: '10px',
              border: mode === 'solid' ? '2px solid #059669' : '1px solid #e2e8f0',
              backgroundColor: mode === 'solid' ? '#ecfdf5' : '#f8fafc',
              color: mode === 'solid' ? '#047857' : '#334155',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem'
            }}
          >
            <Palette size={15} /> Solid Color
          </button>
          <button
            type="button"
            onClick={() => setMode('image')}
            style={{
              flex: 1,
              padding: '0.6rem',
              borderRadius: '10px',
              border: mode === 'image' ? '2px solid #059669' : '1px solid #e2e8f0',
              backgroundColor: mode === 'image' ? '#ecfdf5' : '#f8fafc',
              color: mode === 'image' ? '#047857' : '#334155',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem'
            }}
          >
            <ImageIcon size={15} /> Background Image
          </button>
        </div>

        {mode === 'solid' ? (
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: '0.6rem' }}>
              Choose solid background color
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginBottom: '0.85rem' }}>
              {PRESET_COLORS.map((c) => {
                const selected = solidColor.toLowerCase() === c.value.toLowerCase();
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setSolidColor(c.value)}
                    title={c.label}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: c.value,
                      border: selected ? '2.5px solid #059669' : '1px solid #cbd5e1',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {selected && <Check size={16} color={c.value === '#ffffff' || c.value === '#f8fafc' || c.value === '#ecfdf5' ? '#059669' : '#ffffff'} />}
                  </button>
                );
              })}
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.84rem', fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
              <span>Custom color:</span>
              <input
                type="color"
                value={solidColor}
                onChange={(e) => setSolidColor(e.target.value)}
                style={{ width: '40px', height: '30px', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', padding: 0 }}
              />
              <span style={{ fontFamily: 'monospace', color: '#64748b' }}>{solidColor}</span>
            </label>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.25rem' }}>
            {/* Desktop / Large Screen Upload */}
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.9rem', backgroundColor: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                <span style={{ fontSize: '0.86rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Monitor size={15} color="#059669" /> Large Screen (Desktop)
                </span>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#047857', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '999px' }}>
                  Recommended: 1600 × 420 px
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: '0.6rem' }}>
                Automatically compressed to WebP/JPEG (&le; 350 KB) for fast loading.
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.45rem 0.85rem', borderRadius: '8px', backgroundColor: '#059669', color: '#ffffff', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                <Upload size={14} /> {desktopImageUrl ? 'Change Desktop Image' : 'Upload Desktop Image'}
                <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, 'desktop')} style={{ display: 'none' }} />
              </label>
              {desktopInfo && <span style={{ marginLeft: '0.6rem', fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>{desktopInfo}</span>}
              {desktopImageUrl && (
                <div style={{ marginTop: '0.6rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid #cbd5e1', height: '74px' }}>
                  <img src={desktopImageUrl} alt="Desktop banner preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
            </div>

            {/* Mobile Screen Upload */}
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.9rem', backgroundColor: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                <span style={{ fontSize: '0.86rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Smartphone size={15} color="#059669" /> Mobile Screen
                </span>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#047857', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '999px' }}>
                  Recommended: 800 × 520 px
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: '0.6rem' }}>
                Automatically compressed to WebP/JPEG (&le; 220 KB) for mobile viewports.
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.45rem 0.85rem', borderRadius: '8px', backgroundColor: '#059669', color: '#ffffff', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                <Upload size={14} /> {mobileImageUrl ? 'Change Mobile Image' : 'Upload Mobile Image'}
                <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, 'mobile')} style={{ display: 'none' }} />
              </label>
              {mobileInfo && <span style={{ marginLeft: '0.6rem', fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>{mobileInfo}</span>}
              {mobileImageUrl && (
                <div style={{ marginTop: '0.6rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid #cbd5e1', height: '74px', maxWidth: '200px' }}>
                  <img src={mobileImageUrl} alt="Mobile banner preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
            </div>
          </div>
        )}

        {error && (
          <div style={{ padding: '0.6rem 0.85rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.82rem', marginBottom: '0.85rem' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={14} /> Reset Default
          </button>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              style={{ padding: '0.55rem 1.15rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#ffffff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              {saving ? 'Saving...' : 'Save Background'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

