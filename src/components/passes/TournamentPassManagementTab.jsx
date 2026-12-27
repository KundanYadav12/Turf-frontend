'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Ticket, Utensils, Plus, Search, Upload, RefreshCw, Share2, ScanLine,
  History, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, Clock,
  Edit3, Power, Phone, UserPlus, Trash2, Eye, X, Loader2, Sliders
} from 'lucide-react';
import { compressPassBackgroundImage } from '../../utils/passImageCompressor';
import DigitalPassCard from './DigitalPassCard';
import PassDesignerEditor, { getDefaultPassElements } from './PassDesignerEditor';

const STATUS_BADGE = {
  VALID: { bg: 'rgba(16, 185, 129, 0.16)', color: '#10b981', border: 'rgba(16, 185, 129, 0.4)' },
  USED: { bg: 'rgba(100, 116, 139, 0.2)', color: '#94a3b8', border: 'rgba(148, 163, 184, 0.35)' },
  EXPIRED: { bg: 'rgba(239, 68, 68, 0.16)', color: '#f87171', border: 'rgba(239, 68, 68, 0.4)' },
  DEACTIVATED: { bg: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.4)' },
  INVALID: { bg: 'rgba(239, 68, 68, 0.16)', color: '#f87171', border: 'rgba(239, 68, 68, 0.4)' },
  OUTSIDE_TIME_SLOT: { bg: 'rgba(245, 158, 11, 0.18)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.45)' }
};

