'use client';
import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Trophy, Flame, Ribbon, Search, Share2, X, ExternalLink } from 'lucide-react';
import API from '../../services/api';

const PRIVACY_OPTIONS = [
  { key: 'EVERYONE', label: 'Everyone' },
  { key: 'TEAMMATES', label: 'Teammates only' },
  { key: 'ONLY_ME', label: 'Only me' }
];

function groupByMonth(matches = []) {
  const groups = [];
  const map = new Map();
  for (const m of matches) {
    const d = m.matchDate ? new Date(m.matchDate) : null;
    const label = d && !isNaN(d.getTime())
      ? d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : 'Scheduled';
    if (!map.has(label)) {
      const entry = { label, items: [] };
      map.set(label, entry);
      groups.push(entry);
    }
    map.get(label).items.push(m);
  }
  return groups;
}

function formatContrib(match) {
  const c = match?.contribution;
  if (!c || !c.tracked) return 'Player stats not tracked for this match';
  if (String(match?.sport || '').toLowerCase().includes('cricket')) {
    const parts = [];
    if (c.balls > 0 || c.runs > 0) parts.push(`${c.runs} (${c.balls})`);
    if (c.wickets > 0) parts.push(`${c.wickets} wkts`);
    return parts.length > 0 ? parts.join(' • ') : 'Played in XI';
  }
  return `${c.pointsScored ?? c.goals ?? 0} points scored`;
}

