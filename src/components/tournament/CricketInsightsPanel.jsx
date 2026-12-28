'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import axios from 'axios';
import { RefreshCw, Trophy, BarChart3, Award, Flame } from 'lucide-react';
import { socket } from '../../services/socket';

export default function CricketInsightsPanel({ tournamentId, defaultMode = 'leaderboard' }) {
  const [section, setSection] = useState(defaultMode); // 'leaderboard' | 'stats'
  const [lbTab, setLbTab] = useState('bat'); // 'bat' | 'bowl' | 'field' | 'mvp'
  const [statsTab, setStatsTab] = useState('overall'); // 'overall' | 'boundaries'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refreshTimerRef = useRef(null);

  const fetchInsights = useCallback(async (silent = false) => {
    if (!tournamentId) return;
    try {
      if (!silent) setLoading(true);
      setError('');
      const res = await axios.get(`/api/tournaments/${tournamentId}/cricket-insights`);
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      if (!silent) {
        setError(err?.response?.data?.message || 'Failed to load Cricket stats & leaderboard');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    fetchInsights(false);
  }, [fetchInsights]);

  useEffect(() => {
    if (!tournamentId) return;
    socket.emit('join:tournament', { tournamentId });

    const scheduleRefresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        fetchInsights(true);
      }, 150);
    };

    const handleConnect = () => {
      socket.emit('join:tournament', { tournamentId });
      fetchInsights(true);
    };

    socket.on('connect', handleConnect);
    socket.on('tournament:matchUpdated', scheduleRefresh);
    socket.on('score:updated', scheduleRefresh);
    socket.on('match:ballEvent', scheduleRefresh);
    socket.on('match:undone', scheduleRefresh);
    socket.on('tournament:standingsUpdated', scheduleRefresh);

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      socket.off('connect', handleConnect);
      socket.off('tournament:matchUpdated', scheduleRefresh);
      socket.off('score:updated', scheduleRefresh);
      socket.off('match:ballEvent', scheduleRefresh);
      socket.off('match:undone', scheduleRefresh);
      socket.off('tournament:standingsUpdated', scheduleRefresh);
    };
  }, [tournamentId, fetchInsights]);

  const overall = data?.overall || {};
  const boundaries = data?.boundaries || {};
  const leaderboard = data?.leaderboard || { bat: [], bowl: [], field: [], mvp: [] };

  const overallCards = [
    { label: 'Matches', value: overall.matches ?? 0 },
    { label: 'Innings', value: overall.innings ?? 0 },
    { label: 'Runs', value: overall.runs ?? 0 },
    { label: 'Wickets', value: overall.wickets ?? 0 },
    { label: 'Balls', value: overall.balls ?? 0 },
    { label: 'Extras', value: overall.extras ?? 0 },
    { label: 'Fours', value: overall.fours ?? 0 },
    { label: 'Sixes', value: overall.sixes ?? 0 },
    { label: "50's", value: overall.fifties ?? 0 },
    { label: "100's", value: overall.hundreds ?? 0 },
    { label: '50+ Partnership', value: overall.fiftyPartnerships ?? 0 },
    { label: '100+ Partnership', value: overall.hundredPartnerships ?? 0 },
    { label: 'Maidens', value: overall.maidens ?? 0 },
    { label: 'Dot balls', value: overall.dotBalls ?? 0 },
    { label: 'Catches', value: overall.catches ?? 0 },
    { label: 'Stumpings', value: overall.stumpings ?? 0 },
    { label: 'BDRY%', value: overall.bdryPct ?? '0.00' },
    { label: 'BDRY Freq.', value: overall.bdryFreq ?? '0.00' },
    { label: 'DB Freq.', value: overall.dbFreq ?? '0.00' },
    { label: 'DB%', value: overall.dbPct ?? '0.00' }
  ];

  const activeLbRows = leaderboard[lbTab] || [];

  const formatCounterDigits = (num) => {
    const str = String(Math.max(0, Number(num || 0))).padStart(2, '0');
    return str.split('');
  };

  return (
    <div style={{ marginTop: '2rem', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
      {/* Header & Top Section Switch */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #f1f5f9' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Trophy size={20} color="#0d9488" />
          <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
            Cricket Leaderboard &amp; Stats
          </h4>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSection('leaderboard')}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              border: section === 'leaderboard' ? '1px solid #0d9488' : '1px solid #e2e8f0',
              backgroundColor: section === 'leaderboard' ? '#0d9488' : '#f8fafc',
              color: section === 'leaderboard' ? '#ffffff' : '#334155',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Award size={14} /> Leaderboard
          </button>
          <button
            type="button"
            onClick={() => setSection('stats')}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              border: section === 'stats' ? '1px solid #0d9488' : '1px solid #e2e8f0',
              backgroundColor: section === 'stats' ? '#0d9488' : '#f8fafc',
              color: section === 'stats' ? '#ffffff' : '#334155',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <BarChart3 size={14} /> Stats
          </button>
          <button
            type="button"
            onClick={() => fetchInsights(false)}
            disabled={loading}
            style={{
              padding: '0.45rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#334155',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.85rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading && !data ? (
        <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>
          Loading Cricket insights...
        </div>
      ) : section === 'leaderboard' ? (
        <div>
          {/* BAT | BOWL | FIELD | MVP Pills */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
            {[
              { key: 'bat', label: 'BAT' },
              { key: 'bowl', label: 'BOWL' },
              { key: 'field', label: 'FIELD' },
              { key: 'mvp', label: 'MVP' }
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setLbTab(t.key)}
                style={{
                  minWidth: 74,
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: lbTab === t.key ? '1px solid #0d9488' : '1px solid #e2e8f0',
                  backgroundColor: lbTab === t.key ? '#0d9488' : '#f8fafc',
                  color: lbTab === t.key ? '#ffffff' : '#334155',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeLbRows.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b', fontSize: '0.9rem', backgroundColor: '#f8fafc', borderRadius: '12px' }}>
              No {lbTab.toUpperCase()} records available yet for this tournament.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {activeLbRows.map((row, idx) => (
                <div
                  key={`${row.playerId || row.name}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    borderBottom: '2px solid #0d9488',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        backgroundColor: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '0.9rem',
                        color: '#0f172a',
                        flexShrink: 0
                      }}
                    >
                      {(row.name || 'P').slice(0, 2).toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {row.name} <span style={{ fontWeight: 500, fontSize: '0.82rem', color: '#64748b', fontStyle: 'italic' }}>({row.teamName || 'Team'})</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums' }}>
                        {lbTab === 'bat' && (
                          <>Inn: <strong>{row.innings}</strong> | Runs: <strong>{row.runs}</strong> | Avg: <strong>{row.avg}</strong> | SR: <strong>{row.sr}</strong></>
                        )}
                        {lbTab === 'bowl' && (
                          <>Inn: <strong>{row.innings}</strong> | Ov: <strong>{row.overs}</strong> | Wkts: <strong>{row.wickets}</strong> | Econ: <strong>{row.econ}</strong> | Avg: <strong>{row.avg}</strong></>
                        )}
                        {lbTab === 'field' && (
                          <>Catches: <strong>{row.catches}</strong> | Stumpings: <strong>{row.stumpings}</strong> | Run Outs: <strong>{row.runOuts}</strong> | Total: <strong>{row.total}</strong></>
                        )}
                        {lbTab === 'mvp' && (
                          <>Runs: <strong>{row.runs}</strong> | Wkts: <strong>{row.wickets}</strong> | Catches: <strong>{row.catches}</strong> | Pts: <strong>{row.points}</strong></>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '1.35rem', fontWeight: 500, color: '#64748b', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          {/* Overall | Boundaries Sub-Tabs */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            {[
              { key: 'overall', label: 'Overall' },
              { key: 'boundaries', label: 'Boundaries' }
            ].map((st) => (
              <button
                key={st.key}
                type="button"
                onClick={() => setStatsTab(st.key)}
                style={{
                  padding: '0.5rem 1.2rem',
                  borderRadius: '8px',
                  border: statsTab === st.key ? '1px solid #0d9488' : '1px solid #e2e8f0',
                  backgroundColor: statsTab === st.key ? '#0d9488' : '#f8fafc',
                  color: statsTab === st.key ? '#ffffff' : '#334155',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                {st.label}
              </button>
            ))}
          </div>

          {statsTab === 'overall' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))', gap: '0.75rem' }}>
              {overallCards.map((c) => (
                <div
                  key={c.label}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '0.85rem 0.6rem',
                    textAlign: 'center',
                    boxShadow: '0 1px 2px rgba(15,23,42,0.04)'
                  }}
                >
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>
                    {c.value}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '0.3rem', fontWeight: 600 }}>
                    {c.label}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.25rem' }}>
              {/* 4's Tracker */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                <div style={{ backgroundColor: '#1e1b18', color: '#ffffff', textAlign: 'center', padding: '0.5rem', fontWeight: 700, fontSize: '0.85rem' }}>
                  4&apos;s Tracker
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem', padding: '1rem', borderBottom: '1px solid #f1f5f9' }}>
                  {formatCounterDigits(boundaries.totalFours).map((d, i) => (
                    <span key={i} style={{ width: 40, height: 50, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', fontWeight: 700, color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#ffffff', fontVariantNumeric: 'tabular-nums' }}>
                      {d}
                    </span>
                  ))}
                </div>
                {boundaries.lastFour && (
                  <div style={{ padding: '0.65rem 0.9rem', borderBottom: '1px solid #e2e8f0', fontSize: '0.82rem', color: '#334155', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Flame size={15} color="#0d9488" />
                    <div>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{boundaries.lastFour.name} <span style={{ fontWeight: 500, color: '#64748b' }}>({boundaries.lastFour.teamName})</span></div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Last Four</div>
                    </div>
                  </div>
                )}
                <div style={{ backgroundColor: '#1e1b18', color: '#ffffff', textAlign: 'center', padding: '0.4rem', fontWeight: 700, fontSize: '0.8rem' }}>
                  Leaderboard
                </div>
                <div style={{ padding: '0.5rem 0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', paddingBottom: '0.4rem', borderBottom: '1px solid #f1f5f9' }}>
                    <span>Players</span>
                    <span>4s</span>
                  </div>
                  {(boundaries.foursLeaderboard || []).length === 0 ? (
                    <div style={{ padding: '1rem 0', textAlign: 'center', fontSize: '0.82rem', color: '#64748b' }}>No fours recorded yet</div>
                  ) : (
                    boundaries.foursLeaderboard.map((p, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0', borderBottom: '1px solid #f8fafc', fontSize: '0.84rem' }}>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>
                          {p.name} <span style={{ color: '#64748b', fontWeight: 400 }}>({p.teamName})</span>
                        </span>
                        <span style={{ fontWeight: 700, color: '#334155', fontVariantNumeric: 'tabular-nums' }}>{p.count}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* 6's Tracker */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                <div style={{ backgroundColor: '#1e1b18', color: '#ffffff', textAlign: 'center', padding: '0.5rem', fontWeight: 700, fontSize: '0.85rem' }}>
                  6&apos;s Tracker
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem', padding: '1rem', borderBottom: '1px solid #f1f5f9' }}>
                  {formatCounterDigits(boundaries.totalSixes).map((d, i) => (
                    <span key={i} style={{ width: 40, height: 50, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', fontWeight: 700, color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#ffffff', fontVariantNumeric: 'tabular-nums' }}>
                      {d}
                    </span>
                  ))}
                </div>
                {boundaries.lastSix && (
                  <div style={{ padding: '0.65rem 0.9rem', borderBottom: '1px solid #e2e8f0', fontSize: '0.82rem', color: '#334155', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Flame size={15} color="#0d9488" />
                    <div>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{boundaries.lastSix.name} <span style={{ fontWeight: 500, color: '#64748b' }}>({boundaries.lastSix.teamName})</span></div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Last Six</div>
                    </div>
                  </div>
                )}
                <div style={{ backgroundColor: '#1e1b18', color: '#ffffff', textAlign: 'center', padding: '0.4rem', fontWeight: 700, fontSize: '0.8rem' }}>
                  Leaderboard
                </div>
                <div style={{ padding: '0.5rem 0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', paddingBottom: '0.4rem', borderBottom: '1px solid #f1f5f9' }}>
                    <span>Players</span>
                    <span>6s</span>
                  </div>
                  {(boundaries.sixesLeaderboard || []).length === 0 ? (
                    <div style={{ padding: '1rem 0', textAlign: 'center', fontSize: '0.82rem', color: '#64748b' }}>No sixes recorded yet</div>
                  ) : (
                    boundaries.sixesLeaderboard.map((p, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0', borderBottom: '1px solid #f8fafc', fontSize: '0.84rem' }}>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>
                          {p.name} <span style={{ color: '#64748b', fontWeight: 400 }}>({p.teamName})</span>
                        </span>
                        <span style={{ fontWeight: 700, color: '#334155', fontVariantNumeric: 'tabular-nums' }}>{p.count}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