function getAuthHeaders() {
  const token = typeof window !== 'undefined'
    ? (localStorage.getItem('turf_token') || localStorage.getItem('token'))
    : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function toDateInput(val) {
  if (!val) return new Date().toISOString().slice(0, 10);
  const s = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
}

export default function TournamentPassManagementTab({ tournament, tournamentId, isSuperAdmin = false }) {
  const [subTab, setSubTab] = useState('passes'); // 'passes' | 'scanner' | 'history' | 'scanners' | 'policy'
  const hasRestoredSubTabRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!hasRestoredSubTabRef.current) {
      hasRestoredSubTabRef.current = true;
      const params = new URLSearchParams(window.location.search);
      const urlSub = params.get('passTab');
      const savedSub = sessionStorage.getItem(`turf_pass_subtab_${tournamentId}`);
      const candidate = urlSub || savedSub;
      if (candidate && ['passes', 'scanner', 'history', 'scanners', 'policy'].includes(candidate)) {
        setSubTab(candidate);
      }
    }
  }, [tournamentId]);

  useEffect(() => {
    if (!hasRestoredSubTabRef.current || typeof window === 'undefined') return;
    sessionStorage.setItem(`turf_pass_subtab_${tournamentId}`, subTab);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('passTab') !== subTab) {
        url.searchParams.set('passTab', subTab);
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    } catch {}
  }, [subTab, tournamentId]);
  const [templates, setTemplates] = useState([]);
  const [passes, setPasses] = useState([]);
  const [stats, setStats] = useState({ total: 0, valid: 0, used: 0, expired: 0, deactivated: 0 });
  const [scans, setScans] = useState([]);
  const [scanners, setScanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [templateFilter, setTemplateFilter] = useState('ALL');

  // Create / Edit Template Modal
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [tplSaving, setTplSaving] = useState(false);
  const [compressInfo, setCompressInfo] = useState('');
  const [showInlineDesigner, setShowInlineDesigner] = useState(false);
  const [designerTemplate, setDesignerTemplate] = useState(null);
  const [designerLayout, setDesignerLayout] = useState(null);
  const [savingLayout, setSavingLayout] = useState(false);
  const [tplForm, setTplForm] = useState({
    name: '',
    passType: 'MEAL',
    mealCategory: '',
    description: '',
    validFrom: toDateInput(tournament?.dates?.start || tournament?.start_date),
    validUntil: toDateInput(tournament?.dates?.end || tournament?.end_date || tournament?.dates?.start),
    slotStartTime: '',
    slotEndTime: '',
    accentColor: '#059669',
    backgroundImage: '',
    removeBackground: false,
    autoAssignParticipants: true,
    layoutConfig: null,
    renewalMode: 'DAILY',
    renewalIntervalHours: 24,
    renewalTime: '00:00',
    timezone: 'Asia/Kolkata'
  });

  // Renewal Policy State (Tournament + Super Admin Global)
  const [policy, setPolicy] = useState(null);
  const [policyForm, setPolicyForm] = useState({
    defaultRenewalMode: 'DAILY',
    defaultRenewalTime: '00:00',
    defaultTimezone: 'Asia/Kolkata',
    minIntervalHours: 24,
    applyToExistingTemplates: false
  });
  const [globalPolicyForm, setGlobalPolicyForm] = useState({
    allowCreatorRenewalConfig: true,
    allowDaily: true,
    allowCustomInterval: true,
    allowNoRenewal: true,
    minIntervalHours: 1,
    defaultRenewalMode: 'DAILY',
    defaultRenewalTime: '00:00',
    defaultTimezone: 'Asia/Kolkata'
  });
  const [savingPolicy, setSavingPolicy] = useState(false);

  // Assign by Phone Modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ templateId: '', phone: '', holderName: '', teamName: '' });
  const [assigning, setAssigning] = useState(false);

  // Preview Pass Modal
  const [previewPass, setPreviewPass] = useState(null);

  // Gate Scanner State
  const [manualCode, setManualCode] = useState('');
  const [lastScannedCode, setLastScannedCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef(null);

  // Add Scanner State
  const [newScannerIdentifier, setNewScannerIdentifier] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const headers = getAuthHeaders();
      const [tplRes, passRes, polRes] = await Promise.all([
        axios.get(`/api/tournaments/${tournamentId}/passes/templates`, { headers }),
        axios.get(`/api/tournaments/${tournamentId}/passes`, { headers }),
        axios.get(`/api/tournaments/${tournamentId}/passes/policy`, { headers }).catch(() => ({ data: null }))
      ]);
      if (tplRes.data?.success) setTemplates(tplRes.data.data || []);
      if (passRes.data?.success) {
        setPasses(passRes.data.data?.passes || []);
        setStats(passRes.data.data?.stats || { total: 0, valid: 0, used: 0, expired: 0, deactivated: 0 });
      }
      if (polRes.data?.success && polRes.data.data) {
        const p = polRes.data.data;
        setPolicy(p);
        setPolicyForm({
          defaultRenewalMode: p.defaultRenewalMode || 'DAILY',
          defaultRenewalTime: p.defaultRenewalTime || '00:00',
          defaultTimezone: p.defaultTimezone || 'Asia/Kolkata',
          minIntervalHours: p.minIntervalHours || 24,
          applyToExistingTemplates: false
        });
        if (p.globalPolicy) {
          setGlobalPolicyForm({
            allowCreatorRenewalConfig: p.globalPolicy.allowCreatorRenewalConfig !== false,
            allowDaily: p.globalPolicy.allowDaily !== false,
            allowCustomInterval: p.globalPolicy.allowCustomInterval !== false,
            allowNoRenewal: p.globalPolicy.allowNoRenewal !== false,
            minIntervalHours: p.globalPolicy.minIntervalHours || 1,
            defaultRenewalMode: p.globalPolicy.defaultRenewalMode || 'DAILY',
            defaultRenewalTime: p.globalPolicy.defaultRenewalTime || '00:00',
            defaultTimezone: p.globalPolicy.defaultTimezone || 'Asia/Kolkata'
          });
        }
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to load pass management data.' });
    } finally {
      setLoading(false);
    }
  }, [tournamentId]);

  const fetchScans = useCallback(async () => {
    try {
      const res = await axios.get(`/api/tournaments/${tournamentId}/passes/scans`, { headers: getAuthHeaders() });
      if (res.data?.success) setScans(res.data.data || []);
    } catch {}
  }, [tournamentId]);

  const fetchScanners = useCallback(async () => {
    try {
      const res = await axios.get(`/api/tournaments/${tournamentId}/passes/scanners`, { headers: getAuthHeaders() });
      if (res.data?.success) setScanners(res.data.data || []);
    } catch {}
  }, [tournamentId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (subTab === 'history') fetchScans();
    if (subTab === 'scanners') fetchScanners();
  }, [subTab, fetchScans, fetchScanners]);

  // Cleanup camera when leaving scanner subTab
  useEffect(() => {
    if (subTab !== 'scanner' && scannerRef.current) {
      scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, [subTab]);

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setCompressInfo('');
    setShowInlineDesigner(false);
    setTplForm({
      name: '',
      passType: 'MEAL',
      mealCategory: '',
      description: '',
      validFrom: toDateInput(tournament?.dates?.start || tournament?.start_date),
      validUntil: toDateInput(tournament?.dates?.end || tournament?.end_date || tournament?.dates?.start),
      slotStartTime: '',
      slotEndTime: '',
      accentColor: '#059669',
      backgroundImage: '',
      removeBackground: false,
      autoAssignParticipants: true,
      layoutConfig: null,
      renewalMode: policy?.defaultRenewalMode || 'DAILY',
      renewalIntervalHours: 24,
      renewalTime: policy?.defaultRenewalTime || '00:00',
      timezone: policy?.defaultTimezone || 'Asia/Kolkata'
    });
    setShowTemplateModal(true);
  };

  const openEditTemplate = (tpl) => {
    setEditingTemplate(tpl);
    setCompressInfo('');
    setShowInlineDesigner(false);
    setTplForm({
      name: tpl.name || '',
      passType: tpl.passType || 'GENERAL_ENTRY',
      mealCategory: tpl.mealCategory || '',
      description: tpl.description || '',
      validFrom: toDateInput(tpl.validFrom),
      validUntil: toDateInput(tpl.validUntil),
      slotStartTime: tpl.slotStartTime || '',
      slotEndTime: tpl.slotEndTime || '',
      accentColor: tpl.accentColor || '#059669',
      backgroundImage: tpl.backgroundImage || '',
      removeBackground: false,
      autoAssignParticipants: tpl.autoAssignParticipants !== false,
      layoutConfig: tpl.layoutConfig || null,
      renewalMode: tpl.renewalMode || 'DAILY',
      renewalIntervalHours: tpl.renewalIntervalHours || 24,
      renewalTime: tpl.renewalTime || '00:00',
      timezone: tpl.timezone || policy?.defaultTimezone || 'Asia/Kolkata'
    });
    setShowTemplateModal(true);
  };

  const openDesignerModal = (tpl) => {
    setDesignerTemplate(tpl);
    setDesignerLayout(
      tpl.layoutConfig?.elements
        ? tpl.layoutConfig
        : { canvasWidth: 600, canvasHeight: 840, elements: getDefaultPassElements(tpl.name, tpl.mealCategory) }
    );
  };

  const handleSaveDesignerLayout = async () => {
    if (!designerTemplate) return;
    setSavingLayout(true);
    try {
      await axios.put(
        `/api/tournaments/${tournamentId}/passes/templates/${designerTemplate.id}`,
        { layoutConfig: designerLayout },
        { headers: getAuthHeaders() }
      );
      setDesignerTemplate(null);
      setNotice({ type: 'success', text: 'Custom pass layout & positions saved!' });
      await fetchAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to save pass layout.' });
    } finally {
      setSavingLayout(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setCompressInfo('Compressing and optimizing image...');
      const res = await compressPassBackgroundImage(file);
      setTplForm((prev) => ({ ...prev, backgroundImage: res.dataUrl, removeBackground: false }));
      const kb = (res.sizeBytes / 1024).toFixed(0);
      const origKb = (res.originalSizeBytes / 1024).toFixed(0);
      setCompressInfo(
        res.wasCompressed
          ? `Optimized: ${origKb} KB → ${kb} KB (${res.width}×${res.height})`
          : `Ready: ${kb} KB (${res.width}×${res.height})`
      );
    } catch (err) {
      setCompressInfo('');
      setNotice({ type: 'error', text: err.message || 'Image compression failed.' });
    }
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    setTplSaving(true);
    try {
      const headers = getAuthHeaders();
      if (editingTemplate) {
        await axios.put(`/api/tournaments/${tournamentId}/passes/templates/${editingTemplate.id}`, tplForm, { headers });
        setNotice({ type: 'success', text: 'Pass template updated successfully.' });
      } else {
        const res = await axios.post(`/api/tournaments/${tournamentId}/passes/templates`, tplForm, { headers });
        const autoCount = res.data?.data?.autoIssuedCount || 0;
        setNotice({ type: 'success', text: `Pass created! ${autoCount > 0 ? `${autoCount} participant pass(es) auto-assigned.` : ''}` });
      }
      setShowTemplateModal(false);
      await fetchAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to save pass template.' });
    } finally {
      setTplSaving(false);
    }
  };

  const handleToggleTemplate = async (tpl) => {
    try {
      await axios.patch(
        `/api/tournaments/${tournamentId}/passes/templates/${tpl.id}/toggle`,
        { isActive: !tpl.isActive },
        { headers: getAuthHeaders() }
      );
      await fetchAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to update template status.' });
    }
  };

  const handleAutoSync = async () => {
    try {
      const res = await axios.post(`/api/tournaments/${tournamentId}/passes/auto-sync`, {}, { headers: getAuthHeaders() });
      const count = res.data?.data?.issuedCount || 0;
      setNotice({ type: 'success', text: `Participant sync complete (${count} new pass(es) issued).` });
      await fetchAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Sync failed.' });
    }
  };

  const handleAssignByPhone = async (e) => {
    e.preventDefault();
    setAssigning(true);
    try {
      const res = await axios.post(
        `/api/tournaments/${tournamentId}/passes/assign`,
        assignForm,
        { headers: getAuthHeaders() }
      );
      const { pass, linkedToExistingUser, alreadyExisted } = res.data.data || {};
      setNotice({
        type: 'success',
        text: alreadyExisted
          ? `Existing pass found for this phone (${pass?.passCode}).`
          : linkedToExistingUser
          ? `Pass ${pass?.passCode} assigned and automatically added to user's profile!`
          : `Pass ${pass?.passCode} created! Share the pass link with the participant.`
      });
      setShowAssignModal(false);
      setAssignForm({ templateId: templates[0]?.id || '', phone: '', holderName: '', teamName: '' });
      if (pass) setPreviewPass(pass);
      await fetchAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to assign pass.' });
    } finally {
      setAssigning(false);
    }
  };

  const handleDeactivatePass = async (pass) => {
    const willDeactivate = pass.status !== 'DEACTIVATED';
    try {
      await axios.patch(
        `/api/tournaments/${tournamentId}/passes/${pass.id}/deactivate`,
        { deactivate: willDeactivate },
        { headers: getAuthHeaders() }
      );
      await fetchAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to update pass status.' });
    }
  };

  const executeScan = async (code, source = 'manual', templateId = null) => {
    const clean = String(code || '').trim();
    if (!clean || scanning) return;
    setScanning(true);
    setLastScannedCode(clean);
    try {
      const payload = { passCode: clean, scanSource: source };
      if (templateId) payload.templateId = templateId;
      const res = await axios.post(
        `/api/tournaments/${tournamentId}/passes/scan`,
        payload,
        { headers: getAuthHeaders() }
      );
      setScanResult(res.data?.data || null);
      setManualCode('');
      await fetchAll();
      if (subTab === 'history') await fetchScans();
    } catch (err) {
      const data = err.response?.data?.data;
      setScanResult(
        data || {
          valid: false,
          status: 'INVALID',
          message: err.response?.data?.message || 'Scan failed.'
        }
      );
    } finally {
      setScanning(false);
    }
  };

  const handleSaveTournamentPolicy = async (e) => {
    e.preventDefault();
    setSavingPolicy(true);
    try {
      const res = await axios.put(
        `/api/tournaments/${tournamentId}/passes/policy`,
        policyForm,
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setNotice({ type: 'success', text: 'Tournament renewal policy saved.' });
        await fetchAll();
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to save tournament renewal policy.' });
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleSaveGlobalPolicy = async (e) => {
    e.preventDefault();
    setSavingPolicy(true);
    try {
      const res = await axios.put(
        '/api/admin/passes/policy',
        globalPolicyForm,
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setNotice({ type: 'success', text: 'Super Admin global renewal policy saved.' });
        await fetchAll();
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to save global renewal policy.' });
    } finally {
      setSavingPolicy(false);
    }
  };

  const startCameraScanner = async () => {
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      setCameraActive(true);
      setTimeout(async () => {
        try {
          const qr = new Html5Qrcode('turf-pass-qr-reader');
          scannerRef.current = qr;
          await qr.start(
            { facingMode: 'environment' },
            { fps: 10, qrbox: { width: 280, height: 150 } },
            (decodedText) => {
              executeScan(decodedText, 'camera');
            },
            () => {}
          );
        } catch (err) {
          setCameraActive(false);
          setNotice({ type: 'error', text: 'Camera unavailable or permission denied. Use manual/USB barcode input below.' });
        }
      }, 150);
    } catch {
      setNotice({ type: 'error', text: 'Scanner module failed to load.' });
    }
  };

  const stopCameraScanner = async () => {
    if (scannerRef.current) {
      await scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  const handleAddScanner = async (e) => {
    e.preventDefault();
    if (!newScannerIdentifier.trim()) return;
    try {
      await axios.post(
        `/api/tournaments/${tournamentId}/passes/scanners`,
        { identifier: newScannerIdentifier.trim() },
        { headers: getAuthHeaders() }
      );
      setNewScannerIdentifier('');
      await fetchScanners();
      setNotice({ type: 'success', text: 'Authorized scanner added.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to add scanner.' });
    }
  };

  const handleRemoveScanner = async (userId) => {
    try {
      await axios.delete(`/api/tournaments/${tournamentId}/passes/scanners/${userId}`, { headers: getAuthHeaders() });
      await fetchScanners();
    } catch {}
  };

  const filteredPasses = passes.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (templateFilter !== 'ALL' && p.templateId !== templateFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (p.holderName || '').toLowerCase().includes(q) ||
        (p.holderPhone || '').toLowerCase().includes(q) ||
        (p.passCode || '').toLowerCase().includes(q) ||
        (p.teamName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const cardStyle = {
    background: 'var(--bg-elevated, rgba(15, 23, 42, 0.75))',
    border: '1px solid var(--border-color, rgba(148, 163, 184, 0.2))',
    borderRadius: '14px',
    padding: '1.15rem'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {notice && (
        <div
          role="status"
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            background: notice.type === 'error' ? '#fef2f2' : '#ecfdf5',
            border: `1px solid ${notice.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
            color: notice.type === 'error' ? '#991b1b' : '#065f46',
            fontSize: '0.88rem',
            fontWeight: 600
          }}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Usage Statistics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
        {[
          { label: 'Total Issued', value: stats.total, color: '#38bdf8' },
          { label: 'Valid Passes', value: stats.valid, color: '#10b981' },
          { label: 'Used (Scanned)', value: stats.used, color: '#94a3b8' },
          { label: 'Expired / Inactive', value: stats.expired + stats.deactivated, color: '#f59e0b' }
        ].map((s) => (
          <div key={s.label} style={{ ...cardStyle, padding: '0.9rem 1rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted, #94a3b8)' }}>{s.label}</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: s.color, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Sub-navigation & Quick Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {[
            { id: 'passes', label: 'Passes & Templates', icon: <Ticket size={15} /> },
            { id: 'scanner', label: 'Barcode Scanner', icon: <ScanLine size={15} /> },
            { id: 'history', label: 'Scan History', icon: <History size={15} /> },
            { id: 'scanners', label: 'Authorized Scanners', icon: <ShieldCheck size={15} /> },
            { id: 'policy', label: 'Renewal Settings', icon: <Clock size={15} /> }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.55rem 0.95rem',
                borderRadius: '10px',
                border: subTab === t.id ? '1px solid #10b981' : '1px solid var(--border-color, rgba(148,163,184,0.25))',
                background: subTab === t.id ? 'rgba(16, 185, 129, 0.16)' : 'transparent',
                color: subTab === t.id ? '#10b981' : 'var(--text-main, #f8fafc)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleAutoSync}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.55rem 0.9rem',
              borderRadius: '10px',
              border: '1px solid var(--border-color, rgba(148,163,184,0.3))',
              background: 'transparent',
              color: 'var(--text-main, #f8fafc)',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} /> Sync Participants
          </button>
          <button
            type="button"
            onClick={() => {
              setAssignForm({ templateId: templates[0]?.id || '', phone: '', holderName: '', teamName: '' });
              setShowAssignModal(true);
            }}
            disabled={templates.length === 0}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.55rem 0.95rem',
              borderRadius: '10px',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              background: 'rgba(56, 189, 248, 0.14)',
              color: '#38bdf8',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: templates.length === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            <Phone size={14} /> Assign by Phone
          </button>
          <button
            type="button"
            onClick={openCreateTemplate}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.55rem 1rem',
              borderRadius: '10px',
              border: 'none',
              background: '#059669',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer'
            }}
          >
            <Plus size={15} /> Create Pass
          </button>
        </div>
      </div>

      {/* SUBTAB 1: PASSES & TEMPLATES */}
      {subTab === 'passes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {/* Pass Templates */}
          <div style={cardStyle}>
            <h3 style={{ margin: '0 0 0.85rem', fontSize: '1rem', fontWeight: 800 }}>
              Configured Passes ({templates.length})
            </h3>
            {loading ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading passes...</div>
            ) : templates.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No pass templates yet. Click <strong>Create Pass</strong> to create a Meal or General Entry pass.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '0.85rem' }}>
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    style={{
                      borderRadius: '14px',
                      border: `1px solid ${tpl.isActive ? '#bbf7d0' : '#fde68a'}`,
                      background: tpl.isActive ? '#f0fdf4' : '#fffbeb',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.55rem',
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          {tpl.passType === 'MEAL' ? `Meal • ${tpl.mealCategory}` : (tpl.mealCategory && tpl.mealCategory !== 'ENTRY' ? `Entry • ${tpl.mealCategory}` : 'General Entry')}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '1.02rem', color: '#0f172a', marginTop: '2px' }}>{tpl.name}</div>
                      </div>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: tpl.isActive ? '#dcfce7' : '#fef3c7',
                          color: tpl.isActive ? '#15803d' : '#b45309',
                          border: `1px solid ${tpl.isActive ? '#86efac' : '#fde68a'}`
                        }}
                      >
                        {tpl.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: '#334155', lineHeight: 1.5 }}>
                      <div>Dates: {tpl.validFrom} to {tpl.validUntil}</div>
                      <div>Slot: {tpl.slotStartTime && tpl.slotEndTime ? `${tpl.slotStartTime} – ${tpl.slotEndTime}` : 'All Day'}</div>
                      <div>Issued: <strong>{tpl.stats?.totalIssued || 0}</strong> • Used: <strong>{tpl.stats?.used || 0}</strong></div>
                    </div>

                    {/* Live Pass Preview inside Configured Passes */}
                    <div style={{ maxWidth: '280px', margin: '0.25rem auto 0.25rem', width: '100%' }}>
                      <DigitalPassCard
                        compact
                        showActions={false}
                        pass={{
                          id: tpl.id,
                          passName: tpl.name,
                          passType: tpl.passType,
                          mealCategory: tpl.mealCategory,
                          tournamentName: tournament?.name || 'Tournament Pass',
                          venueName: tournament?.venue?.name,
                          tournamentCity: tournament?.city,
                          holderName: 'Rahul Sharma (Sample)',
                          holderPhone: '+91 98765 43210',
                          passCode: 'TP-7K9M2P4X8',
                          status: tpl.isActive ? 'VALID' : 'DEACTIVATED',
                          validFrom: tpl.validFrom,
                          validUntil: tpl.validUntil,
                          slotStartTime: tpl.slotStartTime,
                          slotEndTime: tpl.slotEndTime,
                          description: tpl.description,
                          backgroundImage: tpl.backgroundImage,
                          accentColor: tpl.accentColor,
                          layoutConfig: tpl.layoutConfig
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => openDesignerModal(tpl)}
                        style={{
                          flex: '1 1 100%',
                          padding: '0.48rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid #a7f3d0',
                          background: '#ecfdf5',
                          color: '#065f46',
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px'
                        }}
                      >
                        <Sliders size={14} /> Customize Layout &amp; Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditTemplate(tpl)}
                        style={{
                          flex: 1,
                          padding: '0.45rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          color: '#0f172a',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px'
                        }}
                      >
                        <Edit3 size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleTemplate(tpl)}
                        style={{
                          flex: 1,
                          padding: '0.45rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid #fde68a',
                          background: '#fef3c7',
                          color: '#b45309',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px'
                        }}
                      >
                        <Power size={13} /> {tpl.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Issued Passes Filter + List */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.9rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                Issued Passes ({filteredPasses.length})
              </h3>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', flex: '1 1 260px', justifyContent: 'flex-end', width: '100%' }}>
                <div style={{ position: 'relative', flex: '1 1 180px', minWidth: '150px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="Search name, phone, code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      minHeight: '42px',
                      padding: '0.48rem 0.7rem 0.48rem 2rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color, #cbd5e1)',
                      background: 'var(--input-bg, #ffffff)',
                      color: 'var(--text-main, #0f172a)',
                      fontSize: '0.84rem'
                    }}
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    minHeight: '42px',
                    flex: '1 1 120px',
                    padding: '0.48rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    background: 'var(--input-bg, #ffffff)',
                    color: 'var(--text-main, #0f172a)',
                    fontSize: '0.84rem'
                  }}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="VALID">VALID</option>
                  <option value="USED">USED</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="DEACTIVATED">DEACTIVATED</option>
                </select>
                <select
                  value={templateFilter}
                  onChange={(e) => setTemplateFilter(e.target.value)}
                  style={{
                    minHeight: '42px',
                    flex: '1 1 120px',
                    padding: '0.48rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    background: 'var(--input-bg, #ffffff)',
                    color: 'var(--text-main, #0f172a)',
                    fontSize: '0.84rem'
                  }}
                >
                  <option value="ALL">All Passes</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredPasses.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No matching passes found.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(148,163,184,0.2)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.55rem' }}>Pass Code</th>
                      <th style={{ padding: '0.55rem' }}>Participant</th>
                      <th style={{ padding: '0.55rem' }}>Pass</th>
                      <th style={{ padding: '0.55rem' }}>Validity / Slot</th>
                      <th style={{ padding: '0.55rem' }}>Status</th>
                      <th style={{ padding: '0.55rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPasses.map((p) => {
                      const badge = STATUS_BADGE[p.status] || STATUS_BADGE.VALID;
                      return (
                        <tr key={p.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                          <td style={{ padding: '0.6rem 0.55rem', fontFamily: 'monospace', fontWeight: 800, color: '#38bdf8' }}>
                            {p.passCode}
                          </td>
                          <td style={{ padding: '0.6rem 0.55rem' }}>
                            <div style={{ fontWeight: 700 }}>{p.holderName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {[p.teamName, p.holderPhone].filter(Boolean).join(' • ') || '—'}
                            </div>
                          </td>
                          <td style={{ padding: '0.6rem 0.55rem' }}>
                            <div style={{ fontWeight: 600 }}>{p.passName}</div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{p.assignedVia}</div>
                          </td>
                          <td style={{ padding: '0.6rem 0.55rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            <div>{p.validFrom} – {p.validUntil}</div>
                            <div>{p.slotStartTime && p.slotEndTime ? `${p.slotStartTime} – ${p.slotEndTime}` : 'All Day'}</div>
                          </td>
                          <td style={{ padding: '0.6rem 0.55rem' }}>
                            <span style={{ padding: '3px 8px', borderRadius: '9999px', fontSize: '0.72rem', fontWeight: 800, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
                              {p.status}
                            </span>
                          </td>
                          <td style={{ padding: '0.6rem 0.55rem', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                              <button
                                type="button"
                                onClick={() => setPreviewPass(p)}
                                title="View Digital Pass & Barcode"
                                style={{ padding: '0.35rem 0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', cursor: 'pointer' }}
                              >
                                <Eye size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const url = `${window.location.origin}/passes/share/${p.shareToken}`;
                                  navigator.clipboard?.writeText(url);
                                  setNotice({ type: 'success', text: `Share link copied for ${p.holderName}!` });
                                }}
                                title="Copy Shareable Link"
                                style={{ padding: '0.35rem 0.55rem', borderRadius: '6px', border: '1px solid rgba(16,185,129,0.4)', background: 'rgba(16,185,129,0.12)', color: '#10b981', cursor: 'pointer' }}
                              >
                                <Share2 size={14} />
                              </button>
                              {p.status !== 'USED' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeactivatePass(p)}
                                  title={p.status === 'DEACTIVATED' ? 'Reactivate' : 'Deactivate'}
                                  style={{ padding: '0.35rem 0.55rem', borderRadius: '6px', border: '1px solid rgba(245,158,11,0.4)', background: 'rgba(245,158,11,0.12)', color: '#fbbf24', cursor: 'pointer' }}
                                >
                                  <Power size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: BARCODE SCANNER */}
      {subTab === 'scanner' && (
        <div style={cardStyle}>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem', fontWeight: 800 }}>
            One-Time Gate Barcode Scanner
          </h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Scan a Code 128 barcode with your camera/USB scanner or enter the pass code manually. Valid passes are immediately marked <strong>USED</strong> atomically.
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCameraScanner}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.6rem 1.1rem',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#059669',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <ScanLine size={16} /> Start Camera Scanner
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCameraScanner}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.6rem 1.1rem',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Stop Camera
              </button>
            )}
          </div>

          {cameraActive && (
            <div id="turf-pass-qr-reader" style={{ maxWidth: '420px', marginBottom: '1rem', borderRadius: '12px', overflow: 'hidden' }} />
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeScan(manualCode, 'manual');
            }}
            style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', maxWidth: '520px' }}
          >
            <input
              type="text"
              placeholder="Enter or USB-scan pass code (e.g. TP-7K9M2P4X8)"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              style={{
                flex: 1,
                minWidth: '220px',
                minHeight: '44px',
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid var(--border-color, #cbd5e1)',
                background: 'var(--input-bg, #ffffff)',
                color: 'var(--text-main, #0f172a)',
                fontFamily: 'monospace',
                fontWeight: 700
              }}
            />
            <button
              type="submit"
              disabled={scanning || !manualCode.trim()}
              style={{
                minHeight: '44px',
                padding: '0.55rem 1.25rem',
                borderRadius: '10px',
                border: 'none',
                background: '#0284c7',
                color: '#ffffff',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              {scanning ? 'Verifying...' : 'Verify & Redeem'}
            </button>
          </form>

          {scanResult && (
            <div
              role="alert"
              style={{
                marginTop: '1.1rem',
                padding: '1rem 1.15rem',
                borderRadius: '12px',
                background: scanResult.valid
                  ? 'rgba(16, 185, 129, 0.14)'
                  : scanResult.status === 'SELECT_PASS'
                  ? 'rgba(14, 165, 233, 0.12)'
                  : scanResult.status === 'ALREADY_SCANNED'
                  ? 'rgba(245, 158, 11, 0.14)'
                  : 'rgba(239, 68, 68, 0.14)',
                border: `2px solid ${
                  scanResult.valid
                    ? '#10b981'
                    : scanResult.status === 'SELECT_PASS'
                    ? '#0ea5e9'
                    : scanResult.status === 'ALREADY_SCANNED'
                    ? '#f59e0b'
                    : '#ef4444'
                }`,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '1.05rem',
                  fontWeight: 900,
                  color: scanResult.valid
                    ? '#059669'
                    : scanResult.status === 'SELECT_PASS'
                    ? '#0284c7'
                    : scanResult.status === 'ALREADY_SCANNED'
                    ? '#b45309'
                    : '#dc2626'
                }}
              >
                {scanResult.valid ? (
                  <CheckCircle2 size={22} />
                ) : scanResult.status === 'SELECT_PASS' ? (
                  <Ticket size={22} />
                ) : scanResult.status === 'ALREADY_SCANNED' ? (
                  <AlertTriangle size={22} />
                ) : (
                  <XCircle size={22} />
                )}
                <span>
                  {scanResult.status === 'ALREADY_SCANNED'
                    ? `ALREADY SCANNED — ${scanResult.message}`
                    : `${scanResult.status} — ${scanResult.message}`}
                </span>
              </div>

              {scanResult.lastScannedFormatted && (
                <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#92400e', background: 'rgba(251, 191, 36, 0.2)', padding: '0.45rem 0.7rem', borderRadius: '8px' }}>
                  Last scan: {scanResult.lastScannedFormatted}
                  {scanResult.pass?.passName ? ` • ${scanResult.pass.passName} (${scanResult.pass.passType})` : ''}
                </div>
              )}

              {(scanResult.participant || scanResult.pass) && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-main, #0f172a)' }}>
                  <strong>{scanResult.participant?.holderName || scanResult.pass?.holderName}</strong>
                  {(scanResult.participant?.teamName || scanResult.pass?.teamName) ? ` • ${scanResult.participant?.teamName || scanResult.pass?.teamName}` : ''}
                  {scanResult.pass ? ` • ${scanResult.pass.passName}` : ''}
                  {' • Code: '}
                  <code>{scanResult.participant?.universalCode || scanResult.pass?.passCode}</code>
                </div>
              )}

              {Array.isArray(scanResult.passes) && scanResult.passes.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.25rem' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase' }}>
                    Participant Passes ({scanResult.passes.length})
                  </div>
                  {scanResult.passes.map((p) => {
                    const isEligible = p.status === 'VALID';
                    return (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                          padding: '0.55rem 0.75rem',
                          borderRadius: '10px',
                          background: 'rgba(255, 255, 255, 0.75)',
                          border: '1px solid rgba(148, 163, 184, 0.35)'
                        }}
                      >
                        <div style={{ minWidth: '180px', flex: '1 1 180px' }}>
                          <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>
                            {p.passName} <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>({p.mealCategory || p.passType})</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                            Status: <strong>{p.status}</strong>
                            {p.lastScannedFormatted ? ` • Last scan: ${p.lastScannedFormatted}` : ''}
                            {p.renewalLabel ? ` • ${p.renewalLabel}` : ''}
                          </div>
                        </div>
                        {isEligible && (
                          <button
                            type="button"
                            disabled={scanning}
                            onClick={() => executeScan(scanResult.participant?.universalCode || lastScannedCode, 'manual', p.templateId)}
                            style={{
                              minHeight: '40px',
                              padding: '0.45rem 0.9rem',
                              borderRadius: '8px',
                              border: 'none',
                              background: '#059669',
                              color: '#ffffff',
                              fontWeight: 800,
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              flexShrink: 0
                            }}
                          >
                            Redeem
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: SCAN HISTORY */}
      {subTab === 'history' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Scan History ({scans.length})</h3>
            <button type="button" onClick={fetchScans} style={{ background: '#ffffff', border: '1px solid #cbd5e1', color: '#0f172a', padding: '0.35rem 0.7rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}>
              Refresh
            </button>
          </div>
          {scans.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>No scan attempts recorded yet.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(148,163,184,0.2)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.5rem' }}>Time</th>
                    <th style={{ padding: '0.5rem' }}>Pass Code</th>
                    <th style={{ padding: '0.5rem' }}>Holder / Pass</th>
                    <th style={{ padding: '0.5rem' }}>Result</th>
                    <th style={{ padding: '0.5rem' }}>Scanner</th>
                    <th style={{ padding: '0.5rem' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {scans.map((s) => {
                    const b = STATUS_BADGE[s.scanResult] || STATUS_BADGE.INVALID;
                    return (
                      <tr key={s.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                        <td style={{ padding: '0.5rem', whiteSpace: 'nowrap' }}>{new Date(s.scannedAt).toLocaleString()}</td>
                        <td style={{ padding: '0.5rem', fontFamily: 'monospace', fontWeight: 700 }}>{s.passCode}</td>
                        <td style={{ padding: '0.5rem' }}>{s.holderName || '—'} {s.passName ? `(${s.passName})` : ''}</td>
                        <td style={{ padding: '0.5rem' }}>
                          <span style={{ padding: '2px 8px', borderRadius: '9999px', fontSize: '0.72rem', fontWeight: 800, background: b.bg, color: b.color }}>
                            {s.scanResult}
                          </span>
                        </td>
                        <td style={{ padding: '0.5rem' }}>{s.scannerName} ({s.scannerRole})</td>
                        <td style={{ padding: '0.5rem', color: 'var(--text-muted)' }}>{s.reason}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: AUTHORIZED SCANNERS */}
      {subTab === 'scanners' && (
        <div style={cardStyle}>
          <h3 style={{ margin: '0 0 0.5rem', fontSize: '1rem', fontWeight: 800 }}>Authorized Gate Scanners</h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            As the tournament creator, you can always scan passes. Add trusted staff by phone or email to allow them to validate passes.
          </p>
          <form onSubmit={handleAddScanner} style={{ display: 'flex', gap: '0.5rem', maxWidth: '480px', marginBottom: '1rem' }}>
            <input
              type="text"
              placeholder="User phone number or email..."
              value={newScannerIdentifier}
              onChange={(e) => setNewScannerIdentifier(e.target.value)}
              style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--input-bg, #ffffff)', color: 'var(--text-main, #0f172a)' }}
            />
            <button type="submit" style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              <UserPlus size={14} style={{ display: 'inline', marginRight: '4px' }} /> Add
            </button>
          </form>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {scanners.map((sc) => (
              <div key={sc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.85rem', borderRadius: '8px', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{sc.full_name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{sc.phone || sc.email}</div>
                </div>
                <button type="button" onClick={() => handleRemoveScanner(sc.user_id)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 5: RENEWAL SETTINGS (CREATOR + SUPER ADMIN) */}
      {subTab === 'policy' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={cardStyle}>
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem', fontWeight: 800 }}>
              Tournament Renewal Schedule &amp; Timezone
            </h3>
            <p style={{ margin: '0 0 1rem', fontSize: '0.83rem', color: 'var(--text-muted, #64748b)' }}>
              Universal participant barcodes stay permanent for the entire tournament. Only pass redemption eligibility renews automatically based on these settings.
            </p>
            {policy && !policy.allowCreatorRenewalConfig && !isSuperAdmin ? (
              <div style={{ padding: '0.85rem', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.14)', border: '1px solid rgba(245, 158, 11, 0.4)', fontSize: '0.85rem', fontWeight: 600 }}>
                Renewal configuration is currently locked by Super Admin ({policy.defaultRenewalMode} at {policy.defaultRenewalTime}, {policy.defaultTimezone}).
              </div>
            ) : (
              <form onSubmit={handleSaveTournamentPolicy} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Default Renewal Mode</label>
                    <select
                      value={policyForm.defaultRenewalMode}
                      onChange={(e) => setPolicyForm((prev) => ({ ...prev, defaultRenewalMode: e.target.value }))}
                      style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--input-bg, #ffffff)', color: 'var(--text-main, #0f172a)' }}
                    >
                      {(isSuperAdmin || policy?.allowDaily !== false) && <option value="DAILY">Daily Automatic Renewal</option>}
                      {(isSuperAdmin || policy?.allowCustomInterval !== false) && <option value="CUSTOM_INTERVAL">Custom Interval (Hours)</option>}
                      {(isSuperAdmin || policy?.allowNoRenewal !== false) && <option value="NONE">No Renewal (One-Time Lifetime)</option>}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Daily Renewal Time</label>
                    <input
                      type="time"
                      value={policyForm.defaultRenewalTime}
                      onChange={(e) => setPolicyForm((prev) => ({ ...prev, defaultRenewalTime: e.target.value }))}
                      style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--input-bg, #ffffff)', color: 'var(--text-main, #0f172a)' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Tournament Timezone</label>
                    <select
                      value={policyForm.defaultTimezone}
                      onChange={(e) => setPolicyForm((prev) => ({ ...prev, defaultTimezone: e.target.value }))}
                      style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--input-bg, #ffffff)', color: 'var(--text-main, #0f172a)' }}
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="UTC">UTC</option>
                      <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                      <option value="Europe/London">Europe/London</option>
                      <option value="America/New_York">America/New_York</option>
                    </select>
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={policyForm.applyToExistingTemplates}
                    onChange={(e) => setPolicyForm((prev) => ({ ...prev, applyToExistingTemplates: e.target.checked }))}
                    style={{ accentColor: '#059669', width: '16px', height: '16px' }}
                  />
                  <span>Apply these renewal settings to all existing pass templates in this tournament</span>
                </label>
                <div>
                  <button
                    type="submit"
                    disabled={savingPolicy}
                    style={{ padding: '0.55rem 1.25rem', borderRadius: '10px', border: 'none', background: '#059669', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}
                  >
                    {savingPolicy ? 'Saving...' : 'Save Tournament Renewal Settings'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {isSuperAdmin && (
            <div style={cardStyle}>
              <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem', fontWeight: 800, color: '#d97706' }}>
                Super Admin Global Renewal Policy
              </h3>
              <p style={{ margin: '0 0 1rem', fontSize: '0.83rem', color: 'var(--text-muted, #64748b)' }}>
                Control platform-wide renewal permissions and defaults for all tournament creators.
              </p>
              <form onSubmit={handleSaveGlobalPolicy} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.65rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={globalPolicyForm.allowCreatorRenewalConfig}
                      onChange={(e) => setGlobalPolicyForm((prev) => ({ ...prev, allowCreatorRenewalConfig: e.target.checked }))}
                      style={{ accentColor: '#d97706', width: '16px', height: '16px' }}
                    />
                    <span>Allow Tournament Creators to customize renewal</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={globalPolicyForm.allowDaily}
                      onChange={(e) => setGlobalPolicyForm((prev) => ({ ...prev, allowDaily: e.target.checked }))}
                      style={{ accentColor: '#d97706', width: '16px', height: '16px' }}
                    />
                    <span>Allow Daily Renewal</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={globalPolicyForm.allowCustomInterval}
                      onChange={(e) => setGlobalPolicyForm((prev) => ({ ...prev, allowCustomInterval: e.target.checked }))}
                      style={{ accentColor: '#d97706', width: '16px', height: '16px' }}
                    />
                    <span>Allow Custom Interval (Hours)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={globalPolicyForm.allowNoRenewal}
                      onChange={(e) => setGlobalPolicyForm((prev) => ({ ...prev, allowNoRenewal: e.target.checked }))}
                      style={{ accentColor: '#d97706', width: '16px', height: '16px' }}
                    />
                    <span>Allow No Renewal (Lifetime)</span>
                  </label>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Min Interval (Hours)</label>
                    <input
                      type="number"
                      min={1}
                      max={720}
                      value={globalPolicyForm.minIntervalHours}
                      onChange={(e) => setGlobalPolicyForm((prev) => ({ ...prev, minIntervalHours: Number(e.target.value) || 1 }))}
                      style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--input-bg, #ffffff)', color: 'var(--text-main, #0f172a)' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Global Default Mode</label>
                    <select
                      value={globalPolicyForm.defaultRenewalMode}
                      onChange={(e) => setGlobalPolicyForm((prev) => ({ ...prev, defaultRenewalMode: e.target.value }))}
                      style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--input-bg, #ffffff)', color: 'var(--text-main, #0f172a)' }}
                    >
                      <option value="DAILY">DAILY</option>
                      <option value="CUSTOM_INTERVAL">CUSTOM_INTERVAL</option>
                      <option value="NONE">NONE</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Global Default Time</label>
                    <input
                      type="time"
                      value={globalPolicyForm.defaultRenewalTime}
                      onChange={(e) => setGlobalPolicyForm((prev) => ({ ...prev, defaultRenewalTime: e.target.value }))}
                      style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--input-bg, #ffffff)', color: 'var(--text-main, #0f172a)' }}
                    />
                  </div>
                </div>
                <div>
                  <button
                    type="submit"
                    disabled={savingPolicy}
                    style={{ padding: '0.55rem 1.25rem', borderRadius: '10px', border: 'none', background: '#d97706', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}
                  >
                    {savingPolicy ? 'Saving...' : 'Save Global Super Admin Policy'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT TEMPLATE MODAL */}
      {showTemplateModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1200, background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: showInlineDesigner ? '920px' : '600px', maxHeight: '90vh', overflowY: 'auto', background: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', boxShadow: '0 24px 48px rgba(15, 23, 42, 0.22)', padding: 'clamp(0.9rem, 3vw, 1.5rem)', color: '#0f172a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', paddingBottom: '0.85rem', borderBottom: '1px solid #e2e8f0' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  {editingTemplate ? 'Edit Pass Template' : 'Create New Pass'}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#475569' }}>
                  Configure custom category, validity dates, and custom time slot
                </p>
              </div>
              <button type="button" onClick={() => setShowTemplateModal(false)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '8px', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>Pass Type *</label>
                  <select
                    value={tplForm.passType}
                    onChange={(e) => {
                      const pt = e.target.value;
                      setTplForm((prev) => ({
                        ...prev,
                        passType: pt
                      }));
                    }}
                    style={{ width: '100%', minHeight: '42px', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: '0.9rem' }}
                  >
                    <option value="MEAL">Meal-Based Pass</option>
                    <option value="GENERAL_ENTRY">General Entry Pass</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>
                    Custom Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={tplForm.mealCategory}
                    onChange={(e) => setTplForm((prev) => ({ ...prev, mealCategory: e.target.value }))}
                    placeholder={tplForm.passType === 'MEAL' ? 'e.g. Breakfast, Lunch, High Tea' : 'e.g. VIP Entry, Player Entry, Media'}
                    style={{ width: '100%', minHeight: '42px', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>Pass Name *</label>
                <input
                  type="text"
                  required
                  value={tplForm.name}
                  onChange={(e) => setTplForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Player Meal & Entry Pass"
                  style={{ width: '100%', minHeight: '42px', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>Custom Message (Optional)</label>
                <input
                  type="text"
                  value={tplForm.description}
                  onChange={(e) => setTplForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="e.g. Present at Gate 2 • Valid for 1 meal only"
                  style={{ width: '100%', minHeight: '42px', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>Valid From *</label>
                  <input
                    type="date"
                    required
                    value={tplForm.validFrom}
                    onChange={(e) => setTplForm((prev) => ({ ...prev, validFrom: e.target.value }))}
                    style={{ width: '100%', minHeight: '42px', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem', colorScheme: 'light' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>Valid Until *</label>
                  <input
                    type="date"
                    required
                    value={tplForm.validUntil}
                    onChange={(e) => setTplForm((prev) => ({ ...prev, validUntil: e.target.value }))}
                    style={{ width: '100%', minHeight: '42px', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem', colorScheme: 'light' }}
                  />
                </div>
              </div>

              <div style={{ padding: '0.85rem', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#b45309', marginBottom: '0.55rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} /> Custom Time Range (Optional)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '4px', color: '#334155' }}>Start Time</label>
                    <input
                      type="time"
                      value={tplForm.slotStartTime}
                      onChange={(e) => setTplForm((prev) => ({ ...prev, slotStartTime: e.target.value }))}
                      style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem', colorScheme: 'light' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '4px', color: '#334155' }}>End Time</label>
                    <input
                      type="time"
                      value={tplForm.slotEndTime}
                      onChange={(e) => setTplForm((prev) => ({ ...prev, slotEndTime: e.target.value }))}
                      style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem', colorScheme: 'light' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ padding: '0.85rem', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#059669', marginBottom: '0.55rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <RefreshCw size={14} /> Automatic Barcode Renewal
                </div>
                {policy && !policy.allowCreatorRenewalConfig && !isSuperAdmin ? (
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    Renewal policy is locked by Super Admin ({policy.defaultRenewalMode} at {policy.defaultRenewalTime}, {policy.defaultTimezone}).
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '4px', color: '#334155' }}>Renewal Schedule</label>
                      <select
                        value={tplForm.renewalMode}
                        onChange={(e) => setTplForm((prev) => ({ ...prev, renewalMode: e.target.value }))}
                        style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.88rem' }}
                      >
                        {(isSuperAdmin || policy?.allowDaily !== false) && <option value="DAILY">Daily Automatic Renewal</option>}
                        {(isSuperAdmin || policy?.allowCustomInterval !== false) && <option value="CUSTOM_INTERVAL">Custom Interval (Hours)</option>}
                        {(isSuperAdmin || policy?.allowNoRenewal !== false) && <option value="NONE">No Renewal (One-Time Lifetime)</option>}
                      </select>
                    </div>
                    {tplForm.renewalMode === 'DAILY' && (
                      <div>
                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '4px', color: '#334155' }}>Daily Renewal Time</label>
                        <input
                          type="time"
                          value={tplForm.renewalTime}
                          onChange={(e) => setTplForm((prev) => ({ ...prev, renewalTime: e.target.value }))}
                          style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.88rem', colorScheme: 'light' }}
                        />
                      </div>
                    )}
                    {tplForm.renewalMode === 'CUSTOM_INTERVAL' && (
                      <div>
                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '4px', color: '#334155' }}>Interval (Hours)</label>
                        <input
                          type="number"
                          min={policy?.minIntervalHours || 1}
                          max={720}
                          value={tplForm.renewalIntervalHours}
                          onChange={(e) => setTplForm((prev) => ({ ...prev, renewalIntervalHours: Number(e.target.value) || 24 }))}
                          style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.88rem' }}
                        />
                      </div>
                    )}
                    <div style={{ gridColumn: tplForm.renewalMode === 'NONE' ? 'span 1' : '1 / -1' }}>
                      <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '4px', color: '#334155' }}>Tournament Timezone</label>
                      <select
                        value={tplForm.timezone}
                        onChange={(e) => setTplForm((prev) => ({ ...prev, timezone: e.target.value }))}
                        style={{ width: '100%', minHeight: '42px', padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.88rem' }}
                      >
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="UTC">UTC</option>
                        <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                        <option value="Europe/London">Europe/London</option>
                        <option value="America/New_York">America/New_York</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>
                  Custom Background Image (Auto-compressed &lt; 500 KB)
                </label>
                <div style={{ padding: '0.75rem', borderRadius: '10px', border: '1px dashed #cbd5e1', background: '#f8fafc' }}>
                  <input type="file" accept="image/*" onChange={handleImageUpload} style={{ fontSize: '0.84rem', color: '#0f172a', width: '100%' }} />
                </div>
                {compressInfo && <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '4px' }}>{compressInfo}</div>}
                {tplForm.backgroundImage && (
                  <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img src={tplForm.backgroundImage} alt="Pass background preview" style={{ width: '90px', height: '54px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                    <button
                      type="button"
                      onClick={() => setTplForm((prev) => ({ ...prev, backgroundImage: '', removeBackground: true }))}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer' }}
                    >
                      Remove image
                    </button>
                  </div>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#0f172a', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={tplForm.autoAssignParticipants}
                  onChange={(e) => setTplForm((prev) => ({ ...prev, autoAssignParticipants: e.target.checked }))}
                  style={{ accentColor: '#059669', width: '16px', height: '16px' }}
                />
                <span>Automatically assign to all tournament participants</span>
              </label>

              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowInlineDesigner((v) => !v)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#065f46', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  <Sliders size={14} /> {showInlineDesigner ? 'Hide Pass Preview & Layout Designer' : 'Customize Pass Layout & Preview (Barcode, Name, Phone, Sponsor)'}
                </button>
                {showInlineDesigner && (
                  <div style={{ marginTop: '0.9rem', padding: '1rem', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <PassDesignerEditor
                      layoutConfig={tplForm.layoutConfig}
                      onChangeLayout={(nextLayout) => setTplForm((prev) => ({ ...prev, layoutConfig: nextLayout }))}
                      templateData={tplForm}
                      tournamentName={tournament?.name || 'Tournament Pass'}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowTemplateModal(false)} style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontWeight: 600, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={tplSaving} style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}>
                  {tplSaving ? 'Saving...' : (editingTemplate ? 'Save Changes' : 'Create & Issue Passes')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN / SHARE BY PHONE MODAL */}
      {showAssignModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1200, background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '440px', background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 24px 48px rgba(15, 23, 42, 0.22)', padding: '1.35rem', color: '#0f172a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Assign / Share Pass by Phone</h3>
              <button type="button" onClick={() => setShowAssignModal(false)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAssignByPhone} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px', color: '#0f172a' }}>Select Pass *</label>
                <select
                  required
                  value={assignForm.templateId}
                  onChange={(e) => setAssignForm((prev) => ({ ...prev, templateId: e.target.value }))}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a' }}
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px', color: '#0f172a' }}>Participant Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. 9876543210"
                  value={assignForm.phone}
                  onChange={(e) => setAssignForm((prev) => ({ ...prev, phone: e.target.value }))}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px', color: '#0f172a' }}>Participant Name (auto-filled if registered)</label>
                <input
                  type="text"
                  placeholder="Optional if phone is registered"
                  value={assignForm.holderName}
                  onChange={(e) => setAssignForm((prev) => ({ ...prev, holderName: e.target.value }))}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" onClick={() => setShowAssignModal(false)} style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontWeight: 600, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={assigning} style={{ padding: '0.55rem 1.2rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}>
                  {assigning ? 'Assigning...' : 'Assign & Generate Pass'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PASS DESIGNER MODAL */}
      {designerTemplate && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1250, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '880px', maxHeight: '92vh', overflowY: 'auto', background: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', boxShadow: '0 24px 48px rgba(15, 23, 42, 0.25)', padding: 'clamp(0.9rem, 3vw, 1.5rem)', color: '#0f172a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.85rem', borderBottom: '1px solid #e2e8f0' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#0f172a' }}>
                  Pass Layout Designer &amp; Preview — {designerTemplate.name}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#475569' }}>
                  Drag barcode, participant name, phone number, or add sponsor/custom text anywhere on the pass
                </p>
              </div>
              <button type="button" onClick={() => setDesignerTemplate(null)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '8px', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <PassDesignerEditor
              layoutConfig={designerLayout}
              onChangeLayout={setDesignerLayout}
              templateData={designerTemplate}
              tournamentName={tournament?.name || 'Tournament Pass'}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem', paddingTop: '0.85rem', borderTop: '1px solid #e2e8f0' }}>
              <button type="button" onClick={() => setDesignerTemplate(null)} style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontWeight: 600, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="button" onClick={handleSaveDesignerLayout} disabled={savingLayout} style={{ padding: '0.55rem 1.3rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}>
                {savingLayout ? 'Saving...' : 'Save Pass Layout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PASS PREVIEW MODAL */}
      {previewPass && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1200, background: 'rgba(2, 6, 23, 0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '460px', position: 'relative' }}>
            <button
              type="button"
              onClick={() => setPreviewPass(null)}
              style={{ position: 'absolute', top: '-38px', right: 0, background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={18} />
            </button>
            <DigitalPassCard pass={previewPass} />
          </div>
        </div>
      )}
    </div>
  );
}

