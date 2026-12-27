'use client';
import React, { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, Eye, EyeOff, RotateCcw, Move, Type, Barcode } from 'lucide-react';
import ScannableBarcode from './ScannableBarcode';

export const PASS_CANVAS_W = 600;
export const PASS_CANVAS_H = 840;

export function getDefaultPassElements(passName = 'Player Meal Pass', category = 'LUNCH') {
  return [
    { id: 'el_tournament', type: 'text', field: 'tournament_name', label: 'Tournament Name', text: '', x: 30, y: 36, width: 540, height: 40, fontSize: 22, fontColor: '#ffffff', textAlign: 'center', isVisible: true },
    { id: 'el_category', type: 'text', field: 'category_name', label: 'Pass & Category', text: '', x: 30, y: 84, width: 540, height: 44, fontSize: 26, fontColor: '#fbbf24', textAlign: 'center', isVisible: true },
    { id: 'el_holder', type: 'text', field: 'holder_name', label: 'Participant Name', text: '', x: 30, y: 170, width: 540, height: 42, fontSize: 24, fontColor: '#ffffff', textAlign: 'center', isVisible: true },
    { id: 'el_phone', type: 'text', field: 'holder_phone', label: 'Phone Number', text: '', x: 30, y: 218, width: 540, height: 32, fontSize: 16, fontColor: '#e2e8f0', textAlign: 'center', isVisible: true },
    { id: 'el_validity', type: 'text', field: 'validity', label: 'Validity & Time Slot', text: '', x: 30, y: 268, width: 540, height: 48, fontSize: 15, fontColor: '#a7f3d0', textAlign: 'center', isVisible: true },
    { id: 'el_message', type: 'text', field: 'custom_message', label: 'Custom Message', text: '', x: 30, y: 330, width: 540, height: 40, fontSize: 15, fontColor: '#f8fafc', textAlign: 'center', isVisible: true },
    { id: 'el_barcode', type: 'barcode', field: 'barcode', label: 'Barcode / QR Code', barcodeType: 'CODE128', x: 75, y: 400, width: 450, height: 130, isVisible: true },
    { id: 'el_code', type: 'text', field: 'pass_code', label: 'Unique Pass Code', text: '', x: 30, y: 545, width: 540, height: 34, fontSize: 18, fontColor: '#38bdf8', textAlign: 'center', isVisible: true },
    { id: 'el_sponsor', type: 'text', field: 'sponsor', label: 'Sponsor / Custom Note', text: 'Powered by ScoreAvenue', x: 30, y: 760, width: 540, height: 36, fontSize: 15, fontColor: '#fde68a', textAlign: 'center', isVisible: true }
  ];
}

