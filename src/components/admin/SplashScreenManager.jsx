'use client';
import React, { useEffect, useState, useCallback } from 'react';
import {
  Sparkles, Plus, Play, Pause, RefreshCw, Copy, Rocket, Archive, Trash2,
  Edit3, Eye, RotateCcw, AlertTriangle, Upload, Smartphone, X
} from 'lucide-react';
import {
  STARTER_TEMPLATES,
  DEFAULT_SPLASH_THEME,
  sanitizeThemeConfig
} from '../../utils/splashThemes';
import {
  listSplashThemesAdminApi,
  createSplashThemeAdminApi,
  updateSplashThemeAdminApi,
  duplicateSplashThemeAdminApi,
  publishSplashThemeAdminApi,
  archiveSplashThemeAdminApi,
  deleteSplashThemeAdminApi,
  updateSplashModeAdminApi,
  uploadSplashAssetAdminApi,
  getSplashAuditLogsAdminApi,
  triggerWebDeviceSplashPreview
} from '../../services/splashThemeService';
import WebSplashIntro, { SPLASH_ANIMATION_OPTIONS } from '../common/WebSplashIntro';

const PARTICLE_OPTIONS = [
  { key: 'none', label: 'None' },
  { key: 'diyas', label: 'Diyas' },
  { key: 'color_burst', label: 'Color burst' },
  { key: 'confetti', label: 'Confetti' },
  { key: 'sparkles', label: 'Sparkles' }
];

const SPORT_CHOICES = [
  { name: 'cricket', label: 'Cricket', color: '#38bdf8' },
  { name: 'soccer', label: 'Football', color: '#fb923c' },
  { name: 'badminton', label: 'Badminton', color: '#4ade80' },
  { name: 'tennis-ball', label: 'Pickleball', color: '#2dd4bf' },
  { name: 'tennis', label: 'Tennis', color: '#facc15' },
  { name: 'basketball', label: 'Basketball', color: '#f97316' }
];

