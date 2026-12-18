'use client';
import React, { useEffect, useState } from 'react';
import { DEFAULT_SPLASH_THEME, sanitizeThemeConfig } from '../../utils/splashThemes';
import { resolveSplashMediaUrl } from '../../services/splashThemeService';

export const SPLASH_ANIMATION_OPTIONS = [
  { key: 'orbit', label: 'Orbit', description: 'Sport badges orbit in with pulse ring' },
  { key: 'fade_scale', label: 'Fade and scale', description: 'Smooth emblem fade and scale' },
  { key: 'burst', label: 'Burst', description: 'Celebration particles burst around logo' },
  { key: 'slide_up', label: 'Slide up', description: 'Crisp upward reveal' }
];

const HARD_MAX_MS = 4000;
const SKIP_AFTER_MS = 1500;

const PARTICLE_OFFSETS = [
  { x: -95, y: -110, size: 8, color: '#f59e0b' },
  { x: 92, y: -102, size: 7, color: '#ec4899' },
  { x: -110, y: 18, size: 6, color: '#38bdf8' },
  { x: 108, y: 32, size: 8, color: '#10b981' },
  { x: -64, y: 114, size: 7, color: '#facc15' },
  { x: 74, y: 110, size: 6, color: '#fb923c' }
];

export default function WebSplashIntro({
  theme = null,
  appName = 'TurfSpot',
  appTagline = 'TURFS • TOURNAMENTS • LIVE SCORING',
  logoUrl = '/logo.png',
  animationType = null,
  previewMode = false,
  previewPaused = false,
  previewKey = 0,
  previewScreenSize = 'large',
  onFinish
}) {
  const [exiting, setExiting] = useState(false);
  const [canSkip, setCanSkip] = useState(false);
  const [logoErr, setLogoErr] = useState(false);

  const effectiveTheme = theme && theme.config ? theme : DEFAULT_SPLASH_THEME;
  const cfg = sanitizeThemeConfig(effectiveTheme.config);
  const isDefaultTheme = Boolean(effectiveTheme.isDefault || effectiveTheme.id === 'default');
  const activeMode = (animationType || cfg.animationPreset || 'orbit').toLowerCase();
  const isSmallPreview = previewMode && previewScreenSize === 'small';

  useEffect(() => {
    setLogoErr(false);
  }, [cfg.centerLogo?.imageUrl, logoUrl]);

  useEffect(() => {
    setExiting(false);
    setCanSkip(false);
    if (previewMode || previewPaused) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const totalMs = reducedMotion
      ? 500
      : isDefaultTheme
      ? 1100
      : Math.min(HARD_MAX_MS, Math.max(1500, Number(cfg.durationMs || 2000)));

    const tSkip = setTimeout(() => setCanSkip(true), SKIP_AFTER_MS);
    const tExit = setTimeout(() => setExiting(true), totalMs);
    const tDone = setTimeout(() => {
      if (onFinish) onFinish();
    }, totalMs + 220);

    return () => {
      clearTimeout(tSkip);
      clearTimeout(tExit);
      clearTimeout(tDone);
    };
  }, [activeMode, cfg.durationMs, isDefaultTheme, previewMode, previewPaused, previewKey, onFinish]);

  const customLogo = !logoErr ? resolveSplashMediaUrl(cfg.centerLogo?.imageUrl) : null;
  const resolvedLogo = customLogo || (!logoErr && logoUrl ? logoUrl : '/logo.png');
  const bgColors = cfg.background?.colors || ['#0B0F17', '#0B0F17'];
  const bgStyle =
    bgColors[1] && bgColors[1] !== bgColors[0]
      ? `linear-gradient(180deg, ${bgColors[0]} 0%, ${bgColors[1]} 100%)`
      : bgColors[0];
  const bgImg = resolveSplashMediaUrl(cfg.background?.imageUrl);
  const progressColor = cfg.progressColor || '#10b981';
  const displayTitle = isDefaultTheme ? (appName || cfg.title || 'TurfSpot') : cfg.title;
  const displayTagline = isDefaultTheme ? (appTagline || cfg.tagline) : cfg.tagline;
  const icons = cfg.orbitingIcons || [];
  const radius = isSmallPreview ? 68 : previewMode ? 78 : 100;

  return (
    <div
      key={`${effectiveTheme.id}-${activeMode}-${previewKey}`}
      onClick={() => {
        if (!previewMode && canSkip && !exiting) {
          setExiting(true);
          setTimeout(() => onFinish && onFinish(), 160);
        }
      }}
      style={{
        position: previewMode ? 'relative' : 'fixed',
        inset: previewMode ? undefined : 0,
        width: '100%',
        height: previewMode ? (isSmallPreview ? 240 : 280) : '100vh',
        borderRadius: previewMode ? 16 : 0,
        background: bgStyle,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        zIndex: previewMode ? 1 : 99999,
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'scale(1.03)' : 'scale(1)',
        transition: 'opacity 220ms ease-out, transform 220ms ease-out',
        pointerEvents: exiting ? 'none' : 'auto',
        border: previewMode ? `1px solid ${progressColor}55` : 'none',
        animationPlayState: previewPaused ? 'paused' : 'running'
      }}
    >
      <style>{`
        @keyframes wsOrbitPop {
          from { opacity: 0; transform: scale(0.75); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes wsSlideUp {
          from { opacity: 0; transform: translateY(32px) scale(0.94); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes wsFadeScale {
          from { opacity: 0.1; transform: scale(0.7); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes wsPulseRing {
          0% { opacity: 0.65; transform: scale(0.85); }
          100% { opacity: 0; transform: scale(1.75); }
        }
        @keyframes wsOrbitSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(30deg); }
        }
        @keyframes wsTitleIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes wsBarSweep {
          from { transform: translateX(-100%); }
          to { transform: translateX(0%); }
        }
      `}</style>

      {bgImg && (
        <img
          src={bgImg}
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.35, pointerEvents: 'none' }}
        />
      )}

      <div style={{ position: 'absolute', top: '12%', width: 240, height: 240, borderRadius: '50%', background: cfg.background?.glowTop || 'rgba(16,185,129,0.12)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '15%', width: 200, height: 200, borderRadius: '50%', background: cfg.background?.glowBottom || 'rgba(56,189,248,0.08)', pointerEvents: 'none' }} />

      {(activeMode === 'burst' || (cfg.particles && cfg.particles !== 'none')) &&
        PARTICLE_OFFSETS.map((pt, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              width: pt.size,
              height: pt.size,
              borderRadius: cfg.particles === 'confetti' ? 2 : '50%',
              backgroundColor: cfg.particles === 'diyas' ? '#f59e0b' : pt.color,
              transform: `translate(${pt.x}px, ${pt.y}px)`,
              opacity: 0.8,
              animation: 'wsFadeScale 600ms ease-out both',
              animationPlayState: previewPaused ? 'paused' : 'running'
            }}
          />
        ))}

      {/* Center Stage */}
      <div style={{ position: 'relative', width: previewMode ? 170 : 220, height: previewMode ? 155 : 210, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {activeMode === 'orbit' && (
          <div
            style={{
              position: 'absolute',
              width: previewMode ? 105 : 132,
              height: previewMode ? 105 : 132,
              borderRadius: '50%',
              border: `2px solid ${progressColor}`,
              animation: 'wsPulseRing 950ms ease-out infinite',
              animationPlayState: previewPaused ? 'paused' : 'running'
            }}
          />
        )}

        {activeMode === 'orbit' && (
          <div
            style={{
              position: 'absolute',
              width: radius * 2,
              height: radius * 2,
              borderRadius: '50%',
              border: `1.5px dashed ${progressColor}55`,
              animation: 'wsOrbitSpin 1050ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
              animationPlayState: previewPaused ? 'paused' : 'running'
            }}
          />
        )}

        {icons.map((b, i) => {
          const angleDeg = -135 + (360 / Math.max(1, icons.length)) * i;
          const rad = (angleDeg * Math.PI) / 180;
          const x = Math.round(Math.cos(rad) * radius);
          const y = Math.round(Math.sin(rad) * radius);
          const shortCode = (b.label || b.name || 'SP').slice(0, 3).toUpperCase();
          return (
            <div
              key={`${b.name}-${i}`}
              style={{
                position: 'absolute',
                width: previewMode ? 32 : 40,
                height: previewMode ? 32 : 40,
                borderRadius: '50%',
                backgroundColor: '#111827',
                border: `1.5px solid ${(b.color || progressColor)}66`,
                color: b.color || progressColor,
                fontSize: previewMode ? 9 : 10,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `translate(${x}px, ${y}px)`,
                animation: `wsOrbitPop 320ms cubic-bezier(0.34, 1.56, 0.64, 1) ${i * 55}ms both`,
                animationPlayState: previewPaused ? 'paused' : 'running'
              }}
            >
              {b.imageUrl ? (
                <img src={b.imageUrl} alt="" style={{ width: 18, height: 18, borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                shortCode
              )}
            </div>
          );
        })}

        {/* Central Logo */}
        <div
          style={{
            width: isSmallPreview ? 66 : previewMode ? 76 : 98,
            height: isSmallPreview ? 66 : previewMode ? 76 : 98,
            borderRadius: previewMode ? 18 : 24,
            overflow: 'hidden',
            border: `2px solid ${progressColor}88`,
            backgroundColor: '#122045',
            boxShadow: `0 8px 24px ${progressColor}40`,
            animation:
              activeMode === 'slide_up'
                ? 'wsSlideUp 320ms cubic-bezier(0.22, 1, 0.36, 1) both'
                : activeMode === 'fade_scale'
                ? 'wsFadeScale 300ms ease-out both'
                : 'wsOrbitPop 320ms cubic-bezier(0.34, 1.56, 0.64, 1) both',
            animationPlayState: previewPaused ? 'paused' : 'running'
          }}
        >
          <img
            src={resolvedLogo}
            alt={displayTitle}
            onError={() => setLogoErr(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
      </div>

      {/* Brand Title & Tagline */}
      <div
        style={{
          marginTop: previewMode ? 8 : 16,
          textAlign: 'center',
          animation: 'wsTitleIn 280ms ease-out 100ms both',
          animationPlayState: previewPaused ? 'paused' : 'running'
        }}
      >
        <div style={{ fontSize: isSmallPreview ? 17 : previewMode ? 20 : 28, fontWeight: 800, color: '#F8FAFC', letterSpacing: '0.03em' }}>
          {displayTitle}
        </div>
        <div style={{ marginTop: 4, fontSize: previewMode ? 9 : 11, fontWeight: 700, color: progressColor, letterSpacing: '0.16em' }}>
          {displayTagline}
        </div>
      </div>

      {/* Progress Sweep */}
      <div
        style={{
          marginTop: previewMode ? 12 : 22,
          width: previewMode ? 140 : 180,
          height: 4,
          borderRadius: 2,
          backgroundColor: 'rgba(255,255,255,0.1)',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: progressColor,
            borderRadius: 2,
            animation: `wsBarSweep ${Math.min(HARD_MAX_MS, Number(cfg.durationMs || 950))}ms cubic-bezier(0.65, 0, 0.35, 1) both`,
            animationPlayState: previewPaused ? 'paused' : 'running'
          }}
        />
      </div>

      {!previewMode && canSkip && (
        <div style={{ marginTop: 14, fontSize: 11, fontWeight: 600, color: 'rgba(248,250,252,0.55)' }}>
          Click anywhere to continue
        </div>
      )}
    </div>
  );
}
