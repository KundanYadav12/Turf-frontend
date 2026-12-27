'use client';
import React from 'react';
import { Zap, Lock, Info, AlertCircle } from 'lucide-react';
import PowerBallSummary from './PowerBallSummary';
import { validatePowerBallConfig } from '../../utils/powerBall';

const BALL_OPTIONS = [1, 2, 3, 4, 5, 6];
const PENALTY_CHIPS = [2, 5, 6];

export default function PowerBallSettings({
  value,
  onChange,
  oversPerInnings = 20,
  locked = false
}) {
  const cfg = value || {
    enabled: false,
    startOver: 1,
    endOver: oversPerInnings || 20,
    ballNumbers: [6],
    teamMultiplier: 2,
    wicketPenalty: 5,
    penaltyOnRunOut: true,
    floorAtZero: true
  };

  const validation = validatePowerBallConfig(cfg, { oversPerInnings });
  const errors = validation.errors || {};

  const updateField = (field, nextVal) => {
    if (locked) return;
    onChange({
      ...cfg,
      [field]: nextVal
    });
  };

  const toggleBallNumber = (ballNum) => {
    if (locked) return;
    const current = Array.isArray(cfg.ballNumbers) ? cfg.ballNumbers : [];
    const exists = current.includes(ballNum);
    const next = exists
      ? current.filter((b) => b !== ballNum)
      : [...current, ballNum].sort((a, b) => a - b);
    updateField('ballNumbers', next);
  };

  const handleToggleEnabled = () => {
    if (locked) return;
    onChange({
      ...cfg,
      enabled: !cfg.enabled
    });
  };

  const fieldLabelStyle = {
    display: 'block',
    fontSize: '0.8rem',
    fontWeight: 600,
    marginBottom: '0.35rem',
    color: 'var(--text-secondary, #cbd5e1)'
  };

  const inputStyle = {
    width: '100%',
    minHeight: '44px',
    padding: '0.55rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid rgba(148, 163, 184, 0.35)',
    background: 'var(--input-bg, rgba(15, 23, 42, 0.6))',
    color: 'var(--text-main, #f8fafc)',
    fontSize: '0.9rem'
  };

  return (
    <div
      style={{
        marginBottom: '1.5rem',
        background: 'rgba(245, 158, 11, 0.08)',
        padding: '1.25rem',
        borderRadius: '12px',
        border: '1px solid rgba(245, 158, 11, 0.35)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-main, #f8fafc)' }}>
            4. Cricket rules
          </h3>
        </div>
        {locked && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.3rem 0.7rem',
              borderRadius: '9999px',
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              color: '#f59e0b',
              fontSize: '0.78rem',
              fontWeight: 700
            }}
          >
            <Lock size={13} aria-hidden="true" />
            Locked after scoring starts.
          </span>
        )}
      </div>

      {/* Collapsed Option Card */}
      <div
        style={{
          borderRadius: '10px',
          border: cfg.enabled ? '1px solid rgba(245, 158, 11, 0.5)' : '1px solid rgba(16, 185, 129, 0.35)',
          background: cfg.enabled ? 'rgba(245, 158, 11, 0.14)' : 'rgba(16, 185, 129, 0.08)',
          padding: '0.9rem 1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                background: cfg.enabled ? '#d97706' : '#059669',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Zap size={17} aria-hidden="true" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main, #f8fafc)' }}>
                Bonus run (Power ball)
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted, #94a3b8)', marginTop: '2px' }}>
                Extra team runs and wicket penalties on selected balls
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={Boolean(cfg.enabled)}
            aria-label="Bonus run (Power ball)"
            disabled={locked}
            onClick={handleToggleEnabled}
            style={{
              width: '52px',
              height: '30px',
              borderRadius: '9999px',
              border: 'none',
              padding: '3px',
              cursor: locked ? 'not-allowed' : 'pointer',
              background: cfg.enabled ? '#d97706' : 'rgba(16, 185, 129, 0.32)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: cfg.enabled ? 'flex-end' : 'flex-start',
              transition: 'background 150ms ease',
              flexShrink: 0,
              opacity: locked ? 0.6 : 1
            }}
          >
            <span
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: '#ffffff',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
              }}
            />
          </button>
        </div>

        {/* Expanded Fields (rendered ONLY when switch is ON) */}
        {cfg.enabled && (
          <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(245, 158, 11, 0.25)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem' }}>
              <div>
                <label htmlFor="pb-start-over" style={fieldLabelStyle}>
                  Power ball starts from over *
                </label>
                <input
                  id="pb-start-over"
                  type="number"
                  min={1}
                  max={oversPerInnings}
                  disabled={locked}
                  value={cfg.startOver}
                  onChange={(e) => updateField('startOver', e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                  aria-invalid={Boolean(errors.startOver)}
                  aria-describedby={errors.startOver ? 'pb-start-over-err' : undefined}
                  style={inputStyle}
                />
                {errors.startOver && (
                  <p id="pb-start-over-err" role="alert" style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertCircle size={13} aria-hidden="true" /> {errors.startOver}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="pb-end-over" style={fieldLabelStyle}>
                  Power ball ends at over *
                </label>
                <input
                  id="pb-end-over"
                  type="number"
                  min={1}
                  max={oversPerInnings}
                  disabled={locked}
                  value={cfg.endOver}
                  onChange={(e) => updateField('endOver', e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                  aria-invalid={Boolean(errors.endOver)}
                  aria-describedby={errors.endOver ? 'pb-end-over-err' : undefined}
                  style={inputStyle}
                />
                {errors.endOver && (
                  <p id="pb-end-over-err" role="alert" style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertCircle size={13} aria-hidden="true" /> {errors.endOver}
                  </p>
                )}
              </div>

              <div>
                <label style={fieldLabelStyle}>Team run multiplier *</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minHeight: '44px' }}>
                  <button
                    type="button"
                    disabled={locked || Number(cfg.teamMultiplier) <= 2}
                    onClick={() => updateField('teamMultiplier', Math.max(2, (Number(cfg.teamMultiplier) || 2) - 1))}
                    aria-label="Decrease team run multiplier"
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '8px',
                      border: '1px solid rgba(217, 119, 6, 0.45)',
                      background: 'var(--bg-card-solid, #ffffff)',
                      color: 'var(--text-main, #0f172a)',
                      fontWeight: 800,
                      fontSize: '1.1rem',
                      cursor: locked ? 'not-allowed' : 'pointer'
                    }}
                  >
                    −
                  </button>
                  <div
                    style={{
                      flex: 1,
                      height: '44px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '8px',
                      border: '1px solid rgba(217, 119, 6, 0.5)',
                      background: 'rgba(245, 158, 11, 0.16)',
                      color: '#b45309',
                      fontWeight: 800,
                      fontSize: '1rem',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    {cfg.teamMultiplier}x
                  </div>
                  <button
                    type="button"
                    disabled={locked || Number(cfg.teamMultiplier) >= 6}
                    onClick={() => updateField('teamMultiplier', Math.min(6, (Number(cfg.teamMultiplier) || 2) + 1))}
                    aria-label="Increase team run multiplier"
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '8px',
                      border: '1px solid rgba(217, 119, 6, 0.45)',
                      background: 'var(--bg-card-solid, #ffffff)',
                      color: 'var(--text-main, #0f172a)',
                      fontWeight: 800,
                      fontSize: '1.1rem',
                      cursor: locked ? 'not-allowed' : 'pointer'
                    }}
                  >
                    +
                  </button>
                </div>
                {errors.teamMultiplier && (
                  <p role="alert" style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#f87171' }}>
                    {errors.teamMultiplier}
                  </p>
                )}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#92400e',
                background: 'rgba(245, 158, 11, 0.16)',
                border: '1px solid rgba(217, 119, 6, 0.3)',
                padding: '0.6rem 0.85rem',
                borderRadius: '8px'
              }}
            >
              <Info size={15} color="#b45309" aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>Batter gets the actual runs. Only the team gets the bonus.</span>
            </div>

            {/* Ball Number Multi-Select Chips */}
            <div>
              <label style={fieldLabelStyle}>
                Ball number in each over (legal balls only) *
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {BALL_OPTIONS.map((num) => {
                  const selected = Array.isArray(cfg.ballNumbers) && cfg.ballNumbers.includes(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={locked}
                      aria-pressed={selected}
                      aria-label={`Ball ${num}`}
                      onClick={() => toggleBallNumber(num)}
                      style={{
                        minWidth: '48px',
                        minHeight: '48px',
                        borderRadius: '10px',
                        border: selected ? '2px solid #b45309' : '1px solid rgba(217, 119, 6, 0.38)',
                        background: selected ? '#d97706' : 'var(--bg-card-solid, #ffffff)',
                        color: selected ? '#ffffff' : 'var(--text-main, #0f172a)',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        cursor: locked ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
              {errors.ballNumbers && (
                <p role="alert" style={{ margin: '6px 0 0', fontSize: '0.78rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={13} aria-hidden="true" /> {errors.ballNumbers}
                </p>
              )}
            </div>

            {/* Wicket Penalty */}
            <div>
              <label htmlFor="pb-wicket-penalty" style={fieldLabelStyle}>
                Wicket penalty (runs deducted from team, 0 for none) *
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                {PENALTY_CHIPS.map((pen) => {
                  const selected = Number(cfg.wicketPenalty) === pen;
                  return (
                    <button
                      key={pen}
                      type="button"
                      disabled={locked}
                      aria-pressed={selected}
                      onClick={() => updateField('wicketPenalty', pen)}
                      style={{
                        minWidth: '52px',
                        minHeight: '44px',
                        borderRadius: '8px',
                        border: selected ? '2px solid #b45309' : '1px solid rgba(217, 119, 6, 0.38)',
                        background: selected ? '#d97706' : 'var(--bg-card-solid, #ffffff)',
                        color: selected ? '#ffffff' : 'var(--text-main, #0f172a)',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        cursor: locked ? 'not-allowed' : 'pointer'
                      }}
                    >
                      −{pen}
                    </button>
                  );
                })}
                <input
                  id="pb-wicket-penalty"
                  type="number"
                  min={0}
                  disabled={locked}
                  value={cfg.wicketPenalty}
                  onChange={(e) => updateField('wicketPenalty', e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                  aria-label="Custom wicket penalty runs"
                  aria-invalid={Boolean(errors.wicketPenalty)}
                  style={{ ...inputStyle, width: '110px' }}
                />
              </div>
              {errors.wicketPenalty && (
                <p role="alert" style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={13} aria-hidden="true" /> {errors.wicketPenalty}
                </p>
              )}
            </div>

            {/* Two Boolean Switches */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(217, 119, 6, 0.35)',
                  background: 'var(--bg-card-solid, #ffffff)',
                  cursor: locked ? 'not-allowed' : 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: 'var(--text-main, #0f172a)'
                }}
              >
                <span>Also apply penalty on run-out</span>
                <input
                  type="checkbox"
                  disabled={locked}
                  checked={cfg.penaltyOnRunOut !== false}
                  onChange={(e) => updateField('penaltyOnRunOut', e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: '#d97706' }}
                />
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(217, 119, 6, 0.35)',
                  background: 'var(--bg-card-solid, #ffffff)',
                  cursor: locked ? 'not-allowed' : 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: 'var(--text-main, #0f172a)'
                }}
              >
                <span>Team score cannot go below 0</span>
                <input
                  type="checkbox"
                  disabled={locked}
                  checked={cfg.floorAtZero !== false}
                  onChange={(e) => updateField('floorAtZero', e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: '#d97706' }}
                />
              </label>
            </div>

            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #94a3b8)' }}>
              Note: Match overs are configured when starting each match. If a match has fewer overs than the end over, Power ball automatically clamps to the match over limit.
            </div>

            {/* Live Summary + Example Table */}
            <PowerBallSummary config={cfg} showExampleTable title="Live rule preview" />
          </div>
        )}
      </div>
    </div>
  );
}

