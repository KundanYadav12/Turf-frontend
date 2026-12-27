'use client';
import React from 'react';
import {
  STAGE_TEMPLATES,
  getStageLabel,
  validateStages,
  formatStageSummary
} from '../../utils/tournamentStages';

const ADDABLE_STAGES = [
  { type: 'league', label: 'League' },
  { type: 'group', label: 'Group' },
  { type: 'knockout', label: 'Knockout round' },
  { type: 'round_of_16', label: 'Round of 16' },
  { type: 'quarter_final', label: 'Quarter final' },
  { type: 'semi_final', label: 'Semi final' },
  { type: 'third_place', label: 'Third place' },
  { type: 'final', label: 'Final' }
];

export function StageSummary({ stages = [], maxTeams = 16, validationErrors = [] }) {
  const summaryText = formatStageSummary(stages, maxTeams);
  return (
    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.35)', borderRadius: 10, padding: '10px 12px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#059669', marginBottom: 4 }}>Stage path</div>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{summaryText || 'No stages configured'}</div>
      </div>
      {validationErrors.length > 0 && (
        <div style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 10, padding: '10px 12px', color: '#dc2626', fontSize: 13, fontWeight: 600 }}>
          {validationErrors.map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}
    </div>
  );
}

export default function StageEditor({ stages = [], onChangeStages, maxTeams = 16, groupsCount = 2, isLocked = false }) {
  const { errors } = validateStages(stages, { maxTeams, numGroups: groupsCount });

  const updateStage = (idx, patch) => {
    if (isLocked) return;
    onChangeStages(stages.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const moveStage = (idx, dir) => {
    if (isLocked) return;
    const target = idx + dir;
    if (target < 0 || target >= stages.length) return;
    const next = [...stages];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onChangeStages(next);
  };

  const removeStage = (idx) => {
    if (isLocked || stages.length <= 1) return;
    onChangeStages(stages.filter((_, i) => i !== idx));
  };

  const addStage = (type) => {
    if (isLocked) return;
    const prev = stages[stages.length - 1];
    const entering = type === 'final' || type === 'third_place' ? 2 : Math.max(2, Number(prev?.teamsAdvancing) || 4);
    const advancing = type === 'final' || type === 'third_place' ? 1 : Math.max(2, Math.floor(entering / 2));
    onChangeStages([...stages, { type, teamsEntering: entering, teamsAdvancing: advancing, matchFormat: 1, seeding: 'cross' }]);
  };

  return (
    <div style={{ border: '1px solid rgba(148,163,184,0.25)', borderRadius: 12, padding: 16, marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Stages &amp; advancement</h3>
          <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
            {isLocked ? 'Read-only: tournament has already started.' : 'Configure progression from first stage to the final.'}
          </p>
        </div>
      </div>

      {!isLocked && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {Object.values(STAGE_TEMPLATES).map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onChangeStages(tpl.build(maxTeams))}
              style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid rgba(16,185,129,0.4)', background: 'rgba(16,185,129,0.1)', color: '#059669', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {stages.map((st, idx) => {
          const isFinalOrThird = st.type === 'final' || st.type === 'third_place';
          return (
            <div key={`${st.type}-${idx}`} style={{ border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, padding: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
              <div style={{ fontWeight: 700, minWidth: 140 }}>{idx + 1}. {getStageLabel(st.type)}</div>
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                Teams in stage:
                <input
                  type="number"
                  min={2}
                  max={64}
                  disabled={isLocked}
                  value={st.teamsEntering}
                  onChange={(e) => updateStage(idx, { teamsEntering: parseInt(e.target.value, 10) || 2 })}
                  style={{ width: 64, padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                />
              </label>
              {!isFinalOrThird && (
                <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Advancing:
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, Number(st.teamsEntering) - 1)}
                    disabled={isLocked}
                    value={st.teamsAdvancing}
                    onChange={(e) => updateStage(idx, { teamsAdvancing: parseInt(e.target.value, 10) || 1 })}
                    style={{ width: 64, padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                  />
                </label>
              )}
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                Format:
                <select
                  disabled={isLocked}
                  value={st.matchFormat || 1}
                  onChange={(e) => updateStage(idx, { matchFormat: parseInt(e.target.value, 10) })}
                  style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                >
                  <option value={1}>Best of 1</option>
                  <option value={3}>Best of 3</option>
                </select>
              </label>
              {!isLocked && (
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                  <button type="button" onClick={() => moveStage(idx, -1)} disabled={idx === 0} style={{ padding: '4px 8px', cursor: 'pointer' }}>Up</button>
                  <button type="button" onClick={() => moveStage(idx, 1)} disabled={idx === stages.length - 1} style={{ padding: '4px 8px', cursor: 'pointer' }}>Down</button>
                  <button type="button" onClick={() => removeStage(idx)} disabled={stages.length <= 1} style={{ padding: '4px 8px', color: '#dc2626', cursor: 'pointer' }}>Remove</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!isLocked && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {ADDABLE_STAGES.map((opt) => (
            <button
              key={opt.type}
              type="button"
              onClick={() => addStage(opt.type)}
              style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12, cursor: 'pointer', background: 'transparent' }}
            >
              + {opt.label}
            </button>
          ))}
        </div>
      )}

      <StageSummary stages={stages} maxTeams={maxTeams} validationErrors={errors} />
    </div>
  );
}

