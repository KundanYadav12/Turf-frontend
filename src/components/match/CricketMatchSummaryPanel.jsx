'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { Award, UserCheck, Calendar, MapPin, FileText, RefreshCw } from 'lucide-react';

export default function CricketMatchSummaryPanel({ matchId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    if (!matchId || matchId === 'preview') {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await axios.get(`/api/matches/${matchId}/cricket-summary`);
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (e) {
      // Non-fatal fallback
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading && !data) {
    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.5rem', marginBottom: '1.25rem', color: '#64748b', textAlign: 'center', fontSize: '0.9rem' }}>
        Loading Cricket Match Summary...
      </div>
    );
  }

  if (!data?.match) return null;

  const { match: m, bestPerformances, matchNotes } = data;
  const batters = bestPerformances?.batters || [];
  const bowlers = bestPerformances?.bowlers || [];
  const innings = m.innings || [];

  const fmtDate = (d) => {
    if (!d) return '–';
    try {
      return new Date(d).toLocaleDateString('en-GB');
    } catch {
      return String(d);
    }
  };

  return (
    <div style={{ marginBottom: '1.5rem', color: '#0f172a' }}>
      {/* Top CricHeroes Match Header Card */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', marginBottom: '1rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0d9488' }}>
              {m.seriesName} <span style={{ color: '#64748b', fontWeight: 500 }}>({m.stage || 'League'})</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.2rem' }}>
              {[m.venueName, m.city, `${m.totalOvers} Ov.`, fmtDate(m.matchDate)].filter(Boolean).join(' • ')}
            </div>
            {m.tossSummary && (
              <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.25rem', fontWeight: 600 }}>
                {m.tossSummary}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ padding: '0.25rem 0.65rem', borderRadius: '6px', backgroundColor: '#1e1b18', color: '#ffffff', fontSize: '0.75rem', fontWeight: 700 }}>
              {m.status === 'COMPLETED' ? 'Past' : m.status}
            </span>
            <button
              type="button"
              onClick={loadSummary}
              style={{ border: '1px solid #e2e8f0', backgroundColor: '#ffffff', borderRadius: '6px', padding: '0.3rem 0.5rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', color: '#475569' }}
              title="Refresh summary"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        {/* Team Scores */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid #f1f5f9' }}>
          {(innings.length > 0 ? innings : [
            { battingTeamName: m.teamA?.name, runs: m.teamA?.score ?? 0, wickets: 0, overs: '0.0' },
            { battingTeamName: m.teamB?.name, runs: m.teamB?.score ?? 0, wickets: 0, overs: '0.0' }
          ]).map((inn, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '1.05rem', fontWeight: i === 0 ? 800 : 600, color: '#0f172a', textTransform: 'uppercase' }}>
                {inn.battingTeamName || `Team ${i + 1}`}
              </span>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                {inn.runs}/{inn.wickets} <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#64748b' }}>({inn.overs} Ov)</span>
              </span>
            </div>
          ))}
        </div>

        {m.resultSummary && (
          <div style={{ marginTop: '0.75rem', fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
            {m.resultSummary}
          </div>
        )}
      </div>

      {/* Main 2-Column Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '1rem', alignItems: 'start' }}>
        {/* Left Column: Best Performances + Match Notes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Best Performances */}
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ padding: '0.9rem 1.15rem', borderBottom: '1px solid #f1f5f9', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
              Best performances
            </div>

            {/* Batters */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '0.76rem', color: '#475569' }}>
                    <th style={{ padding: '0.55rem 1rem', textAlign: 'left', fontWeight: 700 }}>Batters</th>
                    <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>R</th>
                    <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>B</th>
                    <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>4s</th>
                    <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>6s</th>
                    <th style={{ padding: '0.55rem 0.75rem', textAlign: 'right', fontWeight: 700 }}>SR</th>
                  </tr>
                </thead>
                <tbody>
                  {batters.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: '#64748b' }}>No batting performances recorded yet.</td></tr>
                  ) : batters.map((b, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '0.85rem' }}>
                      <td style={{ padding: '0.6rem 1rem' }}>
                        <span style={{ fontWeight: 700, color: '#0d9488' }}>{b.name}</span>{' '}
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>({b.teamName})</span>
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>{b.runs}</td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{b.balls}</td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{b.fours}</td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{b.sixes}</td>
                      <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', color: '#334155' }}>{b.sr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bowlers */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', fontSize: '0.76rem', color: '#475569' }}>
                    <th style={{ padding: '0.55rem 1rem', textAlign: 'left', fontWeight: 700 }}>Bowlers</th>
                    <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>O</th>
                    <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>M</th>
                    <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>R</th>
                    <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>W</th>
                    <th style={{ padding: '0.55rem 0.75rem', textAlign: 'right', fontWeight: 700 }}>Eco</th>
                  </tr>
                </thead>
                <tbody>
                  {bowlers.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: '#64748b' }}>No bowling performances recorded yet.</td></tr>
                  ) : bowlers.map((bw, i) => (
                    <tr key={i} style={{ borderBottom: i < bowlers.length - 1 ? '1px solid #f1f5f9' : 'none', fontSize: '0.85rem' }}>
                      <td style={{ padding: '0.6rem 1rem' }}>
                        <span style={{ fontWeight: 700, color: '#0d9488' }}>{bw.name}</span>{' '}
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>({bw.teamName})</span>
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{bw.overs}</td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{bw.maidens}</td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{bw.runs}</td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>{bw.wickets}</td>
                      <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', color: '#334155' }}>{bw.econ}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Match Notes */}
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <FileText size={16} color="#0d9488" /> Match notes
            </div>
            {(matchNotes || []).length === 0 ? (
              <div style={{ fontSize: '0.84rem', color: '#64748b' }}>No match notes recorded.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {matchNotes.map((note, idx) => (
                  <div key={idx} style={{ fontSize: '0.84rem', color: '#334155', paddingBottom: idx < matchNotes.length - 1 ? '0.5rem' : 0, borderBottom: idx < matchNotes.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                    {note}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Player Of Match, Match Officials, Match Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Player Of Match */}
          {m.playerOfMatch && (
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Award size={15} color="#0d9488" /> Player Of Match
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0d9488' }}>
                {m.playerOfMatch.name}{' '}
                {m.playerOfMatch.teamName && (
                  <span style={{ fontWeight: 500, color: '#475569' }}>({m.playerOfMatch.teamName})</span>
                )}
              </div>
            </div>
          )}

          {/* Match Officials */}
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.65rem' }}>
              Match Officials
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <UserCheck size={18} color="#0d9488" />
              </div>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>{m.scorerName}</div>
                <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Scorer</div>
              </div>
            </div>
          </div>

          {/* Match Details */}
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem' }}>
              Match details
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.84rem' }}>
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>Series Name</div>
                <div style={{ color: '#0d9488', fontWeight: 600 }}>{m.seriesName}</div>
              </div>
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Calendar size={13} color="#64748b" /> Match Date
                </div>
                <div style={{ color: '#475569' }}>{fmtDate(m.matchDate)}</div>
              </div>
              {m.venueName && (
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <MapPin size={13} color="#64748b" /> Location
                  </div>
                  <div style={{ color: '#0d9488', fontWeight: 600 }}>{[m.venueName, m.city].filter(Boolean).join(', ')}</div>
                </div>
              )}
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>Match Points</div>
                <div style={{ color: '#475569' }}>
                  {m.points?.teamA?.name}: {m.points?.teamA?.pts ?? 0} Pts
                </div>
                <div style={{ color: '#475569' }}>
                  {m.points?.teamB?.name}: {m.points?.teamB?.pts ?? 0} Pts
                </div>
              </div>
              {m.lastUpdated && (
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>Last Updated</div>
                  <div style={{ color: '#475569' }}>
                    {m.scorerName} ({fmtDate(m.lastUpdated)})
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

