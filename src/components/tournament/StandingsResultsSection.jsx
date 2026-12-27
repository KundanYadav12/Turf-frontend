'use client';
import React, { useEffect, useRef, useState } from 'react';
import {
  Trophy, Award, Share2, Info, X, ChevronRight, CheckCircle, Radio, Clock, Table, Lock, MinusCircle, AlertTriangle
} from 'lucide-react';
import { computeTournamentProgress, getStageView } from '../../utils/tournamentStages';

const TONE_STYLES = {
  gold: { bg: '#fef3c7', border: '#f59e0b', text: '#92400e', icon: 'trophy' },
  silver: { bg: '#f1f5f9', border: '#94a3b8', text: '#334155', icon: 'award' },
  bronze: { bg: '#ffedd5', border: '#fb923c', text: '#9a3412', icon: 'award' },
  emerald: { bg: '#ecfdf5', border: '#10b981', text: '#065f46', icon: 'check' },
  qualified: { bg: '#ecfdf5', border: '#10b981', text: '#065f46', icon: 'check' },
  provisional: { bg: '#fffbeb', border: '#f59e0b', text: '#92400e', icon: 'clock' },
  blue: { bg: '#eff6ff', border: '#3b82f6', text: '#1e40af', icon: 'clock' },
  live: { bg: '#fee2e2', border: '#ef4444', text: '#991b1b', icon: 'live' },
  eliminated: { bg: '#f1f5f9', border: '#cbd5e1', text: '#475569', icon: 'eliminated' },
  neutral: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af', icon: 'clock' },
  amber: { bg: '#fffbeb', border: '#f59e0b', text: '#92400e', icon: 'clock' },
  slate: { bg: '#f8fafc', border: '#cbd5e1', text: '#334155', icon: 'clock' },
  muted: { bg: '#f1f5f9', border: '#cbd5e1', text: '#475569', icon: 'eliminated' }
};

function BadgeIcon({ icon, color }) {
  if (icon === 'live') {
    return <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#dc2626', display: 'inline-block' }} />;
  }
  if (icon === 'check') return <CheckCircle size={12} color={color} aria-hidden="true" />;
  if (icon === 'trophy') return <Trophy size={12} color={color} aria-hidden="true" />;
  if (icon === 'award' || icon === 'medal') return <Award size={12} color={color} aria-hidden="true" />;
  if (icon === 'eliminated' || icon === 'withdraw') return <MinusCircle size={12} color={color} aria-hidden="true" />;
  return <Clock size={12} color={color} aria-hidden="true" />;
}

