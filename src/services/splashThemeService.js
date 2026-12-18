import API from './api';
import { DEFAULT_SPLASH_THEME, sanitizeThemeConfig } from '../utils/splashThemes';

const CACHE_KEY = 'turfspot_splash_theme_v1';
const DEVICE_PREVIEW_EVENT = 'turfspot:device-splash-preview';

export function resolveSplashMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === '/logo.png' || trimmed === '/favicon.ico') return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('/uploads/')) {
    return trimmed;
  }
  return trimmed;
}

export function normalizeSplashTheme(theme) {
  if (!theme || !theme.config) return DEFAULT_SPLASH_THEME;
  const cfg = sanitizeThemeConfig(theme.config);
  return {
    ...theme,
    config: {
      ...cfg,
      background: {
        ...cfg.background,
        imageUrl: resolveSplashMediaUrl(cfg.background?.imageUrl)
      },
      centerLogo: {
        ...cfg.centerLogo,
        imageUrl: resolveSplashMediaUrl(cfg.centerLogo?.imageUrl)
      },
      orbitingIcons: (cfg.orbitingIcons || []).map((ic) => ({
        ...ic,
        imageUrl: resolveSplashMediaUrl(ic.imageUrl)
      }))
    }
  };
}

export function getCachedSplashTheme() {
  if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_SPLASH_THEME;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return DEFAULT_SPLASH_THEME;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.theme || !parsed.theme.config) return DEFAULT_SPLASH_THEME;
    return normalizeSplashTheme(parsed.theme);
  } catch (e) {
    return DEFAULT_SPLASH_THEME;
  }
}

export async function refreshSplashThemeInBackground() {
  try {
    const res = await API.get('/splash-themes/active');
    if (!res?.data?.success || !res.data.data?.activeTheme) return null;
    const incoming = normalizeSplashTheme(res.data.data.activeTheme);
    const incomingVersion = res.data.data.version || incoming.updatedAt || '';

    if (typeof window !== 'undefined' && window.localStorage) {
      const rawExisting = window.localStorage.getItem(CACHE_KEY);
      const existingParsed = rawExisting ? JSON.parse(rawExisting) : null;
      if (
        !existingParsed ||
        existingParsed.version !== incomingVersion ||
        existingParsed.theme?.id !== incoming.id
      ) {
        window.localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            version: incomingVersion,
            theme: incoming,
            cachedAt: Date.now()
          })
        );
      }
    }
    return incoming;
  } catch (e) {
    return null;
  }
}

export function triggerWebDeviceSplashPreview(theme) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DEVICE_PREVIEW_EVENT, { detail: normalizeSplashTheme(theme) }));
  }
}

export function subscribeWebDeviceSplashPreview(cb) {
  if (typeof window === 'undefined') return () => {};
  const handler = (e) => cb(e.detail);
  window.addEventListener(DEVICE_PREVIEW_EVENT, handler);
  return () => window.removeEventListener(DEVICE_PREVIEW_EVENT, handler);
}

// ── Admin APIs (same endpoints as mobile) ───────────────────────────────────

export const listSplashThemesAdminApi = async () => (await API.get('/admin/splash-themes')).data;
export const createSplashThemeAdminApi = async (payload) => (await API.post('/admin/splash-themes', payload)).data;
export const updateSplashThemeAdminApi = async (id, payload) => (await API.put(`/admin/splash-themes/${id}`, payload)).data;
export const duplicateSplashThemeAdminApi = async (id) => (await API.post(`/admin/splash-themes/${id}/duplicate`)).data;
export const publishSplashThemeAdminApi = async (id, activateManual = false) =>
  (await API.post(`/admin/splash-themes/${id}/publish`, { activateManual })).data;
export const archiveSplashThemeAdminApi = async (id) => (await API.post(`/admin/splash-themes/${id}/archive`)).data;
export const deleteSplashThemeAdminApi = async (id) => (await API.delete(`/admin/splash-themes/${id}`)).data;
export const updateSplashModeAdminApi = async ({ activeThemeMode, manualThemeId = null }) =>
  (await API.put('/admin/splash-themes/settings/mode', { activeThemeMode, manualThemeId })).data;
export const uploadSplashAssetAdminApi = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return (await API.post('/admin/splash-themes/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const getSplashAuditLogsAdminApi = async (limit = 30) =>
  (await API.get(`/admin/splash-themes/audit-logs?limit=${limit}`)).data;