export default function PassDesignerEditor({
  layoutConfig,
  onChangeLayout,
  templateData = {},
  tournamentName = 'Tournament Pass'
}) {
  const elements = Array.isArray(layoutConfig?.elements) && layoutConfig.elements.length > 0
    ? layoutConfig.elements
    : getDefaultPassElements(templateData.name, templateData.mealCategory);

  const [selectedId, setSelectedId] = useState(elements[0]?.id || 'el_barcode');
  const canvasRef = useRef(null);
  const draggingRef = useRef(null);

  const [SCALE, setSCALE] = useState(0.54); // 600*0.54 = 324px wide (or 0.43 on narrow mobile)
  useEffect(() => {
    const updateScale = () => {
      if (typeof window !== 'undefined') {
        setSCALE(window.innerWidth < 480 ? 0.43 : 0.54);
      }
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const darkOverlay = Boolean(layoutConfig?.darkOverlay);
  const barcodeType = layoutConfig?.barcodeType || 'CODE128';

  const updateElements = (updater, extraConfig = {}) => {
    const next = typeof updater === 'function' ? updater(elements) : updater;
    onChangeLayout({
      canvasWidth: PASS_CANVAS_W,
      canvasHeight: PASS_CANVAS_H,
      darkOverlay,
      barcodeType,
      ...extraConfig,
      elements: next
    });
  };

  const selectedEl = elements.find((e) => e.id === selectedId) || null;

  const startDrag = (el, clientX, clientY) => {
    if (!canvasRef.current) return;
    setSelectedId(el.id);
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = (clientX - rect.left) / SCALE;
    const cy = (clientY - rect.top) / SCALE;
    draggingRef.current = {
      id: el.id,
      offsetX: cx - el.x,
      offsetY: cy - el.y
    };
  };

  const onPointerMove = (e) => {
    if (!draggingRef.current || !canvasRef.current) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = (clientX - rect.left) / SCALE;
    const cy = (clientY - rect.top) / SCALE;
    const { id, offsetX, offsetY } = draggingRef.current;

    const newX = Math.round(Math.max(0, Math.min(PASS_CANVAS_W - 80, cx - offsetX)));
    const newY = Math.round(Math.max(0, Math.min(PASS_CANVAS_H - 30, cy - offsetY)));

    updateElements((prev) => prev.map((el) => (el.id === id ? { ...el, x: newX, y: newY } : el)));
  };

  const stopDrag = () => {
    draggingRef.current = null;
  };

  const updateSelected = (patch) => {
    if (!selectedId) return;
    updateElements((prev) => prev.map((el) => (el.id === selectedId ? { ...el, ...patch } : el)));
  };

  const addCustomField = () => {
    const id = `el_custom_${Date.now()}`;
    const newEl = {
      id,
      type: 'text',
      field: 'custom',
      label: 'Custom / Sponsor Text',
      text: 'Sponsor Name',
      x: 40,
      y: 660,
      width: 520,
      height: 36,
      fontSize: 18,
      fontColor: '#ffffff',
      textAlign: 'center',
      isVisible: true
    };
    updateElements((prev) => [...prev, newEl]);
    setSelectedId(id);
  };

  const removeSelected = () => {
    if (!selectedEl) return;
    updateElements((prev) => prev.filter((e) => e.id !== selectedEl.id));
    setSelectedId(null);
  };

  const resolvePreviewText = (el) => {
    switch (el.field) {
      case 'tournament_name':
        return tournamentName || 'Tournament Name';
      case 'category_name':
        return `${templateData.name || 'Pass Name'}${templateData.mealCategory ? ` • ${templateData.mealCategory}` : ''}`;
      case 'holder_name':
        return 'Rahul Sharma';
      case 'holder_phone':
        return '+91 98765 43210';
      case 'validity': {
        const dates = `${templateData.validFrom || '2026-02-27'} to ${templateData.validUntil || '2026-02-27'}`;
        const slot = templateData.slotStartTime && templateData.slotEndTime
          ? `${templateData.slotStartTime} – ${templateData.slotEndTime}`
          : 'All Day Access';
        return `${dates} | ${slot}`;
      }
      case 'pass_code':
        return 'TP-7K9M2P4X8';
      case 'custom_message':
        return el.text || templateData.description || '';
      default:
        return el.text || el.label || 'Custom Text';
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '1.25rem', alignItems: 'start' }}>
      {/* LEFT: INTERACTIVE DRAG-AND-DROP CANVAS */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.65rem' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Move size={14} color="#059669" /> Drag any element to customize its position
        </div>

        <div
          ref={canvasRef}
          onMouseMove={onPointerMove}
          onMouseUp={stopDrag}
          onMouseLeave={stopDrag}
          onTouchMove={onPointerMove}
          onTouchEnd={stopDrag}
          style={{
            position: 'relative',
            width: `${PASS_CANVAS_W * SCALE}px`,
            height: `${PASS_CANVAS_H * SCALE}px`,
            borderRadius: '16px',
            overflow: 'hidden',
            border: '2px solid #cbd5e1',
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.16)',
            background: templateData.backgroundImage
              ? (darkOverlay
                  ? `linear-gradient(180deg, rgba(2, 6, 23, 0.55) 0%, rgba(2, 6, 23, 0.78) 100%), url(${templateData.backgroundImage}) center/cover no-repeat`
                  : `url(${templateData.backgroundImage}) center/cover no-repeat`)
              : `linear-gradient(145deg, ${templateData.accentColor || '#059669'} 0%, #0f172a 100%)`,
            userSelect: 'none'
          }}
        >
          {elements.filter((el) => el.isVisible !== false).map((el) => {
            const isSelected = el.id === selectedId;
            return (
              <div
                key={el.id}
                onMouseDown={(e) => startDrag(el, e.clientX, e.clientY)}
                onTouchStart={(e) => {
                  if (e.touches[0]) startDrag(el, e.touches[0].clientX, e.touches[0].clientY);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(el.id);
                }}
                style={{
                  position: 'absolute',
                  left: `${el.x * SCALE}px`,
                  top: `${el.y * SCALE}px`,
                  width: `${(el.width || 300) * SCALE}px`,
                  minHeight: `${(el.height || 32) * SCALE}px`,
                  cursor: 'grab',
                  border: isSelected ? '2px dashed #fbbf24' : '1px dashed rgba(255,255,255,0.22)',
                  borderRadius: '6px',
                  background: isSelected ? 'rgba(251, 191, 36, 0.14)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent:
                    el.textAlign === 'left' ? 'flex-start' : el.textAlign === 'right' ? 'flex-end' : 'center',
                  padding: '2px 4px',
                  boxSizing: 'border-box'
                }}
              >
                {el.type === 'barcode' ? (
                  <div style={{ pointerEvents: 'none', width: '100%', display: 'flex', justifyContent: 'center' }}>
                    <ScannableBarcode value="TP-7K9M2P4X8" type={el.barcodeType || barcodeType} size="sm" showText={false} />
                  </div>
                ) : (
                  <span
                    style={{
                      fontSize: `${Math.max(9, (el.fontSize || 16) * SCALE)}px`,
                      fontWeight: 700,
                      color: el.fontColor || '#ffffff',
                      textAlign: el.textAlign || 'center',
                      lineHeight: 1.2,
                      width: '100%',
                      wordBreak: 'break-word'
                    }}
                  >
                    {resolvePreviewText(el)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT: LAYERS & INSPECTOR */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>Pass Elements</span>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={addCustomField}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '0.35rem 0.65rem', borderRadius: '8px', border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#065f46', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <Plus size={13} /> Add Sponsor / Custom Text
            </button>
            <button
              type="button"
              onClick={() => {
                const def = getDefaultPassElements(templateData.name, templateData.mealCategory);
                updateElements(def);
                setSelectedId(def[0].id);
              }}
              title="Reset layout to default"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '0.35rem 0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#334155', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        </div>

        {/* Background Dark Shadow Toggle (OFF by default) */}
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.55rem 0.75rem',
            borderRadius: '10px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: '#0f172a',
            cursor: 'pointer'
          }}
        >
          <input
            type="checkbox"
            checked={darkOverlay}
            onChange={(e) => updateElements(elements, { darkOverlay: e.target.checked })}
            style={{ accentColor: '#059669', width: '15px', height: '15px' }}
          />
          <span>Add dark shadow overlay on background image</span>
        </label>

        {/* Element Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {elements.map((el) => {
            const active = el.id === selectedId;
            return (
              <button
                key={el.id}
                type="button"
                onClick={() => setSelectedId(el.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '0.35rem 0.6rem',
                  borderRadius: '8px',
                  border: active ? '2px solid #059669' : '1px solid #cbd5e1',
                  background: active ? '#ecfdf5' : '#ffffff',
                  color: active ? '#065f46' : (el.isVisible === false ? '#94a3b8' : '#334155'),
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: el.isVisible === false ? 'line-through' : 'none'
                }}
              >
                {el.type === 'barcode' ? <Barcode size={12} /> : <Type size={12} />}
                {el.label}
              </button>
            );
          })}
        </div>

        {/* Selected Element Properties */}
        {selectedEl && (
          <div style={{ padding: '0.9rem', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>{selectedEl.label}</strong>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  onClick={() => updateSelected({ isVisible: selectedEl.isVisible === false })}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '0.3rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  {selectedEl.isVisible === false ? <EyeOff size={13} /> : <Eye size={13} />}
                  {selectedEl.isVisible === false ? 'Hidden' : 'Visible'}
                </button>
                {(selectedEl.field === 'custom' || selectedEl.field === 'sponsor') && (
                  <button
                    type="button"
                    onClick={removeSelected}
                    style={{ display: 'inline-flex', alignItems: 'center', padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>

            {(selectedEl.field === 'custom' || selectedEl.field === 'sponsor' || selectedEl.field === 'custom_message') && (
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  {selectedEl.field === 'custom_message' ? 'Custom Message' : 'Sponsor / Custom Text'}
                </label>
                <input
                  type="text"
                  value={selectedEl.text || ''}
                  onChange={(e) => updateSelected({ text: e.target.value })}
                  placeholder={selectedEl.field === 'custom_message' ? 'Enter a custom message for participants...' : 'Enter sponsor or custom text...'}
                  style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.84rem' }}
                />
              </div>
            )}

            {selectedEl.type === 'barcode' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Scannable Format
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {[
                    { key: 'CODE128', label: 'Code 128 Barcode' },
                    { key: 'QR', label: 'QR Code' }
                  ].map((opt) => {
                    const active = (selectedEl.barcodeType || barcodeType) === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          const updated = elements.map((el) => (el.id === selectedEl.id ? { ...el, barcodeType: opt.key } : el));
                          updateElements(updated, { barcodeType: opt.key });
                        }}
                        style={{
                          flex: 1,
                          padding: '0.42rem 0.6rem',
                          borderRadius: '8px',
                          border: active ? '2px solid #059669' : '1px solid #cbd5e1',
                          background: active ? '#ecfdf5' : '#ffffff',
                          color: active ? '#065f46' : '#334155',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>X Position</label>
                <input
                  type="number"
                  value={selectedEl.x}
                  onChange={(e) => updateSelected({ x: Math.max(0, Math.min(PASS_CANVAS_W - 40, parseInt(e.target.value, 10) || 0)) })}
                  style={{ width: '100%', padding: '0.38rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.82rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Y Position</label>
                <input
                  type="number"
                  value={selectedEl.y}
                  onChange={(e) => updateSelected({ y: Math.max(0, Math.min(PASS_CANVAS_H - 20, parseInt(e.target.value, 10) || 0)) })}
                  style={{ width: '100%', padding: '0.38rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.82rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Width</label>
                <input
                  type="number"
                  value={selectedEl.width || 300}
                  onChange={(e) => updateSelected({ width: Math.max(80, Math.min(PASS_CANVAS_W, parseInt(e.target.value, 10) || 200)) })}
                  style={{ width: '100%', padding: '0.38rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.82rem' }}
                />
              </div>
            </div>

            {selectedEl.type !== 'barcode' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', alignItems: 'end' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Font Size</label>
                  <input
                    type="number"
                    min={10}
                    max={48}
                    value={selectedEl.fontSize || 16}
                    onChange={(e) => updateSelected({ fontSize: Math.max(10, Math.min(48, parseInt(e.target.value, 10) || 16)) })}
                    style={{ width: '100%', padding: '0.38rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.82rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Text Color</label>
                  <input
                    type="color"
                    value={selectedEl.fontColor || '#ffffff'}
                    onChange={(e) => updateSelected({ fontColor: e.target.value })}
                    style={{ width: '100%', height: '32px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Align</label>
                  <select
                    value={selectedEl.textAlign || 'center'}
                    onChange={(e) => updateSelected({ textAlign: e.target.value })}
                    style={{ width: '100%', padding: '0.38rem 0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.82rem' }}
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