export function StageStatusBadge({ badge, tone = 'slate', icon = null }) {
  if (!badge) return null;
  const s = TONE_STYLES[tone] || TONE_STYLES.slate;
  const resolvedIcon = icon || s.icon;
  return (
    <span
      role="status"
      aria-label={`Team status: ${badge}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: '0.75rem',
        fontWeight: 700,
        backgroundColor: s.bg,
        border: `1px solid ${s.border}`,
        color: s.text,
        whiteSpace: 'nowrap',
        maxWidth: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }}
    >
      <BadgeIcon icon={resolvedIcon} color={s.text} />
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{badge}</span>
    </span>
  );
}

export const TeamStatusBadge = StageStatusBadge;

export function StatusBanner({ bannerText, stages = [] }) {
  const pathItems = stages.map((s) => {
    if (s.state === 'completed') return `${s.label} ✓`;
    if (s.state === 'in_progress') return `${s.label} (live)`;
    return s.label;
  });

  return (
    <div
      style={{
        backgroundColor: '#ecfdf5',
        border: '1px solid #a7f3d0',
        borderRadius: 12,
        padding: '0.85rem 1.15rem',
        marginBottom: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: '#059669', display: 'inline-block' }} />
        <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#065f46' }}>
          {bannerText || 'Not started'}
        </span>
      </div>
      {pathItems.length > 0 && (
        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#047857', overflowX: 'auto', whiteSpace: 'nowrap' }}>
          {pathItems.join(' → ')}
        </div>
      )}
    </div>
  );
}

export function StageTab({ tab, active, onSelect }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      aria-label={tab.lockedReason ? `${tab.label} (${tab.lockedReason})` : tab.label}
      type="button"
      onClick={() => onSelect(tab.key)}
      style={{
        minHeight: 48,
        padding: '0.45rem 1rem',
        borderRadius: 999,
        border: `1px solid ${active ? '#059669' : '#cbd5e1'}`,
        backgroundColor: active ? '#059669' : tab.isLocked ? '#f8fafc' : '#ffffff',
        color: active ? '#ffffff' : tab.isLocked ? '#475569' : '#334155',
        fontSize: '0.875rem',
        fontWeight: 700,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem'
      }}
    >
      {tab.isLocked && <Lock size={13} aria-hidden="true" />}
      <span>{tab.label}</span>
      {tab.isLocked && tab.lockedReason && (
        <span style={{ fontSize: '0.75rem', fontWeight: 600, opacity: active ? 0.92 : 0.8 }}>
          • {tab.lockedReason}
        </span>
      )}
    </button>
  );
}

export function StageTabs({ tabs = [], activeKey, onSelect }) {
  if (!tabs.length) return null;
  return (
    <div
      role="tablist"
      aria-label="Tournament stages"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.5rem',
        marginBottom: '1.25rem'
      }}
    >
      {tabs.map((tab) => (
        <StageTab key={tab.key} tab={tab} active={tab.key === activeKey} onSelect={onSelect} />
      ))}
    </div>
  );
}

export function StageSummary({ title, headerSummary, advancingRuleText, hasLiveMatches, isConnected = true, lastUpdatedLabel = 'Updated just now' }) {
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 14,
        padding: '0.9rem 1.15rem',
        marginBottom: '1rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem'
      }}
    >
      <div>
        <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>{title}</h4>
        {headerSummary && (
          <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#059669', marginTop: '0.2rem' }}>{headerSummary}</div>
        )}
        {advancingRuleText && (
          <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.2rem' }}>{advancingRuleText}</div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 700, color: isConnected ? '#475569' : '#b45309' }}>
        {!isConnected ? (
          <span>Reconnecting…</span>
        ) : hasLiveMatches ? (
          <>
            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#dc2626', display: 'inline-block' }} />
            <span style={{ color: '#991b1b' }}>Live</span>
            <span>• {lastUpdatedLabel}</span>
          </>
        ) : (
          <span>{lastUpdatedLabel}</span>
        )}
      </div>
    </div>
  );
}

export function LockedStageNotice({ stageLabel, lockedMessage, decidedCount = 0, expectedCount = 0 }) {
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 16,
        padding: '2.25rem 1.5rem',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.6rem'
      }}
    >
      <div style={{ width: 48, height: 48, borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Lock size={22} color="#475569" aria-hidden="true" />
      </div>
      <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>{stageLabel}</h4>
      <p style={{ margin: 0, fontSize: '0.9rem', color: '#334155', maxWidth: 420 }}>{lockedMessage}</p>
      {expectedCount > 0 && (
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#059669', backgroundColor: '#ecfdf5', padding: '0.35rem 0.85rem', borderRadius: 999, border: '1px solid #a7f3d0' }}>
          {decidedCount} of {expectedCount} teams decided so far
        </span>
      )}
    </div>
  );
}

export function TieCard({ tie, stageLabel, onSelectMatch }) {
  const isLive = tie.status === 'LIVE';
  const isDone = tie.status === 'COMPLETED' || tie.status === 'BYE';
  const teamAName = tie.teamA?.teamName || tie.teamA?.name || tie.placeholderA || 'To be decided';
  const teamBName = tie.isBye ? 'Bye' : (tie.teamB?.teamName || tie.teamB?.name || tie.placeholderB || 'To be decided');
  const aWon = Boolean(tie.finished && tie.winner && tie.teamA && String(tie.winner.id || tie.winner.name) === String(tie.teamA.id || tie.teamA.name));
  const bWon = Boolean(tie.finished && tie.winner && tie.teamB && String(tie.winner.id || tie.winner.name) === String(tie.teamB.id || tie.teamB.name));

  return (
    <button
      type="button"
      onClick={() => onSelectMatch && tie.matchId && onSelectMatch({ id: tie.matchId })}
      style={{
        width: '100%',
        minHeight: 48,
        textAlign: 'left',
        backgroundColor: '#ffffff',
        border: `1px solid ${isLive ? '#fca5a5' : '#e2e8f0'}`,
        borderRadius: 14,
        padding: '0.9rem 1rem',
        cursor: tie.matchId ? 'pointer' : 'default',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '72%' }}>
          {stageLabel} • Match #{tie.matchNumber}
          {tie.scheduledLabel ? ` • ${tie.scheduledLabel}` : ''}
          {tie.venue ? ` • ${tie.venue}` : ''}
        </span>
        <StageStatusBadge
          badge={tie.statusLabel}
          tone={isLive ? 'live' : isDone ? 'qualified' : 'neutral'}
          icon={isLive ? 'live' : isDone ? 'check' : 'clock'}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0.5rem', borderRadius: 8, backgroundColor: aWon ? '#ecfdf5' : 'transparent' }}>
        <span style={{ fontSize: '0.92rem', fontWeight: aWon ? 800 : 600, color: aWon ? '#065f46' : '#0f172a' }}>{teamAName}</span>
        <span style={{ fontSize: '0.95rem', fontWeight: 800, color: aWon ? '#059669' : '#334155', fontVariantNumeric: 'tabular-nums' }}>
          {tie.scoreA !== null && tie.scoreA !== undefined ? tie.scoreA : '—'}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0.5rem', borderRadius: 8, backgroundColor: bWon ? '#ecfdf5' : 'transparent' }}>
        <span style={{ fontSize: '0.92rem', fontWeight: bWon ? 800 : 600, color: bWon ? '#065f46' : tie.isBye ? '#64748b' : '#0f172a' }}>{teamBName}</span>
        <span style={{ fontSize: '0.95rem', fontWeight: 800, color: bWon ? '#059669' : '#334155', fontVariantNumeric: 'tabular-nums' }}>
          {tie.isBye ? '—' : tie.scoreB !== null && tie.scoreB !== undefined ? tie.scoreB : '—'}
        </span>
      </div>

      {tie.decidingMethod && (
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857' }}>
          Decided by: {tie.decidingMethod}
        </div>
      )}
    </button>
  );
}

export function QualificationLine({ label, colSpan = 10 }) {
  if (!label) return null;
  return (
    <tr>
      <td
        colSpan={colSpan}
        style={{
          backgroundColor: '#ecfdf5',
          padding: '0.35rem 0.85rem',
          borderTop: '2px dashed #10b981',
          borderBottom: '1px solid #a7f3d0',
          fontSize: '0.75rem',
          fontWeight: 700,
          color: '#047857'
        }}
      >
        {label}
      </td>
    </tr>
  );
}

export function StageStandingsTable({ stageTable, onSelectTeam }) {
  if (!stageTable || !stageTable.rows || stageTable.rows.length === 0) return null;
  const { title = 'Stage stats', columns = [], rows = [], qualificationLineIndex = -1, qualificationLineText = null } = stageTable;

  return (
    <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1rem',
          backgroundColor: '#f8fafc',
          borderBottom: '1px solid #e2e8f0'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#059669' }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {title}
          </span>
        </div>
        <span className="stage-scroll-hint" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>
          Scroll stats →
        </span>
      </div>

      <style>{`
        @media (min-width: 768px) {
          .stage-scroll-hint { display: none !important; }
        }
      `}</style>

      <div style={{ overflowX: 'auto' }}>
        <table
          aria-label={title}
          style={{ width: '100%', borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}
        >
          <thead>
            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
              {columns.map((col) => {
                const isRank = col.key === 'rank';
                const isTeam = col.key === 'team';
                return (
                  <th
                    key={col.key}
                    scope="col"
                    style={{
                      padding: '0.6rem 0.55rem',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      color: col.key === 'won' ? '#059669' : col.key === 'lost' ? '#dc2626' : '#475569',
                      textAlign: col.align,
                      minWidth: col.width,
                      ...(isRank ? { position: 'sticky', left: 0, zIndex: 2, backgroundColor: '#f8fafc' } : {}),
                      ...(isTeam ? { position: 'sticky', left: 48, zIndex: 2, backgroundColor: '#f8fafc', boxShadow: '2px 0 4px rgba(15,23,42,0.04)' } : {})
                    }}
                  >
                    {col.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const isQual = row._tier === 0;
              const isElim = row._tier === 2 || row.isPlaceholder;
              const rowBg = isQual ? '#f0fdf4' : '#ffffff';
              const showQualLine = qualificationLineIndex > 0 && idx === qualificationLineIndex;

              return (
                <React.Fragment key={row.id || idx}>
                  {showQualLine && (
                    <QualificationLine label={qualificationLineText} colSpan={columns.length} />
                  )}
                  <tr
                    onClick={() => !row.isPlaceholder && onSelectTeam && onSelectTeam(row)}
                    style={{
                      minHeight: 48,
                      cursor: !row.isPlaceholder && onSelectTeam ? 'pointer' : 'default',
                      borderBottom: idx < rows.length - 1 ? '1px solid #f1f5f9' : 'none',
                      backgroundColor: rowBg
                    }}
                  >
                    {columns.map((col) => {
                      if (col.key === 'rank') {
                        return (
                          <td
                            key={col.key}
                            style={{
                              padding: '0.65rem 0.55rem',
                              fontWeight: 800,
                              fontSize: '0.875rem',
                              color: isQual ? '#059669' : isElim ? '#64748b' : '#334155',
                              position: 'sticky',
                              left: 0,
                              zIndex: 1,
                              backgroundColor: rowBg
                            }}
                          >
                            {row.rank === '–' ? '–' : `#${row.rank}`}
                          </td>
                        );
                      }
                      if (col.key === 'team') {
                        return (
                          <td
                            key={col.key}
                            style={{
                              padding: '0.65rem 0.55rem',
                              position: 'sticky',
                              left: 48,
                              zIndex: 1,
                              backgroundColor: rowBg,
                              boxShadow: '2px 0 4px rgba(15,23,42,0.04)'
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                              <span
                                style={{
                                  fontWeight: row.isPlaceholder ? 600 : 700,
                                  fontSize: '0.875rem',
                                  color: row.isPlaceholder || isElim ? '#64748b' : '#0f172a'
                                }}
                              >
                                {row.teamName}
                              </span>
                              {row.statusInfo?.badge && (
                                <StageStatusBadge
                                  badge={row.statusInfo.badge}
                                  tone={row.statusInfo.tone}
                                  icon={row.statusInfo.icon}
                                />
                              )}
                            </div>
                          </td>
                        );
                      }
                      const val = row[col.key];
                      const displayVal =
                        col.key === 'diff' && typeof val === 'number' && val > 0
                          ? `+${val}`
                          : col.key === 'nrr' && typeof val === 'number'
                          ? (val >= 0 ? `+${val.toFixed(2)}` : val.toFixed(2))
                          : val ?? '–';
                      return (
                        <td
                          key={col.key}
                          style={{
                            padding: '0.65rem 0.5rem',
                            textAlign: col.align,
                            fontSize: '0.875rem',
                            fontWeight: col.key === 'pts' || col.key === 'won' ? 800 : 600,
                            color:
                              col.key === 'won' || col.key === 'pts'
                                ? isElim ? '#64748b' : '#059669'
                                : col.key === 'lost'
                                ? isElim ? '#64748b' : '#dc2626'
                                : isElim
                                ? '#64748b'
                                : '#334155'
                          }}
                        >
                          {displayVal}
                        </td>
                      );
                    })}
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StageTieCards({ ties = [], thirdPlaceTies = [], stageLabel, onSelectMatch }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>Matches</h4>
      {ties.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem' }}>
          {ties.map((tie) => (
            <TieCard key={tie.tieKey} tie={tie} stageLabel={stageLabel} onSelectMatch={onSelectMatch} />
          ))}
        </div>
      ) : (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '1.75rem', borderRadius: 16 }}>
          <p style={{ margin: 0, fontWeight: 700, color: '#334155' }}>Matches for this stage will appear once scheduled.</p>
        </div>
      )}

      {thirdPlaceTies.length > 0 && (
        <div style={{ marginTop: '0.35rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <h5 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: '#0f172a' }}>Third place match</h5>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem' }}>
            {thirdPlaceTies.map((tie) => (
              <TieCard key={tie.tieKey} tie={tie} stageLabel="Third place" onSelectMatch={onSelectMatch} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StageTeamList({ teams = [], onSelectTeam }) {
  if (!teams.length) return null;
  return (
    <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
      <div style={{ padding: '0.85rem 1.15rem', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>Teams in this stage</h4>
      </div>
      <div>
        {teams.map((t, idx) => {
          const isElim = t.statusInfo?.tone === 'eliminated' || t.statusInfo?.tone === 'muted';
          return (
            <div
              key={t.id || idx}
              onClick={() => !t.isPlaceholder && onSelectTeam && onSelectTeam(t)}
              style={{
                minHeight: 48,
                padding: '0.75rem 1.15rem',
                borderBottom: idx < teams.length - 1 ? '1px solid #f1f5f9' : 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                cursor: !t.isPlaceholder && onSelectTeam ? 'pointer' : 'default'
              }}
            >
              <span style={{ fontSize: '0.9rem', fontWeight: t.isPlaceholder ? 600 : 700, color: t.isPlaceholder ? '#64748b' : isElim ? '#64748b' : '#0f172a' }}>
                {t.name}
              </span>
              {t.statusInfo?.badge && (
                <StageStatusBadge badge={t.statusInfo.badge} tone={t.statusInfo.tone} icon={t.statusInfo.icon} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PodiumCard({ tournamentName, podium = {}, finalStandings = [], teamStatusMap, onSelectTeam }) {
  const { champion, runnerUp, thirdPlace = [] } = podium;
  const thirdNames = thirdPlace.length > 0 ? thirdPlace.map((t) => t.name).join(' & ') : 'Result pending';

  const handleShare = () => {
    const text = `${tournamentName || 'Tournament'} Final Results\n1st: ${champion?.name || 'Result pending'}\n2nd: ${runnerUp?.name || 'Result pending'}\n3rd: ${thirdNames}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: tournamentName || 'Final results', text }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => alert('Results copied to clipboard')).catch(() => {});
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 16,
          padding: '1.25rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem' }}>
          <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Final results</h4>
          <button
            type="button"
            onClick={handleShare}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.9rem',
              borderRadius: 10,
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer'
            }}
          >
            <Share2 size={15} /> Share results
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
          <div style={{ backgroundColor: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 12, padding: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 800, color: '#92400e', textTransform: 'uppercase' }}>
              <Trophy size={15} /> Champion • 1st
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginTop: '0.35rem' }}>
              {champion?.name || 'Result pending'}
            </div>
          </div>

          <div style={{ backgroundColor: '#f1f5f9', border: '1px solid #94a3b8', borderRadius: 12, padding: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase' }}>
              <Award size={15} /> Runner-up • 2nd
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginTop: '0.35rem' }}>
              {runnerUp?.name || 'Result pending'}
            </div>
          </div>

          <div style={{ backgroundColor: '#ffedd5', border: '1px solid #fb923c', borderRadius: 12, padding: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 800, color: '#9a3412', textTransform: 'uppercase' }}>
              <Award size={15} /> Third place • 3rd
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginTop: '0.35rem' }}>
              {thirdNames}
            </div>
          </div>
        </div>
      </div>

      {finalStandings.length > 0 && (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 16,
            padding: '1.25rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>Final standings</h4>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Tap a team to view match history</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 680 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', fontSize: '0.75rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.6rem 0.5rem', textAlign: 'left' }}>Rank</th>
                  <th style={{ padding: '0.6rem 0.5rem', textAlign: 'left' }}>Team</th>
                  <th style={{ padding: '0.6rem 0.4rem', textAlign: 'center' }}>P</th>
                  <th style={{ padding: '0.6rem 0.4rem', textAlign: 'center', color: '#059669' }}>W</th>
                  <th style={{ padding: '0.6rem 0.4rem', textAlign: 'center', color: '#dc2626' }}>L</th>
                  <th style={{ padding: '0.6rem 0.4rem', textAlign: 'center' }}>PF</th>
                  <th style={{ padding: '0.6rem 0.4rem', textAlign: 'center' }}>PA</th>
                  <th style={{ padding: '0.6rem 0.4rem', textAlign: 'center' }}>Diff</th>
                  <th style={{ padding: '0.6rem 0.4rem', textAlign: 'center' }}>Pts</th>
                  <th style={{ padding: '0.6rem 0.5rem', textAlign: 'right' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {finalStandings.map((item, idx) => {
                  const stInfo = item.statusInfo || (item.teamId && teamStatusMap ? teamStatusMap.get(String(item.teamId)) : null);
                  const played = item.played ?? ((item.won ?? 0) + (item.lost ?? 0) + (item.drawn ?? 0));
                  const won = item.won ?? 0;
                  const lost = item.lost ?? 0;
                  const pf = item.pointsScored ?? item.pointsFor ?? item.goalsFor ?? 0;
                  const pa = item.pointsConceded ?? item.pointsAgainst ?? item.goalsAgainst ?? 0;
                  const diff = item.pointDifference ?? item.goalDifference ?? (Number(pf) - Number(pa));
                  const diffNum = Number(diff || 0);
                  const pts = item.points ?? 0;
                  const isTopTwo = idx === 0 || idx === 1;
                  return (
                    <tr
                      key={`${item.teamId || idx}`}
                      onClick={() => onSelectTeam && onSelectTeam(item)}
                      style={{
                        borderBottom: idx < finalStandings.length - 1 ? '1px solid #f1f5f9' : 'none',
                        backgroundColor: idx === 0 ? '#fefce8' : isTopTwo ? '#f0fdf4' : 'transparent',
                        cursor: onSelectTeam ? 'pointer' : 'default'
                      }}
                    >
                      <td style={{ padding: '0.7rem 0.5rem', fontWeight: 800, color: idx === 0 ? '#b45309' : '#334155', fontVariantNumeric: 'tabular-nums' }}>
                        #{item.position || idx + 1}
                      </td>
                      <td style={{ padding: '0.7rem 0.5rem' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>{item.teamName || 'Team'}</div>
                        <div style={{ fontSize: '0.78rem', color: '#475569' }}>{item.stageReached || stInfo?.stageReached || 'Completed'}</div>
                      </td>
                      <td style={{ padding: '0.7rem 0.4rem', textAlign: 'center', fontWeight: 600, color: '#334155', fontVariantNumeric: 'tabular-nums' }}>{played}</td>
                      <td style={{ padding: '0.7rem 0.4rem', textAlign: 'center', fontWeight: 800, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>{won}</td>
                      <td style={{ padding: '0.7rem 0.4rem', textAlign: 'center', fontWeight: 700, color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>{lost}</td>
                      <td style={{ padding: '0.7rem 0.4rem', textAlign: 'center', fontWeight: 600, color: '#334155', fontVariantNumeric: 'tabular-nums' }}>{pf}</td>
                      <td style={{ padding: '0.7rem 0.4rem', textAlign: 'center', fontWeight: 600, color: '#64748b', fontVariantNumeric: 'tabular-nums' }}>{pa}</td>
                      <td style={{ padding: '0.7rem 0.4rem', textAlign: 'center', fontWeight: 800, color: diffNum > 0 ? '#059669' : diffNum < 0 ? '#dc2626' : '#475569', fontVariantNumeric: 'tabular-nums' }}>
                        {diffNum > 0 ? `+${diffNum}` : diffNum}
                      </td>
                      <td style={{ padding: '0.7rem 0.4rem', textAlign: 'center', fontWeight: 900, fontSize: '1rem', color: '#059669', fontVariantNumeric: 'tabular-nums' }}>{pts}</td>
                      <td style={{ padding: '0.7rem 0.5rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          {stInfo?.badge && <TeamStatusBadge badge={stInfo.badge} tone={stInfo.tone} />}
                          <ChevronRight size={15} color="#94a3b8" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function StandingsTable({
  groupTitle,
  rows = [],
  qualifyTopN = 0,
  qualLabel = null,
  sportSlug = 'pickleball',
  teamStatusMap,
  onSelectTeam
}) {
  const [showRules, setShowRules] = useState(false);
  const slug = String(sportSlug || '').toLowerCase();
  const isCricket = slug.includes('cricket');
  const isFootball = slug.includes('football') || slug.includes('soccer');

  const tieBreakSentence = isCricket
    ? 'Ranked by total points, then net run rate (NRR), then head-to-head.'
    : isFootball
    ? 'Ranked by total points, then goal difference (GD), then goals scored.'
    : 'Ranked by total points, then matches won, then point difference.';

  if (!rows || rows.length === 0) {
    return (
      <div className="glass-panel" style={{ textAlign: 'center', padding: '2.5rem 1rem', borderRadius: 16 }}>
        <Table size={36} style={{ opacity: 0.45, margin: '0 auto 0.5rem auto' }} />
        <p style={{ margin: 0, fontWeight: 700, color: '#334155' }}>Standings will appear after the first match.</p>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 16,
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.9rem 1.15rem',
          backgroundColor: '#f8fafc',
          borderBottom: '1px solid #e2e8f0'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#059669' }} />
          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{groupTitle}</h4>
          <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>({rows.length} teams)</span>
        </div>
        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.35rem 0.7rem',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            color: '#059669',
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <Info size={14} /> How ranks are decided
        </button>
      </div>

      {showRules && (
        <div style={{ padding: '0.75rem 1.15rem', backgroundColor: '#ecfdf5', borderBottom: '1px solid #a7f3d0', fontSize: '0.875rem', color: '#065f46', fontWeight: 600 }}>
          {tieBreakSentence}
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
              <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', position: 'sticky', left: 0, zIndex: 2, backgroundColor: '#f8fafc', minWidth: 48 }}>{isCricket ? '#' : 'Rank'}</th>
              <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', position: 'sticky', left: 48, zIndex: 2, backgroundColor: '#f8fafc', minWidth: 150, boxShadow: '2px 0 4px rgba(15,23,42,0.04)' }}>Team</th>
              <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>{isCricket ? 'M' : 'P'}</th>
              <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#059669', textAlign: 'center' }}>W</th>
              <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#dc2626', textAlign: 'center' }}>L</th>
              {isCricket ? (
                <>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>D</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>T</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>NR</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>NRR</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center', whiteSpace: 'nowrap' }}>For</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center', whiteSpace: 'nowrap' }}>Against</th>
                  <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.75rem', fontWeight: 800, color: '#0f172a', textAlign: 'center' }}>Pt.</th>
                  <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center', whiteSpace: 'nowrap' }}>Last 5</th>
                </>
              ) : (
                <>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>{isFootball ? 'GF' : 'PF'}</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>{isFootball ? 'GA' : 'PA'}</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>{isFootball ? 'GD' : 'Diff'}</th>
                  <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.75rem', fontWeight: 800, color: '#0f172a', textAlign: 'center' }}>Pts</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const rank = row.rank || idx + 1;
              const tid = row.internalTeamId || row.teamId || row.id;
              const tidKey = tid != null ? String(tid) : '';
              const statusInfo = row.statusInfo || (tidKey && teamStatusMap ? teamStatusMap.get(tidKey) : null);
              const isEliminated = statusInfo?.badge?.startsWith('Eliminated') || row._isSelectedForStage === false;
              const isQualifiedLine = qualifyTopN > 0 && idx === qualifyTopN;
              const gf = row.goalsFor ?? row.pointsScored ?? row.pointsFor ?? 0;
              const ga = row.goalsAgainst ?? row.pointsConceded ?? row.pointsAgainst ?? 0;
              const diff = Number(row.goalDifference ?? row.pointDifference ?? row.pointsDiff ?? row.diff ?? 0);
              const nrr = Number(row.netRunRate ?? row.nrr ?? 0);
              const last5Arr = Array.isArray(row.last5) ? row.last5 : [];

              return (
                <React.Fragment key={tidKey || idx}>
                  {isQualifiedLine && (
                    <tr>
                      <td colSpan={isCricket ? 13 : 9} style={{ backgroundColor: '#ecfdf5', padding: '0.35rem 0.85rem', borderTop: '2px dashed #10b981', borderBottom: '1px solid #e2e8f0', fontSize: '0.75rem', fontWeight: 700, color: '#047857' }}>
                        {qualLabel || `Qualification line: top ${qualifyTopN}`}
                      </td>
                    </tr>
                  )}
                  <tr
                    onClick={() => onSelectTeam && onSelectTeam(row)}
                    style={{
                      cursor: 'pointer',
                      borderBottom: idx < rows.length - 1 ? '1px solid #f1f5f9' : 'none',
                      backgroundColor: qualifyTopN > 0 && idx < qualifyTopN ? '#f0fdf4' : '#ffffff'
                    }}
                  >
                    <td style={{ padding: '0.7rem 0.75rem', fontWeight: 800, fontSize: '0.875rem', color: qualifyTopN > 0 && idx < qualifyTopN ? '#059669' : '#334155', position: 'sticky', left: 0, zIndex: 1, backgroundColor: qualifyTopN > 0 && idx < qualifyTopN ? '#f0fdf4' : '#ffffff' }}>
                      {isCricket ? rank : `#${rank}`}
                    </td>
                    <td style={{ padding: '0.7rem 0.75rem', position: 'sticky', left: 48, zIndex: 1, minWidth: 150, maxWidth: 190, backgroundColor: qualifyTopN > 0 && idx < qualifyTopN ? '#f0fdf4' : '#ffffff', boxShadow: '2px 0 4px rgba(15,23,42,0.04)' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.25rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: isEliminated ? '#64748b' : '#0f172a' }}>
                          {row.teamName || row.name}
                        </span>
                        {statusInfo?.badge && <TeamStatusBadge badge={statusInfo.badge} tone={statusInfo.tone} icon={statusInfo.icon} />}
                      </div>
                    </td>
                    <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#334155' }}>{row.played ?? 0}</td>
                    <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: 700, color: '#059669' }}>{row.won ?? row.wins ?? 0}</td>
                    <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#dc2626' }}>{row.lost ?? row.losses ?? 0}</td>
                    {isCricket ? (
                      <>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#334155' }}>{row.drawn ?? 0}</td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#334155' }}>{row.tied ?? 0}</td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#334155' }}>{row.noResult ?? 0}</td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: 700, color: nrr >= 0 ? '#059669' : '#dc2626' }}>
                          {nrr.toFixed(3)}
                        </td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', color: '#334155', whiteSpace: 'nowrap' }}>
                          {row.forDisplay || '0/0'}
                        </td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', color: '#334155', whiteSpace: 'nowrap' }}>
                          {row.againstDisplay || '0/0'}
                        </td>
                        <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center', fontSize: '0.95rem', fontWeight: 800, color: '#059669' }}>
                          {row.points ?? 0}
                        </td>
                        <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center', fontSize: '0.8rem', fontWeight: 700, color: '#334155', whiteSpace: 'nowrap' }}>
                          {last5Arr.length > 0 ? last5Arr.join('-') : '–'}
                        </td>
                      </>
                    ) : (
                      <>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#334155' }}>{gf}</td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#64748b' }}>{ga}</td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: 700, color: diff >= 0 ? '#059669' : '#dc2626' }}>
                          {diff > 0 ? `+${diff}` : diff}
                        </td>
                        <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center', fontSize: '0.95rem', fontWeight: 800, color: '#059669' }}>
                          {row.points ?? 0}
                        </td>
                      </>
                    )}
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function BracketView({ knockoutStages = [], activeStageType = null, onSelectMatch }) {
  if (!knockoutStages || knockoutStages.length === 0) {
    return (
      <div className="glass-panel" style={{ textAlign: 'center', padding: '2rem', borderRadius: 16 }}>
        <p style={{ margin: 0, fontWeight: 700, color: '#334155' }}>Knockout bracket will appear once stages are scheduled.</p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto', paddingBottom: '0.5rem', width: '100%' }}>
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'stretch', minWidth: Math.max(480, knockoutStages.length * 195) }}>
        {knockoutStages.map((stage, colIdx) => {
          const isFocused = !activeStageType || activeStageType === stage.type;
          const matches = stage.matches || [];
          return (
            <div
              key={stage.type}
              style={{
                flex: '1 1 185px',
                minWidth: 175,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                opacity: isFocused ? 1 : 0.78
              }}
            >
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', paddingBottom: '0.35rem', borderBottom: '2px solid #10b981' }}>
                {stage.label}
              </div>

              {matches.length === 0 ? (
                <div style={{ border: '1px dashed #cbd5e1', borderRadius: 12, padding: '1rem', fontSize: '0.85rem', color: '#475569', backgroundColor: '#f8fafc' }}>
                  Result pending — awaiting previous stage
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-around', flex: 1, gap: '0.85rem' }}>
                  {matches.map((m, idx) => {
                    const st = String(m.status || '').toUpperCase();
                    const isDone = st === 'COMPLETED' || st === 'FINISHED';
                    const isLive = st === 'LIVE';
                    const winId = m.winnerId || m.winner_id || m.winner?.id;
                    let rawA = m.teamAScore ?? m.team_a_score ?? m.scoreA ?? m.runsA ?? m.score?.teamA;
                    let rawB = m.teamBScore ?? m.team_b_score ?? m.scoreB ?? m.runsB ?? m.score?.teamB;
                    if ((rawA === undefined || rawA === null) && (rawB === undefined || rawB === null) && m.liveScoreSummary) {
                      const pair = String(m.liveScoreSummary).match(/(\d+)\s*[-:]\s*(\d+)/);
                      if (pair) {
                        rawA = parseInt(pair[1], 10);
                        rawB = parseInt(pair[2], 10);
                      }
                    }
                    const sA = rawA !== undefined && rawA !== null ? rawA : (isDone || isLive ? 0 : '—');
                    const sB = rawB !== undefined && rawB !== null ? rawB : (isDone || isLive ? 0 : '—');
                    const numA = Number(sA);
                    const numB = Number(sB);
                    const aWon = isDone && (
                      (winId && m.teamA?.id && String(winId) === String(m.teamA.id)) ||
                      (!winId && Number.isFinite(numA) && Number.isFinite(numB) && numA > numB)
                    );
                    const bWon = isDone && (
                      (winId && m.teamB?.id && String(winId) === String(m.teamB.id)) ||
                      (!winId && Number.isFinite(numA) && Number.isFinite(numB) && numB > numA)
                    );
                    const teamALabel = m.teamA?.name || m.placeholderA || `Winner of match ${idx * 2 + 1}`;
                    const teamBLabel = m.teamB?.name || m.placeholderB || `Winner of match ${idx * 2 + 2}`;

                    return (
                      <div key={m.id || idx} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={() => onSelectMatch && onSelectMatch(m)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            backgroundColor: '#ffffff',
                            border: `1px solid ${isLive ? '#10b981' : '#e2e8f0'}`,
                            borderRadius: 12,
                            padding: '0.75rem',
                            cursor: 'pointer',
                            boxShadow: '0 1px 3px rgba(15,23,42,0.04)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>
                              Match #{m.matchNumber || idx + 1}
                            </span>
                            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: isLive ? '#dc2626' : isDone ? '#059669' : '#64748b' }}>
                              {isLive ? 'Live' : isDone ? (stage.label || 'Completed') : 'Scheduled'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.25rem 0.4rem', borderRadius: 6, backgroundColor: aWon ? '#ecfdf5' : 'transparent' }}>
                            <span style={{ fontSize: '0.875rem', fontWeight: aWon ? 800 : 600, color: aWon ? '#065f46' : '#0f172a' }}>{teamALabel}</span>
                            <span style={{ fontSize: '0.9rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: aWon ? '#059669' : '#334155' }}>{sA}</span>
                          </div>

                          <div style={{ height: 1, backgroundColor: '#f1f5f9', margin: '0.2rem 0' }} />

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.25rem 0.4rem', borderRadius: 6, backgroundColor: bWon ? '#ecfdf5' : 'transparent' }}>
                            <span style={{ fontSize: '0.875rem', fontWeight: bWon ? 800 : 600, color: bWon ? '#065f46' : '#0f172a' }}>{teamBLabel}</span>
                            <span style={{ fontSize: '0.9rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: bWon ? '#059669' : '#334155' }}>{sB}</span>
                          </div>
                        </button>

                        {colIdx < knockoutStages.length - 1 && (
                          <div aria-hidden="true" style={{ width: 24, height: 2, backgroundColor: '#cbd5e1', flexShrink: 0 }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TeamJourneySheet({ visible, onClose, team, standingRow, statusInfo, journeyEvents = [] }) {
  if (!visible || (!team && !standingRow)) return null;
  const teamName = standingRow?.teamName || standingRow?.name || team?.name || 'Team';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${teamName} tournament journey`}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        zIndex: 1100,
        display: 'flex',
        justifyContent: 'flex-end'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 420,
          height: '100%',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-8px 0 30px rgba(15,23,42,0.18)'
        }}
      >
        <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
          <div>
            <h4 style={{ margin: '0 0 0.4rem 0', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>{teamName}</h4>
            {statusInfo?.badge && <TeamStatusBadge badge={statusInfo.badge} tone={statusInfo.tone} />}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team journey panel"
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              border: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1 }}>
          {standingRow && (
            <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '0.85rem', marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>League Summary</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.25rem', fontVariantNumeric: 'tabular-nums' }}>
                P {standingRow.played ?? 0} • W {standingRow.won ?? standingRow.wins ?? 0} • L {standingRow.lost ?? standingRow.losses ?? 0} • Pts {standingRow.points ?? 0}
              </div>
            </div>
          )}

          <h5 style={{ margin: '0 0 0.75rem 0', fontSize: '0.875rem', fontWeight: 800, color: '#0f172a' }}>Tournament Journey</h5>

          {journeyEvents.length === 0 ? (
            <p style={{ fontSize: '0.875rem', color: '#475569' }}>No completed matches recorded for this team yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {journeyEvents.map((ev, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#059669', marginTop: 6, flexShrink: 0 }} />
                  <div style={{ flex: 1, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.65rem 0.85rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase' }}>{ev.stageLabel}</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                      {ev.result} {ev.score ? `(${ev.score})` : ''} vs {ev.opponent}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StandingsResultsSection({
  tournament,
  standings,
  fixtures = [],
  teams = [],
  loadingTab = false,
  adminControls = null,
  isAdmin = false,
  onSelectMatch,
  onRefresh,
  isSocketConnected = true
}) {
  const [activeStageKey, setActiveStageKey] = useState(null);
  const [journeySelection, setJourneySelection] = useState(null);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState('Updated just now');
  const lastUpdatedTs = useRef(Date.now());

  const allTeams = teams && teams.length > 0 ? teams : tournament?.teams || [];
  const progress = computeTournamentProgress({
    tournament,
    teams: allTeams,
    fixtures,
    standings: standings || []
  });

  const anyLive = progress.stages.some((s) => s.liveMatches > 0);

  useEffect(() => {
    lastUpdatedTs.current = Date.now();
    setLastUpdatedLabel('Updated just now');
  }, [standings, fixtures]);

  // 10s polling fallback while any match in the tournament is live (pauses when tab hidden)
  useEffect(() => {
    if (!anyLive || !onRefresh) return undefined;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      onRefresh();
    }, 10000);
    return () => clearInterval(timer);
  }, [anyLive, onRefresh]);

  const isCompleted = progress.overallStatus === 'COMPLETED';
  const stageTabs = [
    ...(isCompleted ? [{ key: 'final_results', label: 'Final results', isLocked: false }] : []),
    ...progress.stages.map((s) => {
      const sv = getStageView({ tournament, teams: allTeams, fixtures, standings: standings || [], progress }, s.type);
      return {
        key: s.type,
        label: s.label,
        isLocked: sv.isLocked,
        lockedReason: sv.lockedReason
      };
    })
  ];

  const resolvedTabKey = stageTabs.some((t) => t.key === activeStageKey)
    ? activeStageKey
    : stageTabs[0]?.key || 'league';

  const activeStageView =
    resolvedTabKey !== 'final_results'
      ? getStageView({ tournament, teams: allTeams, fixtures, standings: standings || [], progress }, resolvedTabKey)
      : null;

  const knockoutStages = progress.stages.filter((s) =>
    ['round_of_16', 'quarter_final', 'semi_final', 'third_place', 'final'].includes(s.type)
  );

  const sportSlug =
    tournament?.sport?.slug || tournament?.sportSlug || tournament?.sport?.name || 'pickleball';

  const finalStandings = progress.rankedStandings || [];

  const openTeamJourney = (row) => {
    const tid = row.internalTeamId || row.teamId || row.internalId || row.id;
    const key = tid != null ? String(tid) : '';
    setJourneySelection({
      team:
        allTeams.find((t) => String(t.internalId || t.id) === key || String(t.id) === String(row.id)) ||
        { id: tid, name: row.teamName || row.name },
      standingRow: row,
      statusInfo: row.statusInfo || (key ? progress.teamStatusMap.get(key) : null),
      journeyEvents: key ? progress.teamJourneyMap.get(key) || [] : []
    });
  };

  return (
    <div style={{ paddingTop: '0.5rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.75rem',
          scrollMarginTop: 88
        }}
      >
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-heading)' }}>
          {tournament?.name ? `${tournament.name} • Standings & results` : 'Standings & results'}
        </h3>
        {adminControls}
      </div>

      {/* Live region for screen-reader status announcements */}
      <div aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
        {activeStageView?.headerSummary || progress.bannerText}
      </div>

      <StatusBanner bannerText={progress.bannerText} stages={progress.stages} />
      <StageTabs tabs={stageTabs} activeKey={resolvedTabKey} onSelect={setActiveStageKey} />

      {isAdmin && activeStageView?.scoreCorrectionWarning?.hasConflict && (
        <div
          role="alert"
          style={{
            backgroundColor: '#fffbeb',
            border: '1px solid #f59e0b',
            borderRadius: 12,
            padding: '0.85rem 1rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            color: '#92400e',
            fontSize: '0.875rem',
            fontWeight: 700
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span>{activeStageView.scoreCorrectionWarning.message}</span>
        </div>
      )}

      {loadingTab && !standings ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Calculating standings…</div>
      ) : resolvedTabKey === 'final_results' ? (
        <PodiumCard
          tournamentName={tournament?.name}
          podium={progress.podium}
          finalStandings={finalStandings}
          teamStatusMap={progress.teamStatusMap}
          onSelectTeam={openTeamJourney}
        />
      ) : activeStageView?.isLocked ? (
        <LockedStageNotice
          stageLabel={activeStageView.stageLabel}
          lockedMessage={activeStageView.lockedMessage}
          decidedCount={activeStageView.decidedCount}
          expectedCount={activeStageView.expectedCount}
        />
      ) : activeStageView && !activeStageView.isKnockout ? (
        <>
          <StageSummary
            title={activeStageView.sectionTitle}
            headerSummary={activeStageView.headerSummary}
            advancingRuleText={activeStageView.advancingRuleText}
            hasLiveMatches={activeStageView.hasLiveMatches || anyLive}
            isConnected={isSocketConnected}
            lastUpdatedLabel={lastUpdatedLabel}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {activeStageView.tables.length === 0 ? (
              <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem', borderRadius: 16 }}>
                <Table size={36} style={{ opacity: 0.45, margin: '0 auto 0.5rem auto' }} />
                <p style={{ margin: 0, fontWeight: 700, color: '#334155' }}>Standings will appear after the first match.</p>
              </div>
            ) : (
              activeStageView.tables.map((tbl) => (
                <StandingsTable
                  key={tbl.key}
                  groupTitle={tbl.title}
                  rows={tbl.rows}
                  qualifyTopN={tbl.qualifyTopN}
                  qualLabel={tbl.qualLabel}
                  sportSlug={sportSlug}
                  teamStatusMap={progress.teamStatusMap}
                  onSelectTeam={openTeamJourney}
                />
              ))
            )}
          </div>
        </>
      ) : (
        <>
          <StageSummary
            title={activeStageView?.sectionTitle || 'Stage'}
            headerSummary={activeStageView?.headerSummary}
            advancingRuleText={activeStageView?.advancingRuleText}
            hasLiveMatches={activeStageView?.hasLiveMatches || anyLive}
            isConnected={isSocketConnected}
            lastUpdatedLabel={lastUpdatedLabel}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <StageStandingsTable
              stageTable={activeStageView?.stageTable}
              onSelectTeam={openTeamJourney}
            />

            <StageTieCards
              ties={activeStageView?.ties || []}
              thirdPlaceTies={activeStageView?.thirdPlaceTies || []}
              stageLabel={activeStageView?.stageLabel}
              onSelectMatch={onSelectMatch}
            />
          </div>
        </>
      )}

      <TeamJourneySheet
        visible={Boolean(journeySelection)}
        onClose={() => setJourneySelection(null)}
        team={journeySelection?.team}
        standingRow={journeySelection?.standingRow}
        statusInfo={journeySelection?.statusInfo}
        journeyEvents={journeySelection?.journeyEvents || []}
      />
    </div>
  );
}

