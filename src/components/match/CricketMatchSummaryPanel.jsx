'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { Award, UserCheck, Calendar, MapPin, FileText, RefreshCw } from 'lucide-react';

const TABS = [
  { key: 'summary', label: 'Summary' },
  { key: 'scorecard', label: 'Scorecard' },
  { key: 'commentary', label: 'Commentary' },
  { key: 'analysis', label: 'Analysis' },
  { key: 'heroes', label: 'Heroes' },
  { key: 'mvp', label: 'MVP' },
  { key: 'teams', label: 'Teams' }
];

const PIE_COLORS = [
  { key: 'dots', label: 'Dots (0)', color: '#94a3b8' },
  { key: 'ones', label: '1s', color: '#0ea5e9' },
  { key: 'twos', label: '2s', color: '#6366f1' },
  { key: 'threes', label: '3s', color: '#8b5cf6' },
  { key: 'fours', label: '4s', color: '#10b981' },
  { key: 'sixes', label: '6s', color: '#f59e0b' },
  { key: 'extras', label: 'Extras', color: '#ef4444' }
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return ['M', cx, cy, 'L', start.x, start.y, 'A', r, r, 0, largeArcFlag, 0, end.x, end.y, 'Z'].join(' ');
}

export default function CricketMatchSummaryPanel({ matchId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary');
  const [selectedInnings, setSelectedInnings] = useState(null);
  const [commentaryInnings, setCommentaryInnings] = useState('ALL');
  const [pieInningsIdx, setPieInningsIdx] = useState(0);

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

  const {
    match: m,
    bestPerformances,
    matchNotes,
    inningsScorecards = [],
    analysis = { team1Name: 'Team 1', team2Name: 'Team 2', overs: [], runBreakdown: [] },
    heroes = {},
    mvp = [],
    teams = { teamA: { name: 'Team A', players: [] }, teamB: { name: 'Team B', players: [] } },
    commentary = []
  } = data;

  const batters = bestPerformances?.batters || [];
  const bowlers = bestPerformances?.bowlers || [];
  const innings = m.innings || [];

  const defaultInningsNum =
    inningsScorecards.find((inn) => inn.isCurrent)?.inningsNumber ||
    inningsScorecards[inningsScorecards.length - 1]?.inningsNumber ||
    1;
  const activeInningsNum = inningsScorecards.some((inn) => inn.inningsNumber === selectedInnings)
    ? selectedInnings
    : defaultInningsNum;
  const activeScorecard = inningsScorecards.find((inn) => inn.inningsNumber === activeInningsNum);

  const fmtDate = (d) => {
    if (!d) return '–';
    try {
      return new Date(d).toLocaleDateString('en-GB');
    } catch {
      return String(d);
    }
  };

  // Shared SVG line/bar chart helpers
  const oversArr = analysis.overs || [];
  const chartW = 640;
  const chartH = 220;
  const padL = 38;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const maxOverRuns = Math.max(10, ...oversArr.flatMap((o) => [o.team1Runs || 0, o.team2Runs || 0]));
  const maxCumRuns = Math.max(10, ...oversArr.flatMap((o) => [o.team1CumRuns || 0, o.team2CumRuns || 0]));
  const maxRR = Math.max(6, ...oversArr.flatMap((o) => [o.team1RunRate || 0, o.team2RunRate || 0]));

  const renderLineChart = (title, getVal1, getVal2, maxVal) => {
    if (oversArr.length === 0) {
      return (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem', fontSize: '0.85rem', color: '#64748b' }}>
          {title}: No over data recorded yet.
        </div>
      );
    }
    const pts1 = [];
    const pts2 = [];
    oversArr.forEach((o, i) => {
      const x = padL + ((i + 0.5) / Math.max(1, oversArr.length)) * plotW;
      const v1 = getVal1(o);
      const v2 = getVal2(o);
      if (v1 !== null && v1 !== undefined) {
        pts1.push({ x, y: padT + plotH - (v1 / maxVal) * plotH, val: v1, wickets: o.team1Wickets, over: o.over });
      }
      if (v2 !== null && v2 !== undefined) {
        pts2.push({ x, y: padT + plotH - (v2 / maxVal) * plotH, val: v2, wickets: o.team2Wickets, over: o.over });
      }
    });

    return (
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.65rem' }}>
          <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>{title}</div>
          <div style={{ display: 'flex', gap: '0.9rem', fontSize: '0.78rem', fontWeight: 600 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#0f172a' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#0284c7' }} />
              {analysis.team1Name}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#0f172a' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#ea580c' }} />
              {analysis.team2Name}
            </span>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: '100%', minWidth: 360, height: 'auto', display: 'block' }}>
            {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
              const y = padT + plotH * (1 - t);
              return (
                <g key={idx}>
                  <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                  <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#64748b">
                    {Math.round(maxVal * t)}
                  </text>
                </g>
              );
            })}
            {pts1.length > 1 && (
              <polyline fill="none" stroke="#0284c7" strokeWidth="2.5" points={pts1.map((p) => `${p.x},${p.y}`).join(' ')} />
            )}
            {pts2.length > 1 && (
              <polyline fill="none" stroke="#ea580c" strokeWidth="2.5" points={pts2.map((p) => `${p.x},${p.y}`).join(' ')} />
            )}
            {pts1.map((p, i) => (
              <g key={`p1-${i}`}>
                <circle cx={p.x} cy={p.y} r="3.5" fill="#0284c7" />
                {p.wickets > 0 && (
                  <g>
                    <circle cx={p.x} cy={p.y - 10} r="6" fill="#7f1d1d" />
                    <text x={p.x} y={p.y - 7} textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffffff">W</text>
                  </g>
                )}
              </g>
            ))}
            {pts2.map((p, i) => (
              <g key={`p2-${i}`}>
                <circle cx={p.x} cy={p.y} r="3.5" fill="#ea580c" />
                {p.wickets > 0 && (
                  <g>
                    <circle cx={p.x} cy={p.y - 10} r="6" fill="#991b1b" />
                    <text x={p.x} y={p.y - 7} textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffffff">W</text>
                  </g>
                )}
              </g>
            ))}
            {oversArr.map((o, i) => {
              const x = padL + ((i + 0.5) / Math.max(1, oversArr.length)) * plotW;
              return (
                <text key={`ov-${i}`} x={x} y={chartH - 8} textAnchor="middle" fontSize="10" fill="#64748b">
                  {o.over}
                </text>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div style={{ marginBottom: '1.5rem', color: '#0f172a' }}>
      {/* Top CricHeroes Match Header Card */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem 1.25rem 0', marginBottom: '1rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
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

        {/* CricHeroes Tabs */}
        <div style={{ display: 'flex', gap: '0.25rem', overflowX: 'auto', marginTop: '0.9rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.25rem' }}>
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                style={{
                  padding: '0.65rem 0.9rem',
                  border: 'none',
                  borderBottom: active ? '2.5px solid #dc2626' : '2.5px solid transparent',
                  backgroundColor: 'transparent',
                  color: active ? '#dc2626' : '#475569',
                  fontWeight: active ? 800 : 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB: SUMMARY */}
      {activeTab === 'summary' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '1rem', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Best Performances */}
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
              <div style={{ padding: '0.9rem 1.15rem', borderBottom: '1px solid #f1f5f9', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                Best performances
              </div>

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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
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
                  <div style={{ color: '#475569' }}>{m.points?.teamA?.name}: {m.points?.teamA?.pts ?? 0} Pts</div>
                  <div style={{ color: '#475569' }}>{m.points?.teamB?.name}: {m.points?.teamB?.pts ?? 0} Pts</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SCORECARD */}
      {activeTab === 'scorecard' && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
          <div style={{ padding: '0.9rem 1.15rem', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>Scoreboard</div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {inningsScorecards.map((inn) => {
                const isSelected = inn.inningsNumber === activeInningsNum;
                return (
                  <button
                    key={inn.inningsId || inn.inningsNumber}
                    type="button"
                    onClick={() => setSelectedInnings(inn.inningsNumber)}
                    style={{
                      padding: '0.4rem 0.75rem',
                      borderRadius: '8px',
                      border: `1px solid ${isSelected ? '#0d9488' : '#e2e8f0'}`,
                      backgroundColor: isSelected ? '#0d9488' : '#f8fafc',
                      color: isSelected ? '#ffffff' : '#0f172a',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    {inn.battingTeamName || `Innings ${inn.inningsNumber}`} ({inn.totalRuns}/{inn.totalWickets} • {inn.overs} Ov)
                  </button>
                );
              })}
            </div>
          </div>

          {activeScorecard ? (
            <div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '0.76rem', color: '#475569' }}>
                      <th style={{ padding: '0.55rem 1rem', textAlign: 'left', fontWeight: 700 }}>Batter ({activeScorecard.battingTeamName})</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>R</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>B</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>4s</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>6s</th>
                      <th style={{ padding: '0.55rem 0.75rem', textAlign: 'right', fontWeight: 700 }}>SR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(!activeScorecard.battingRoster || activeScorecard.battingRoster.length === 0) ? (
                      <tr><td colSpan={6} style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: '#64748b' }}>No batting records yet.</td></tr>
                    ) : activeScorecard.battingRoster.map((b, i) => {
                      const sr = b.balls_faced > 0 ? ((b.runs / b.balls_faced) * 100).toFixed(1) : '0.0';
                      return (
                        <tr key={b.id || i} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '0.85rem' }}>
                          <td style={{ padding: '0.6rem 1rem', fontWeight: 700, color: '#0f172a' }}>
                            {b.player_name}
                            {b.is_out && b.dismissal_text ? (
                              <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 500, color: '#64748b' }}>{b.dismissal_text}</span>
                            ) : null}
                          </td>
                          <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontWeight: 800, color: '#0f172a' }}>{b.runs}</td>
                          <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{b.balls_faced}</td>
                          <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{b.fours}</td>
                          <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{b.sixes}</td>
                          <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', color: '#0d9488', fontWeight: 600 }}>{sr}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div style={{ padding: '0.65rem 1rem', backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, color: '#475569' }}>Extras</span>
                  <span style={{ fontWeight: 700, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                    {activeScorecard.extras?.total ?? 0} (wd {activeScorecard.extras?.wides ?? 0}, nb {activeScorecard.extras?.noBalls ?? 0}, b {activeScorecard.extras?.byes ?? 0}, lb {activeScorecard.extras?.legByes ?? 0})
                  </span>
                </div>
                {(activeScorecard.powerBallBonusTotal > 0 || activeScorecard.powerBallPenaltyTotal > 0) && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#0d9488', fontWeight: 600 }}>
                      <span>Power ball bonus</span>
                      <span>+{activeScorecard.powerBallBonusTotal}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#dc2626', fontWeight: 600 }}>
                      <span>Power ball penalty</span>
                      <span>-{activeScorecard.powerBallPenaltyTotal}</span>
                    </div>
                  </>
                )}
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '0.76rem', color: '#475569' }}>
                      <th style={{ padding: '0.55rem 1rem', textAlign: 'left', fontWeight: 700 }}>Bowler ({activeScorecard.bowlingTeamName})</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>O</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>M</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>R</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>W</th>
                      <th style={{ padding: '0.55rem 0.75rem', textAlign: 'right', fontWeight: 700 }}>Eco</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const bowlersUsed = (activeScorecard.bowlingRoster || []).filter((bw) => parseFloat(bw.overs_bowled) > 0);
                      if (bowlersUsed.length === 0) {
                        return <tr><td colSpan={6} style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: '#64748b' }}>No bowling records yet.</td></tr>;
                      }
                      return bowlersUsed.map((bw, i) => {
                        const eco = parseFloat(bw.overs_bowled) > 0 ? (bw.runs_conceded / parseFloat(bw.overs_bowled)).toFixed(2) : '0.00';
                        return (
                          <tr key={bw.id || i} style={{ borderBottom: i < bowlersUsed.length - 1 ? '1px solid #f1f5f9' : 'none', fontSize: '0.85rem' }}>
                            <td style={{ padding: '0.6rem 1rem', fontWeight: 700, color: '#0f172a' }}>{bw.player_name}</td>
                            <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{bw.overs_bowled}</td>
                            <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', color: '#475569' }}>{bw.maidens}</td>
                            <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#0f172a' }}>{bw.runs_conceded}</td>
                            <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontWeight: 800, color: '#dc2626' }}>{bw.wickets}</td>
                            <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', color: '#0d9488', fontWeight: 600 }}>{eco}</td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div style={{ padding: '1.25rem', fontSize: '0.85rem', color: '#64748b' }}>No scorecard data yet.</div>
          )}
        </div>
      )}

      {/* TAB: COMMENTARY */}
      {activeTab === 'commentary' && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>Ball-by-Ball Commentary</div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setCommentaryInnings('ALL')}
                style={{
                  padding: '0.35rem 0.7rem',
                  borderRadius: '8px',
                  border: `1px solid ${commentaryInnings === 'ALL' ? '#0d9488' : '#e2e8f0'}`,
                  backgroundColor: commentaryInnings === 'ALL' ? '#0d9488' : '#f8fafc',
                  color: commentaryInnings === 'ALL' ? '#ffffff' : '#334155',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                All Innings
              </button>
              {innings.map((inn) => {
                const active = String(commentaryInnings) === String(inn.inningsNumber);
                return (
                  <button
                    key={inn.inningsNumber}
                    type="button"
                    onClick={() => setCommentaryInnings(String(inn.inningsNumber))}
                    style={{
                      padding: '0.35rem 0.7rem',
                      borderRadius: '8px',
                      border: `1px solid ${active ? '#0d9488' : '#e2e8f0'}`,
                      backgroundColor: active ? '#0d9488' : '#f8fafc',
                      color: active ? '#ffffff' : '#334155',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {inn.battingTeamName}
                  </button>
                );
              })}
            </div>
          </div>

          {(() => {
            const filtered = commentaryInnings === 'ALL'
              ? commentary
              : commentary.filter((c) => String(c.inningsNumber) === String(commentaryInnings));
            if (filtered.length === 0) {
              return <div style={{ fontSize: '0.85rem', color: '#64748b', padding: '1rem 0' }}>No commentary recorded yet.</div>;
            }
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {filtered.map((c) => {
                  const badgeBg = c.isWicket ? '#dc2626' : (c.badge === '4' || c.badge === '6') ? '#0d9488' : (c.isWide || c.isNoBall) ? '#d97706' : '#e2e8f0';
                  const badgeColor = (c.isWicket || c.badge === '4' || c.badge === '6' || c.isWide || c.isNoBall) ? '#ffffff' : '#0f172a';
                  return (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0.75rem', borderRadius: '10px', border: '1px solid #f1f5f9', backgroundColor: '#fafafa' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', width: 34, fontVariantNumeric: 'tabular-nums' }}>{c.overBall}</span>
                      <span style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: badgeBg, color: badgeColor, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.74rem', flexShrink: 0 }}>
                        {c.badge}
                      </span>
                      <div style={{ fontSize: '0.84rem', color: '#1e293b', flex: 1 }}>{c.text}</div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB: ANALYSIS (Manhattan, Worm, Run Rate, Pie/Donut Runs Breakdown) */}
      {activeTab === 'analysis' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* 1. Manhattan Bar Chart */}
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.65rem' }}>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>Manhattan (Runs per Over)</div>
              <div style={{ display: 'flex', gap: '0.9rem', fontSize: '0.78rem', fontWeight: 600 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#0284c7' }} />
                  {analysis.team1Name}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#ea580c' }} />
                  {analysis.team2Name}
                </span>
              </div>
            </div>
            {oversArr.length === 0 ? (
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>No over data recorded yet.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: '100%', minWidth: 360, height: 'auto', display: 'block' }}>
                  {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                    const y = padT + plotH * (1 - t);
                    return (
                      <g key={idx}>
                        <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                        <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#64748b">
                          {Math.round(maxOverRuns * t)}
                        </text>
                      </g>
                    );
                  })}
                  {oversArr.map((o, i) => {
                    const slotW = plotW / Math.max(1, oversArr.length);
                    const barW = Math.min(22, slotW * 0.34);
                    const cx = padL + (i + 0.5) * slotW;
                    const h1 = ((o.team1Runs || 0) / maxOverRuns) * plotH;
                    const h2 = ((o.team2Runs || 0) / maxOverRuns) * plotH;
                    return (
                      <g key={o.over}>
                        {o.team1Runs !== null && (
                          <g>
                            <rect x={cx - barW - 2} y={padT + plotH - h1} width={barW} height={Math.max(2, h1)} rx="3" fill="#0284c7" />
                            <text x={cx - barW / 2 - 2} y={padT + plotH - h1 - 4} textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">{o.team1Runs}</text>
                            {o.team1Wickets > 0 && (
                              <g>
                                <circle cx={cx - barW / 2 - 2} cy={padT + plotH - h1 - 16} r="6" fill="#7f1d1d" />
                                <text x={cx - barW / 2 - 2} y={padT + plotH - h1 - 13} textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffffff">W</text>
                              </g>
                            )}
                          </g>
                        )}
                        {o.team2Runs !== null && (
                          <g>
                            <rect x={cx + 2} y={padT + plotH - h2} width={barW} height={Math.max(2, h2)} rx="3" fill="#ea580c" />
                            <text x={cx + barW / 2 + 2} y={padT + plotH - h2 - 4} textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">{o.team2Runs}</text>
                            {o.team2Wickets > 0 && (
                              <g>
                                <circle cx={cx + barW / 2 + 2} cy={padT + plotH - h2 - 16} r="6" fill="#991b1b" />
                                <text x={cx + barW / 2 + 2} y={padT + plotH - h2 - 13} textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffffff">W</text>
                              </g>
                            )}
                          </g>
                        )}
                        <text x={cx} y={chartH - 8} textAnchor="middle" fontSize="10" fill="#64748b">{o.over}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </div>

          {/* 2. Worm Graph (Cumulative Runs) */}
          {renderLineChart('Worm (Cumulative Runs)', (o) => o.team1CumRuns, (o) => o.team2CumRuns, maxCumRuns)}

          {/* 3. Run Rate Graph */}
          {renderLineChart('Run Rate (Runs per Over)', (o) => o.team1RunRate, (o) => o.team2RunRate, maxRR)}

          {/* 4. Runs Breakdown Pie / Donut Chart */}
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>Runs &amp; Balls Breakdown (Pie)</div>
              {(analysis.runBreakdown || []).length > 1 && (
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {analysis.runBreakdown.map((rb, idx) => (
                    <button
                      key={rb.inningsNumber}
                      type="button"
                      onClick={() => setPieInningsIdx(idx)}
                      style={{
                        padding: '0.35rem 0.7rem',
                        borderRadius: '8px',
                        border: `1px solid ${pieInningsIdx === idx ? '#0d9488' : '#e2e8f0'}`,
                        backgroundColor: pieInningsIdx === idx ? '#0d9488' : '#f8fafc',
                        color: pieInningsIdx === idx ? '#ffffff' : '#334155',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {rb.teamName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {(() => {
              const curBrk = (analysis.runBreakdown || [])[pieInningsIdx] || (analysis.runBreakdown || [])[0];
              if (!curBrk) return <div style={{ fontSize: '0.85rem', color: '#64748b' }}>No breakdown data yet.</div>;
              const slices = PIE_COLORS.map((c) => ({ ...c, value: Number(curBrk[c.key] || 0) })).filter((s) => s.value > 0);
              const total = slices.reduce((acc, s) => acc + s.value, 0);
              if (total === 0) return <div style={{ fontSize: '0.85rem', color: '#64748b' }}>No balls recorded yet.</div>;

              let curAngle = 0;
              return (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: '1.25rem' }}>
                  <svg width="200" height="200" viewBox="0 0 200 200">
                    {slices.length === 1 ? (
                      <circle cx="100" cy="100" r="84" fill={slices[0].color} />
                    ) : (
                      slices.map((s) => {
                        const angle = (s.value / total) * 360;
                        const path = describeArc(100, 100, 84, curAngle, curAngle + angle - 0.5);
                        curAngle += angle;
                        return <path key={s.key} d={path} fill={s.color} stroke="#ffffff" strokeWidth="1.5" />;
                      })
                    )}
                    <circle cx="100" cy="100" r="42" fill="#ffffff" />
                    <text x="100" y="96" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748b">EVENTS</text>
                    <text x="100" y="114" textAnchor="middle" fontSize="16" fontWeight="800" fill="#0f172a">{total}</text>
                  </svg>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(120px, 1fr))', gap: '0.55rem 1rem' }}>
                    {PIE_COLORS.map((c) => {
                      const val = Number(curBrk[c.key] || 0);
                      const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
                      return (
                        <div key={c.key} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem' }}>
                          <span style={{ width: 10, height: 10, borderRadius: '3px', backgroundColor: c.color, flexShrink: 0 }} />
                          <span style={{ color: '#475569' }}>{c.label}:</span>
                          <strong style={{ color: '#0f172a' }}>{val}</strong>
                          <span style={{ fontSize: '0.74rem', color: '#64748b' }}>({pct}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* TAB: HEROES */}
      {activeTab === 'heroes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {[
            { title: 'PLAYER OF THE MATCH', item: heroes.playerOfMatch, bg: '#dc2626', sub: 'Top overall match impact' },
            { title: 'BEST BATTER', item: heroes.bestBatter, bg: '#0d9488', sub: heroes.bestBatter ? `${heroes.bestBatter.runs} R (${heroes.bestBatter.balls} B) • ${heroes.bestBatter.fours}x4 • ${heroes.bestBatter.sixes}x6 • SR ${heroes.bestBatter.sr}` : '' },
            { title: 'BEST BOWLER', item: heroes.bestBowler, bg: '#d97706', sub: heroes.bestBowler ? `${heroes.bestBowler.overs} Ov • ${heroes.bestBowler.maidens} M • ${heroes.bestBowler.runs} R • ${heroes.bestBowler.wickets} W • ECO ${heroes.bestBowler.econ}` : '' }
          ].map((h, i) => (
            <div key={i} style={{ backgroundColor: h.bg, color: '#ffffff', borderRadius: '14px', padding: '1.15rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.5px', opacity: 0.92 }}>{h.title}</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '0.35rem' }}>
                  {h.item?.name || 'Not decided yet'}
                </div>
                {h.item?.teamName && <div style={{ fontSize: '0.82rem', opacity: 0.9 }}>{h.item.teamName}</div>}
                {h.sub && <div style={{ fontSize: '0.8rem', fontWeight: 700, marginTop: '0.45rem' }}>{h.sub}</div>}
              </div>
              <div style={{ width: 56, height: 56, borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.2rem' }}>
                {(h.item?.name || '?').slice(0, 2).toUpperCase()}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: MVP */}
      {activeTab === 'mvp' && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
          <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.85rem' }}>MVP (Most Valuable Player)</div>
          {mvp.length === 0 ? (
            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>No MVP points calculated yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {mvp.map((p, idx) => (
                <div key={p.playerId || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                    <div style={{ width: 38, height: 38, borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem', color: '#0f172a', flexShrink: 0 }}>
                      {(p.name || 'P').slice(0, 2).toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>
                        {p.name} <span style={{ fontWeight: 500, fontSize: '0.78rem', color: '#64748b' }}>({p.teamName})</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums' }}>
                        Bat <strong>{p.batPoints}</strong> + Bowl <strong>{p.bowlPoints}</strong> + Field <strong>{p.fieldPoints}</strong> = <strong style={{ color: '#0d9488' }}>{p.points}</strong>
                      </div>
                    </div>
                  </div>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', border: '1.5px solid #f59e0b', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.8rem', flexShrink: 0 }}>
                    {idx + 1}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: TEAMS */}
      {activeTab === 'teams' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[teams.teamA, teams.teamB].map((t, idx) => (
            <div key={idx} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.15rem', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem' }}>{t?.name || `Team ${idx + 1}`}</div>
              {(!t?.players || t.players.length === 0) ? (
                <div style={{ fontSize: '0.84rem', color: '#64748b' }}>No squad players listed.</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.65rem' }}>
                  {t.players.map((pl, pIdx) => (
                    <div key={pl.id || pIdx} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', backgroundColor: '#ffffff', textAlign: 'center' }}>
                      <div style={{ backgroundColor: '#0f172a', padding: '0.85rem 0.5rem', display: 'flex', justifyContent: 'center' }}>
                        <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: '#1e293b', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem' }}>
                          {(pl.name || 'P').slice(0, 2).toUpperCase()}
                        </div>
                      </div>
                      <div style={{ padding: '0.45rem 0.35rem', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {pl.name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