function SplashPreviewBox({ theme }) {
  const [previewKey, setPreviewKey] = useState(0);
  const [paused, setPaused] = useState(false);
  const [screenSize, setScreenSize] = useState('large');

  return (
    <div style={{ border: '1px solid var(--border-color)', borderRadius: 16, padding: '1rem', backgroundColor: 'var(--bg-secondary)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
        <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>Live Preview</span>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => { setPaused(false); setPreviewKey((k) => k + 1); }}
            style={{ minHeight: 40, display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <RefreshCw size={14} /> Replay
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setPaused((p) => !p)}
            style={{ minHeight: 40, display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />} {paused ? 'Play' : 'Pause'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setScreenSize((s) => (s === 'large' ? 'small' : 'large'))}
            style={{ minHeight: 40, display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <Smartphone size={14} /> {screenSize === 'large' ? 'Large' : 'Small'}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: screenSize === 'small' ? 250 : 340, margin: '0 auto', borderRadius: 20, padding: 8, border: '2px solid #334155', backgroundColor: '#020617' }}>
        <WebSplashIntro
          theme={theme}
          previewMode
          previewPaused={paused}
          previewKey={previewKey}
          previewScreenSize={screenSize}
        />
      </div>

      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={() => triggerWebDeviceSplashPreview(theme)}
        style={{ width: '100%', marginTop: '0.75rem', minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
      >
        <Smartphone size={15} /> Preview on my device
      </button>
    </div>
  );
}

export default function SplashScreenManager() {
  const [themes, setThemes] = useState([]);
  const [settings, setSettings] = useState({ activeThemeMode: 'default', manualThemeId: null });
  const [activeThemeId, setActiveThemeId] = useState('default');
  const [overlaps, setOverlaps] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [editing, setEditing] = useState(undefined); // undefined=list, null=new, obj=edit
  const [previewModalTheme, setPreviewModalTheme] = useState(null);
  const [confirmPublishTarget, setConfirmPublishTarget] = useState(null);

  // Editor state
  const [name, setName] = useState('');
  const [config, setConfig] = useState(() => sanitizeThemeConfig(DEFAULT_SPLASH_THEME.config));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [repeatYearly, setRepeatYearly] = useState(false);
  const [priority, setPriority] = useState(10);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [res, logsRes] = await Promise.all([
        listSplashThemesAdminApi(),
        getSplashAuditLogsAdminApi(20).catch(() => ({ success: false }))
      ]);
      if (res?.success && res.data) {
        setThemes(res.data.themes || []);
        setSettings(res.data.settings || { activeThemeMode: 'default', manualThemeId: null });
        setActiveThemeId(res.data.activeThemeId || 'default');
        setOverlaps(res.data.overlaps || []);
      }
      if (logsRes?.success && Array.isArray(logsRes.data)) {
        setAuditLogs(logsRes.data);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err?.response?.data?.message || 'Failed to load splash themes.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openEditor = (item) => {
    const base = item || {
      id: null,
      name: '',
      priority: 10,
      schedule: null,
      config: DEFAULT_SPLASH_THEME.config
    };
    setName(base.name || '');
    setConfig(sanitizeThemeConfig(base.config));
    setStartDate(base.schedule?.startDate || '');
    setEndDate(base.schedule?.endDate || '');
    setRepeatYearly(Boolean(base.schedule?.repeatYearly));
    setPriority(Number(base.priority ?? 10));
    setEditing(item || null);
  };

  const applyTemplate = (tpl) => {
    setName(tpl.name);
    setConfig(sanitizeThemeConfig(tpl.config));
  };

  const handleUpload = async (field, file) => {
    if (!file) return;
    if (file.size > 500 * 1024) {
      setFeedback({ type: 'error', message: 'Image must be 500 KB or smaller.' });
      return;
    }
    try {
      const res = await uploadSplashAssetAdminApi(file);
      if (res?.success && res.data?.url) {
        if (field === 'logo') {
          setConfig((prev) => sanitizeThemeConfig({ ...prev, centerLogo: { type: 'custom', imageUrl: res.data.url } }));
        } else {
          setConfig((prev) => sanitizeThemeConfig({ ...prev, background: { ...prev.background, imageUrl: res.data.url } }));
        }
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err?.response?.data?.message || 'Upload failed.' });
    }
  };

  const handleSaveTheme = async (publishNow) => {
    if (!name.trim() || name.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Theme name must be at least 2 characters.' });
      return;
    }
    try {
      setSaving(true);
      setFeedback(null);
      const payload = {
        name: name.trim(),
        config,
        schedule: startDate && endDate ? { startDate, endDate, repeatYearly } : null,
        priority: Number(priority || 0),
        status: publishNow ? 'published' : 'draft'
      };
      const res = editing?.id
        ? await updateSplashThemeAdminApi(editing.id, payload)
        : await createSplashThemeAdminApi(payload);
      if (res?.success) {
        setEditing(undefined);
        setFeedback({ type: 'success', message: publishNow ? 'Splash theme saved and published.' : 'Splash theme saved as draft.' });
        loadData();
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err?.response?.data?.message || 'Failed to save theme.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>Loading splash themes…</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {feedback && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: 12,
            backgroundColor: feedback.type === 'error' ? '#fef2f2' : '#ecfdf5',
            border: `1px solid ${feedback.type === 'error' ? '#fca5a5' : '#6ee7b7'}`,
            color: feedback.type === 'error' ? '#991b1b' : '#065f46',
            fontWeight: 700,
            fontSize: '0.9rem'
          }}
        >
          {feedback.message}
        </div>
      )}

      {editing !== undefined ? (
        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(undefined)}>
              ← All Themes
            </button>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              {editing?.id ? 'Edit Splash Theme' : 'Create Splash Theme'}
            </h3>
          </div>

          {/* Starter Templates */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.4rem' }}>Starter Templates</div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => applyTemplate(tpl)}
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label className="form-label">Theme Name</label>
                <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Diwali 2026" />
              </div>
              <div>
                <label className="form-label">Title (max 24 chars)</label>
                <input
                  className="form-input"
                  maxLength={24}
                  value={config.title}
                  onChange={(e) => setConfig((p) => sanitizeThemeConfig({ ...p, title: e.target.value }))}
                />
              </div>
              <div>
                <label className="form-label">Tagline / Greeting (max 48 chars)</label>
                <input
                  className="form-input"
                  maxLength={48}
                  value={config.tagline}
                  onChange={(e) => setConfig((p) => sanitizeThemeConfig({ ...p, tagline: e.target.value }))}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label">Background Color</label>
                  <input
                    className="form-input"
                    value={config.background.colors[0]}
                    onChange={(e) => setConfig((p) => sanitizeThemeConfig({ ...p, background: { ...p.background, type: 'gradient', colors: [e.target.value, p.background.colors[1]] } }))}
                  />
                </div>
                <div>
                  <label className="form-label">Progress Color</label>
                  <input
                    className="form-input"
                    value={config.progressColor}
                    onChange={(e) => setConfig((p) => sanitizeThemeConfig({ ...p, progressColor: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Center Logo (PNG/JPG/WEBP/SVG, max 500 KB)</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    className="form-input"
                    value={config.centerLogo?.imageUrl || ''}
                    onChange={(e) => setConfig((p) => sanitizeThemeConfig({ ...p, centerLogo: { type: e.target.value ? 'custom' : 'default', imageUrl: e.target.value || null } }))}
                    placeholder="Default TurfSpot tile (or upload/paste URL)"
                  />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Upload size={14} /> Upload
                    <input type="file" accept=".png,.jpg,.jpeg,.webp,.svg" hidden onChange={(e) => handleUpload('logo', e.target.files?.[0])} />
                  </label>
                </div>
              </div>

              <div>
                <label className="form-label">Orbiting Icons ({config.orbitingIcons.length}/6, min 3)</label>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {SPORT_CHOICES.map((ic) => {
                    const active = config.orbitingIcons.some((x) => x.name === ic.name);
                    return (
                      <button
                        key={ic.name}
                        type="button"
                        className="btn btn-sm"
                        style={{
                          border: `1px solid ${active ? '#10b981' : 'var(--border-color)'}`,
                          background: active ? 'rgba(16,185,129,0.14)' : 'transparent'
                        }}
                        onClick={() => {
                          if (active && config.orbitingIcons.length <= 3) return;
                          if (!active && config.orbitingIcons.length >= 6) return;
                          setConfig((p) =>
                            sanitizeThemeConfig({
                              ...p,
                              orbitingIcons: active
                                ? p.orbitingIcons.filter((x) => x.name !== ic.name)
                                : [...p.orbitingIcons, ic]
                            })
                          );
                        }}
                      >
                        {ic.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="form-label">Animation Preset</label>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {SPLASH_ANIMATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className="btn btn-sm"
                      style={{
                        border: `1px solid ${config.animationPreset === opt.key ? '#10b981' : 'var(--border-color)'}`,
                        background: config.animationPreset === opt.key ? 'rgba(16,185,129,0.14)' : 'transparent'
                      }}
                      onClick={() => setConfig((p) => sanitizeThemeConfig({ ...p, animationPreset: opt.key }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Particles</label>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {PARTICLE_OPTIONS.map((pt) => (
                    <button
                      key={pt.key}
                      type="button"
                      className="btn btn-sm"
                      style={{
                        border: `1px solid ${config.particles === pt.key ? '#10b981' : 'var(--border-color)'}`,
                        background: config.particles === pt.key ? 'rgba(16,185,129,0.14)' : 'transparent'
                      }}
                      onClick={() => setConfig((p) => sanitizeThemeConfig({ ...p, particles: pt.key }))}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label">Duration ({(config.durationMs / 1000).toFixed(1)}s)</label>
                  <input
                    type="range"
                    min={1500}
                    max={4000}
                    step={100}
                    value={config.durationMs}
                    onChange={(e) => setConfig((p) => sanitizeThemeConfig({ ...p, durationMs: Number(e.target.value) }))}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label className="form-label">Priority (higher wins)</label>
                  <input type="number" className="form-input" value={priority} onChange={(e) => setPriority(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label">Schedule Start</label>
                  <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div>
                  <label className="form-label">Schedule End</label>
                  <input type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', fontWeight: 700 }}>
                <input type="checkbox" checked={repeatYearly} onChange={(e) => setRepeatYearly(e.target.checked)} />
                Repeat yearly
              </label>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-outline" disabled={saving} onClick={() => handleSaveTheme(false)} style={{ flex: 1 }}>
                  Save Draft
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={saving}
                  onClick={() => {
                    if (window.confirm(`Publish "${name || 'Theme'}"?\nAudience: All users, next app launch.`)) {
                      handleSaveTheme(true);
                    }
                  }}
                  style={{ flex: 1 }}
                >
                  {saving ? 'Saving...' : 'Publish'}
                </button>
              </div>
            </div>

            <SplashPreviewBox
              theme={{ id: editing?.id || 'preview', name: name || 'Preview', isDefault: false, config }}
            />
          </div>
        </div>
      ) : (
        <>
          {/* Mode Selector */}
          <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={18} color="#10b981" /> Splash Screen Activation Mode
              </h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  await updateSplashModeAdminApi({ activeThemeMode: 'default', manualThemeId: null });
                  loadData();
                }}
              >
                <RotateCcw size={14} /> Revert to default
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              {[
                { key: 'default', label: 'Always default' },
                { key: 'manual', label: 'Use manually' },
                { key: 'scheduled', label: 'Schedule (auto start and end)' }
              ].map((m) => {
                const active = settings?.activeThemeMode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={async () => {
                      await updateSplashModeAdminApi({
                        activeThemeMode: m.key,
                        manualThemeId: m.key === 'manual' ? (settings.manualThemeId || activeThemeId) : null
                      });
                      loadData();
                    }}
                    style={{
                      padding: '0.85rem',
                      borderRadius: 12,
                      border: `1px solid ${active ? '#10b981' : 'var(--border-color)'}`,
                      background: active ? 'rgba(16,185,129,0.12)' : 'transparent',
                      fontWeight: 700,
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {overlaps.length > 0 && (
            <div style={{ backgroundColor: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 12, padding: '0.85rem 1rem', color: '#92400e', fontSize: '0.875rem', fontWeight: 700 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><AlertTriangle size={16} /> Schedule Overlap Detected (Highest Priority Wins)</div>
              {overlaps.map((o, idx) => (
                <div key={idx} style={{ marginTop: 4 }}>• {o.themeAName} overlaps with {o.themeBName}</div>
              ))}
            </div>
          )}

          {/* Theme Cards */}
          <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Splash Themes ({themes.length})</h3>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => openEditor(null)}>
                <Plus size={15} /> New Theme
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {themes.map((item) => {
                const isLive = String(item.id) === String(activeThemeId);
                return (
                  <div
                    key={item.id}
                    style={{
                      border: `1px solid ${isLive ? '#10b981' : 'var(--border-color)'}`,
                      borderRadius: 14,
                      padding: '1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '1rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 12,
                          backgroundColor: item.config?.background?.colors?.[0] || '#0B0F17',
                          border: `2px solid ${item.config?.progressColor || '#10b981'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                          fontSize: 10,
                          fontWeight: 800
                        }}
                      >
                        {item.config?.title?.slice(0, 6) || 'Turf'}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.95rem' }}>{item.name}</strong>
                          {isLive && (
                            <span style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #10b981', borderRadius: 999, padding: '2px 8px', fontSize: '0.72rem', fontWeight: 800 }}>
                              Live now
                            </span>
                          )}
                          <span style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: 999, padding: '2px 8px', fontSize: '0.72rem', fontWeight: 700 }}>
                            {item.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          Preset: {item.config?.animationPreset || 'orbit'} • {((item.config?.durationMs || 1500) / 1000).toFixed(1)}s • Priority {item.priority || 0}
                          {item.schedule?.startDate ? ` • ${item.schedule.startDate} to ${item.schedule.endDate}` : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setPreviewModalTheme(item)}>
                        <Eye size={14} /> Preview
                      </button>
                      {!item.isDefault && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditor(item)}>
                          <Edit3 size={14} /> Edit
                        </button>
                      )}
                      <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await duplicateSplashThemeAdminApi(item.id); loadData(); }}>
                        <Copy size={14} /> Duplicate
                      </button>
                      {!isLive && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setConfirmPublishTarget(item)}>
                          <Rocket size={14} /> Publish
                        </button>
                      )}
                      {!item.isDefault && item.status !== 'archived' && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await archiveSplashThemeAdminApi(item.id); loadData(); }}>
                          <Archive size={14} /> Archive
                        </button>
                      )}
                      {!item.isDefault && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                          onClick={async () => {
                            if (window.confirm(`Delete "${item.name}"?`)) {
                              await deleteSplashThemeAdminApi(item.id);
                              loadData();
                            }
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Audit Logs */}
          {auditLogs.length > 0 && (
            <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 16 }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem', fontWeight: 800 }}>Splash Theme Audit Logs</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {auditLogs.map((log) => (
                  <div key={log.id} style={{ fontSize: '0.82rem', paddingBottom: '0.45rem', borderBottom: '1px solid var(--border-color)' }}>
                    <strong>{log.action}</strong> — {log.user_email || 'Admin'} ({log.created_at ? new Date(log.created_at).toLocaleString() : 'Recent'})
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {previewModalTheme && (
        <div
          onClick={() => setPreviewModalTheme(null)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 420, backgroundColor: 'var(--bg-primary, #fff)', borderRadius: 18, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <strong>{previewModalTheme.name}</strong>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setPreviewModalTheme(null)}>
                <X size={16} />
              </button>
            </div>
            <SplashPreviewBox theme={previewModalTheme} />
          </div>
        </div>
      )}

      {confirmPublishTarget && (
        <div
          onClick={() => setConfirmPublishTarget(null)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 400, backgroundColor: 'var(--bg-primary, #fff)', borderRadius: 18, padding: 20 }}>
            <h4 style={{ margin: '0 0 8px 0' }}>Publish "{confirmPublishTarget.name}"?</h4>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Audience: All users, next app launch. This will publish the theme and set it live immediately.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmPublishTarget(null)}>Cancel</button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={async () => {
                  const id = confirmPublishTarget.id;
                  setConfirmPublishTarget(null);
                  await publishSplashThemeAdminApi(id, true);
                  loadData();
                }}
              >
                Confirm Publish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

