'use client';
import React, { useState } from 'react';
import {
  Trophy, Award, Share2, Info, X, ChevronRight, CheckCircle, Radio, Clock, Table
} from 'lucide-react';
import { computeTournamentProgress } from '../../utils/tournamentStages';

const TONE_STYLES = {
  gold: { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' },
  silver: { bg: '#f1f5f9', border: '#94a3b8', text: '#334155' },
  bronze: { bg: '#ffedd5', border: '#fb923c', text: '#9a3412' },
  emerald: { bg: '#ecfdf5', border: '#10b981', text: '#065f46' },
  qualified: { bg: '#ecfdf5', border: '#10b981', text: '#065f46' },
  blue: { bg: '#eff6ff', border: '#3b82f6', text: '#1e40af' },
  live: { bg: '#fee2e2', border: '#ef4444', text: '#991b1b' },
  eliminated: { bg: '#f1f5f9', border: '#cbd5e1', text: '#475569' },
  neutral: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af' },
  amber: { bg: '#fffbeb', border: '#f59e0b', text: '#92400e' },
  slate: { bg: '#f8fafc', border: '#cbd5e1', text: '#334155' },
  muted: { bg: '#f1f5f9', border: '#cbd5e1', text: '#475569' }
};

export function TeamStatusBadge({ badge, tone = 'slate' }) {
  if (!badge) return null;
  const s = TONE_STYLES[tone] || TONE_STYLES.slate;
  return (
    <span
      role="status"
      aria-label={`Team status: ${badge}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: '0.75rem',
        fontWeight: 700,
        backgroundColor: s.bg,
        border: `1px solid ${s.border}`,
        color: s.text,
        whiteSpace: 'nowrap'
      }}
    >
      {badge}
    </span>
  );
}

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
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onSelect(tab.key)}
            style={{
              minHeight: 44,
              padding: '0.5rem 1rem',
              borderRadius: 999,
              border: `1px solid ${active ? '#059669' : '#cbd5e1'}`,
              backgroundColor: active ? '#059669' : '#ffffff',
              color: active ? '#ffffff' : '#334155',
              fontSize: '0.875rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {tab.label}
          </button>
        );
      })}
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
              <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569' }}>Rank</th>
              <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', position: 'sticky', left: 0, backgroundColor: '#f8fafc' }}>Team</th>
              <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>P</th>
              <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#059669', textAlign: 'center' }}>W</th>
              <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#dc2626', textAlign: 'center' }}>L</th>
              {isCricket ? (
                <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>NRR</th>
              ) : (
                <>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>{isFootball ? 'GF' : 'PF'}</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>{isFootball ? 'GA' : 'PA'}</th>
                  <th style={{ padding: '0.65rem 0.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>{isFootball ? 'GD' : 'Diff'}</th>
                </>
              )}
              <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.75rem', fontWeight: 800, color: '#0f172a', textAlign: 'center' }}>Pts</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const rank = row.rank || idx + 1;
              const tid = Number(row.internalTeamId || row.teamId || row.id);
              const statusInfo = tid && teamStatusMap ? teamStatusMap.get(tid) : null;
              const isEliminated = statusInfo?.badge?.startsWith('Eliminated');
              const isQualifiedLine = qualifyTopN > 0 && idx === qualifyTopN;
              const gf = row.goalsFor ?? row.pointsScored ?? row.pointsFor ?? 0;
              const ga = row.goalsAgainst ?? row.pointsConceded ?? row.pointsAgainst ?? 0;
              const diff = Number(row.goalDifference ?? row.pointDifference ?? row.pointsDiff ?? row.diff ?? 0);
              const nrr = Number(row.netRunRate ?? row.nrr ?? 0);

              return (
                <React.Fragment key={tid || idx}>
                  {isQualifiedLine && (
                    <tr>
                      <td colSpan={isCricket ? 7 : 9} style={{ backgroundColor: '#ecfdf5', padding: '0.35rem 0.85rem', borderTop: '2px dashed #10b981', borderBottom: '1px solid #e2e8f0', fontSize: '0.75rem', fontWeight: 700, color: '#047857' }}>
                        Qualification line: top {qualifyTopN}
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
                    <td style={{ padding: '0.7rem 0.75rem', fontWeight: 800, fontSize: '0.875rem', color: qualifyTopN > 0 && idx < qualifyTopN ? '#059669' : '#334155' }}>
                      #{rank}
                    </td>
                    <td style={{ padding: '0.7rem 0.75rem', position: 'sticky', left: 0, backgroundColor: qualifyTopN > 0 && idx < qualifyTopN ? '#f0fdf4' : '#ffffff' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: isEliminated ? '#64748b' : '#0f172a' }}>
                          {row.teamName || row.name}
                        </span>
                        {statusInfo?.badge && <TeamStatusBadge badge={statusInfo.badge} tone={statusInfo.tone} />}
                      </div>
                    </td>
                    <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#334155' }}>{row.played ?? 0}</td>
                    <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: 700, color: '#059669' }}>{row.won ?? row.wins ?? 0}</td>
                    <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#dc2626' }}>{row.lost ?? row.losses ?? 0}</td>
                    {isCricket ? (
                      <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: 700, color: nrr >= 0 ? '#059669' : '#dc2626' }}>
                        {nrr >= 0 ? `+${nrr.toFixed(2)}` : nrr.toFixed(2)}
                      </td>
                    ) : (
                      <>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#334155' }}>{gf}</td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#64748b' }}>{ga}</td>
                        <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: 700, color: diff >= 0 ? '#059669' : '#dc2626' }}>
                          {diff > 0 ? `+${diff}` : diff}
                        </td>
                      </>
                    )}
                    <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center', fontSize: '0.95rem', fontWeight: 800, color: '#059669' }}>
                      {row.points ?? 0}
                    </td>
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
  onSelectMatch
}) {
  const [activeStageKey, setActiveStageKey] = useState(null);
  const [journeySelection, setJourneySelection] = useState(null);

  const progress = computeTournamentProgress({
    tournament,
    teams: teams && teams.length > 0 ? teams : tournament?.teams || [],
    fixtures,
    standings: standings || []
  });

  const isCompleted = progress.overallStatus === 'COMPLETED';
  const stageTabs = [
    ...(isCompleted ? [{ key: 'final_results', label: 'Final results' }] : []),
    ...progress.stages.map((s) => ({ key: s.type, label: s.label }))
  ];

  const resolvedTabKey = stageTabs.some((t) => t.key === activeStageKey)
    ? activeStageKey
    : stageTabs[0]?.key || 'league';

  const groupMap = standings?.groups || standings?.standings || {};
  const groupEntries = Object.entries(groupMap).sort(([a], [b]) => a.localeCompare(b));
  const numGroups = Math.max(1, groupEntries.length || Number(tournament?.numGroups) || 1);
  const leagueOrGroupStage = progress.stages.find((s) => s.type === 'league' || s.type === 'group');
  const qualifyTopN = leagueOrGroupStage?.teamsAdvancing
    ? Math.max(0, Math.floor(Number(leagueOrGroupStage.teamsAdvancing) / numGroups))
    : 0;

  const knockoutStages = progress.stages.filter((s) =>
    ['round_of_16', 'quarter_final', 'semi_final', 'third_place', 'final'].includes(s.type)
  );

  const sportSlug =
    tournament?.sport?.slug || tournament?.sportSlug || tournament?.sport?.name || 'pickleball';

  const finalStandings = progress.rankedStandings || [];

  const openTeamJourney = (row) => {
    const tid = row.internalTeamId || row.teamId || row.internalId || row.id;
    const key = tid != null ? String(tid) : '';
    const allTeams = teams && teams.length > 0 ? teams : tournament?.teams || [];
    setJourneySelection({
      team:
        allTeams.find((t) => String(t.internalId || t.id) === key || String(t.id) === String(row.id)) ||
        { id: tid, name: row.teamName || row.name },
      standingRow: row,
      statusInfo: row.statusInfo || (key ? progress.teamStatusMap.get(key) : null),
      journeyEvents: key ? progress.teamJourneyMap.get(key) || [] : []
    });
  };

  const showBothSideBySide = groupEntries.length > 0 && knockoutStages.length > 0 && resolvedTabKey !== 'final_results';

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-heading)' }}>
          {tournament?.name ? `${tournament.name} • Standings & results` : 'Standings & results'}
        </h3>
        {adminControls}
      </div>

      <StatusBanner bannerText={progress.bannerText} stages={progress.stages} />
      <StageTabs tabs={stageTabs} activeKey={resolvedTabKey} onSelect={setActiveStageKey} />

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
      ) : (
        <>
        <style>{`
          .standings-split-grid {
            display: grid;
            grid-template-columns: 1fr;
            gap: 1.25rem;
            align-items: start;
          }
          @media (min-width: 1080px) {
            .standings-split-grid.has-both {
              grid-template-columns: minmax(420px, 1fr) minmax(540px, 1.35fr);
              gap: 1.5rem;
            }
          }
        `}</style>
        <div className={`standings-split-grid ${showBothSideBySide ? 'has-both' : ''}`}>
          {(resolvedTabKey === 'league' || resolvedTabKey === 'group' || showBothSideBySide) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {groupEntries.length === 0 ? (
                <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem', borderRadius: 16 }}>
                  <Table size={36} style={{ opacity: 0.45, margin: '0 auto 0.5rem auto' }} />
                  <p style={{ margin: 0, fontWeight: 700, color: '#334155' }}>Standings will appear after the first match.</p>
                </div>
              ) : (
                groupEntries.map(([groupName, rows]) => (
                  <StandingsTable
                    key={groupName}
                    groupTitle={
                      groupName === 'LEAGUE'
                        ? 'League Standings'
                        : groupName.startsWith('Group')
                        ? `${groupName} Standings`
                        : `Group ${groupName} Standings`
                    }
                    rows={Array.isArray(rows) ? rows : []}
                    qualifyTopN={qualifyTopN}
                    sportSlug={sportSlug}
                    teamStatusMap={progress.teamStatusMap}
                    onSelectTeam={openTeamJourney}
                  />
                ))
              )}
            </div>
          )}

          {(knockoutStages.some((s) => s.type === resolvedTabKey) || showBothSideBySide) && (
            <BracketView
              knockoutStages={knockoutStages}
              activeStageType={resolvedTabKey}
              onSelectMatch={onSelectMatch}
            />
          )}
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