export default function PlayerMatchHistorySection({ playerId, isSelf = false }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [subTab, setSubTab] = useState('matches');
  const [sportFilter, setSportFilter] = useState('ALL');
  const [resultFilter, setResultFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('latest');
  const [page, setPage] = useState(1);
  const [selectedMatch, setSelectedMatch] = useState(null);

  const cacheKey = `turfspot_player_hist_${playerId}`;

  const fetchHistory = useCallback(async (pageNum = 1, append = false) => {
    if (!playerId) return;
    if (!append) setLoading(true);
    setError(null);
    try {
      const res = await API.get(`/players/${playerId}/history`, {
        params: {
          sport: sportFilter,
          result: resultFilter,
          search: search.trim() || undefined,
          sort,
          page: pageNum,
          limit: 20
        }
      });
      if (res?.data?.success && res.data.data) {
        const incoming = res.data.data;
        setData((prev) => {
          const next = append && prev
            ? { ...incoming, matches: [...(prev.matches || []), ...(incoming.matches || [])] }
            : incoming;
          if (!append && pageNum === 1 && typeof window !== 'undefined') {
            try { window.localStorage.setItem(cacheKey, JSON.stringify(next)); } catch (e) {}
          }
          return next;
        });
      }
    } catch (err) {
      if (!append && typeof window !== 'undefined') {
        try {
          const cached = window.localStorage.getItem(cacheKey);
          if (cached) {
            setData(JSON.parse(cached));
            setLoading(false);
            return;
          }
        } catch (e) {}
      }
      setError(err?.response?.data?.message || 'Unable to load match history.');
    } finally {
      setLoading(false);
    }
  }, [playerId, sportFilter, resultFilter, search, sort, cacheKey]);

  useEffect(() => {
    setPage(1);
    fetchHistory(1, false);
  }, [fetchHistory]);

  const handleUpdatePrivacy = async (nextPrivacy) => {
    try {
      await API.put(`/players/${playerId}/history-privacy`, { privacySetting: nextPrivacy });
      setData((prev) => (prev ? { ...prev, privacySetting: nextPrivacy } : prev));
    } catch (e) {}
  };

  if (data?.restricted) {
    return (
      <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: 16 }}>
        <h3 style={{ margin: '0 0 0.4rem 0' }}>{data.maskedName || 'Match History Private'}</h3>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>{data.reason || 'Restricted.'}</p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const highlights = data?.highlights || [];
  const matches = data?.matches || [];
  const tournaments = data?.tournaments || [];
  const bestMatchId = stats.bestPerformance?.matchId || null;
  const hasMore = (data?.pagination?.page || 1) < (data?.pagination?.totalPages || 1);
  const grouped = groupByMonth(matches);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Match history &amp; highlights</h3>

      {/* Summary Header */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
        {[
          { label: 'Matches', value: stats.matchesPlayed ?? 0 },
          { label: 'Wins', value: stats.wins ?? 0, color: '#059669' },
          { label: 'Win rate', value: `${stats.winRate ?? 0}%` },
          { label: 'Titles', value: stats.titlesWon ?? 0, color: '#b45309' }
        ].map((c) => (
          <div key={c.label} className="glass-panel" style={{ padding: '0.85rem', borderRadius: 12, textAlign: 'center' }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: c.color || 'var(--text-heading)', fontVariantNumeric: 'tabular-nums' }}>
              {c.value}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Sport Filter Chips */}
      {(data?.sportsPlayed || []).length > 0 && (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {['ALL', ...(data?.sportsPlayed || [])].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSportFilter(sp)}
              className="btn btn-sm"
              style={{
                minHeight: 44,
                borderRadius: 999,
                background: sportFilter === sp ? '#059669' : 'transparent',
                color: sportFilter === sp ? '#fff' : 'var(--text-heading)',
                border: '1px solid var(--border-color)'
              }}
            >
              {sp === 'ALL' ? 'All' : sp}
            </button>
          ))}
        </div>
      )}

      {/* Highlights Carousel */}
      <div>
        <h4 style={{ margin: '0 0 0.65rem 0', fontSize: '0.95rem', fontWeight: 800 }}>Highlights</h4>
        {highlights.length === 0 ? (
          <div className="glass-panel" style={{ padding: '1rem', borderRadius: 12, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Highlights will appear after your first tracked match.
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '0.85rem', overflowX: 'auto', paddingBottom: '0.35rem' }}>
            {highlights.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  if (h.matchId) {
                    const found = matches.find((m) => String(m.matchId) === String(h.matchId));
                    if (found) setSelectedMatch(found);
                    else router.push(`/matches/${h.matchId}`);
                  } else if (h.tournamentId) {
                    router.push(`/tournaments/${h.tournamentId}`);
                  }
                }}
                style={{
                  minWidth: 220,
                  textAlign: 'left',
                  padding: '0.9rem',
                  borderRadius: 14,
                  border: `1px solid ${h.isPersonalBest ? '#eab308' : 'var(--border-color)'}`,
                  backgroundColor: h.isPersonalBest ? '#fefce8' : '#ffffff',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  {h.icon === 'trophy' ? <Trophy size={16} color="#b45309" /> : h.icon === 'flame' ? <Flame size={16} color="#b45309" /> : <Ribbon size={16} color="#059669" />}
                  {h.isPersonalBest && (
                    <span style={{ fontSize: 11, fontWeight: 800, background: '#fef3c7', color: '#92400e', border: '1px solid #f59e0b', borderRadius: 999, padding: '2px 8px' }}>
                      Personal best
                    </span>
                  )}
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>{h.title}</div>
                {h.subtitle && <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 2 }}>{h.subtitle}</div>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Sub Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        {[
          { key: 'matches', label: 'Matches' },
          { key: 'tournaments', label: 'Tournaments' },
          { key: 'stats', label: 'Stats' }
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSubTab(t.key)}
            className="btn btn-sm"
            style={{
              flex: 1,
              minHeight: 44,
              background: subTab === t.key ? '#059669' : 'transparent',
              color: subTab === t.key ? '#fff' : 'var(--text-heading)',
              border: '1px solid var(--border-color)'
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'matches' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 220px', position: 'relative' }}>
              <input
                className="form-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search opponent or tournament..."
              />
            </div>
            <select className="form-input" value={resultFilter} onChange={(e) => setResultFilter(e.target.value)} style={{ width: 140 }}>
              <option value="ALL">All results</option>
              <option value="Won">Won</option>
              <option value="Lost">Lost</option>
              <option value="Tied">Tied</option>
            </select>
            <select className="form-input" value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: 170 }}>
              <option value="latest">Latest</option>
              <option value="best">Best performance</option>
            </select>
          </div>

          {loading && matches.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading matches…</div>
          ) : error && matches.length === 0 ? (
            <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
              <p>{error}</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => fetchHistory(1, false)}>Retry</button>
            </div>
          ) : matches.length === 0 ? (
            <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
              <p style={{ margin: '0 0 0.75rem 0', fontWeight: 700 }}>No matches played yet</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => router.push('/tournaments')}>
                Find a tournament
              </button>
            </div>
          ) : (
            grouped.map((g) => (
              <div key={g.label} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{g.label}</div>
                {g.items.map((m) => {
                  const isWin = String(m.result || '').startsWith('Won');
                  const isBest = bestMatchId && String(m.matchId) === String(bestMatchId);
                  return (
                    <button
                      key={m.matchId || m.id}
                      type="button"
                      onClick={() => (m.isLive ? router.push(`/matches/${m.matchId}`) : setSelectedMatch(m))}
                      style={{
                        textAlign: 'left',
                        padding: '1rem',
                        borderRadius: 12,
                        border: `1px solid ${isWin ? '#10b981' : 'var(--border-color)'}`,
                        borderLeftWidth: isWin ? 4 : 1,
                        background: '#ffffff',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <span style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>
                          {m.matchDate ? new Date(m.matchDate).toLocaleDateString() : 'Date TBD'} • {m.sport}
                        </span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {isBest && (
                            <span style={{ fontSize: 11, fontWeight: 800, background: '#fef3c7', color: '#92400e', border: '1px solid #f59e0b', borderRadius: 999, padding: '2px 8px' }}>
                              Highlight
                            </span>
                          )}
                          <span style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: isWin ? '#ecfdf5' : '#f1f5f9', color: isWin ? '#065f46' : '#334155', border: `1px solid ${isWin ? '#10b981' : '#cbd5e1'}` }}>
                            {m.result}
                          </span>
                        </div>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                        {m.teamA?.name} {m.scoreA ?? 0} vs {m.teamB?.name} {m.scoreB ?? 0}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 4 }}>
                        {m.tournamentName} • {m.stage}
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: m.contribution?.tracked ? '#059669' : '#64748b', marginTop: 4 }}>
                        {formatContrib(m)}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}

          {hasMore && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                const nextP = page + 1;
                setPage(nextP);
                fetchHistory(nextP, true);
              }}
            >
              Load more matches
            </button>
          )}
        </div>
      )}

      {subTab === 'tournaments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {tournaments.length === 0 ? (
            <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No tournament appearances recorded yet.
            </div>
          ) : (
            tournaments.map((t) => (
              <div key={t.id} className="glass-panel" style={{ padding: '1rem', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 800 }}>{t.name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {t.sport} • Team: {t.teamName} • {t.matchesPlayed}M ({t.wins}W-{t.losses}L)
                  </div>
                </div>
                <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 999, background: '#ecfdf5', color: '#065f46', border: '1px solid #10b981' }}>
                  {t.finalStatus}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'stats' && (
        <div className="glass-panel" style={{ padding: '1rem', borderRadius: 12 }}>
          <h4 style={{ margin: '0 0 0.75rem 0' }}>Sport-wise Summary</h4>
          {(stats.sportBreakdown || []).length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No completed matches yet.</p>
          ) : (
            <table className="data-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Sport</th>
                  <th>Matches</th>
                  <th>Wins</th>
                  <th>Losses</th>
                  <th>Runs / Pts</th>
                </tr>
              </thead>
              <tbody>
                {stats.sportBreakdown.map((r) => (
                  <tr key={r.sport}>
                    <td>{r.sport}</td>
                    <td>{r.matches}</td>
                    <td>{r.wins}</td>
                    <td>{r.losses}</td>
                    <td>{r.runs > 0 ? `${r.runs}R / ${r.wickets}W` : `${r.points} pts`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {isSelf && (
        <div className="glass-panel" style={{ padding: '1rem', borderRadius: 12 }}>
          <div style={{ fontWeight: 800, fontSize: '0.9rem', marginBottom: 8 }}>Show my match history to others</div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {PRIVACY_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleUpdatePrivacy(opt.key)}
                className="btn btn-sm"
                style={{
                  border: `1px solid ${(data?.privacySetting || 'EVERYONE') === opt.key ? '#059669' : 'var(--border-color)'}`,
                  background: (data?.privacySetting || 'EVERYONE') === opt.key ? '#ecfdf5' : 'transparent',
                  color: (data?.privacySetting || 'EVERYONE') === opt.key ? '#065f46' : 'var(--text-heading)'
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedMatch && (
        <div
          onClick={() => setSelectedMatch(null)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 520, backgroundColor: '#fff', borderRadius: 16, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h4 style={{ margin: 0 }}>{selectedMatch.tournamentName}</h4>
                <div style={{ fontSize: '0.82rem', color: '#475569' }}>{selectedMatch.stage} • {selectedMatch.sport}</div>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedMatch(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '0.85rem', borderRadius: 12, border: '1px solid #e2e8f0', textAlign: 'center', marginBottom: 12 }}>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                {selectedMatch.teamA?.name} {selectedMatch.scoreA ?? 0} — {selectedMatch.scoreB ?? 0} {selectedMatch.teamB?.name}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#059669' }}>{selectedMatch.result}</div>
            </div>
            <div style={{ marginBottom: 12, fontSize: '0.9rem' }}>
              <strong>Your performance:</strong> {formatContrib(selectedMatch)}
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const id = selectedMatch.matchId;
                  setSelectedMatch(null);
                  router.push(`/matches/${id}`);
                }}
              >
                <ExternalLink size={14} /> View full scorecard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

