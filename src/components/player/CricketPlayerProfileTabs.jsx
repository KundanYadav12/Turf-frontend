'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { Award, Shield, Users, Image as ImageIcon, User, BarChart3, Calendar, Trophy } from 'lucide-react';

const TABS = [
  { key: 'matches', label: 'Matches' },
  { key: 'stats', label: 'Stats' },
  { key: 'awards', label: 'Awards' },
  { key: 'badges', label: 'Badges' },
  { key: 'teams', label: 'Teams' },
  { key: 'photos', label: 'Photos' },
  { key: 'connections', label: 'Connections' },
  { key: 'profile', label: 'Profile' }
];

export default function CricketPlayerProfileTabs({ playerId }) {
  const [activeTab, setActiveTab] = useState('matches');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!playerId) return;
    let active = true;
    setLoading(true);
    axios.get(`/api/players/${playerId}/cricket-profile`)
      .then((res) => {
        if (active && res.data?.success) setData(res.data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [playerId]);

  const summary = data?.summary || { matches: 0, runs: 0, wickets: 0 };
  const stats = data?.stats || {};
  const matches = data?.matches || [];
  const awards = data?.awards || [];
  const badges = data?.badges || [];
  const teams = data?.teams || [];
  const photos = data?.photos || [];
  const connections = data?.connections || [];
  const p = data?.player || {};

  const fmtDate = (d) => {
    if (!d) return '–';
    try {
      return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
    } catch {
      return String(d);
    }
  };

  return (
    <div style={{ marginBottom: '2rem', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(15,23,42,0.06)', color: '#0f172a' }}>
      {/* Top 3 Cricket Summary Boxes */}
      <div style={{ background: 'linear-gradient(135deg, #065f46 0%, #0d9488 100%)', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', color: '#ffffff' }}>
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', opacity: 0.85 }}>
            Cricket Career Overview
          </div>
          <div style={{ fontSize: '0.92rem', fontWeight: 600, marginTop: '0.2rem' }}>
            {p.battingStyle || 'RHB'} &nbsp;|&nbsp; {p.bowlingStyle || 'Right-arm Medium'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {[
            { label: 'Matches', value: summary.matches ?? 0 },
            { label: 'Runs', value: summary.runs ?? 0 },
            { label: 'Wickets', value: summary.wickets ?? 0 }
          ].map((box) => (
            <div key={box.label} style={{ minWidth: 84, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: '10px', padding: '0.55rem 0.9rem', textAlign: 'center', backdropFilter: 'blur(4px)' }}>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{box.value}</div>
              <div style={{ fontSize: '0.72rem', opacity: 0.9, marginTop: '0.15rem', fontWeight: 600 }}>{box.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 8-Tab Navigation Strip */}
      <div style={{ display: 'flex', overflowX: 'auto', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', padding: '0 0.5rem' }}>
        {TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              style={{
                padding: '0.85rem 1.05rem',
                border: 'none',
                borderBottom: active ? '2.5px solid #0d9488' : '2.5px solid transparent',
                backgroundColor: 'transparent',
                color: active ? '#0d9488' : '#475569',
                fontWeight: active ? 800 : 600,
                fontSize: '0.88rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div style={{ padding: '1.25rem' }}>
        {loading && !data ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b', fontSize: '0.9rem' }}>
            Loading Cricket profile...
          </div>
        ) : activeTab === 'matches' ? (
          matches.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>
              No Cricket matches recorded for this player yet.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: '1rem' }}>
              {matches.map((m, i) => (
                <Link
                  key={`${m.matchUuid}-${i}`}
                  href={`/matches/${m.matchUuid}`}
                  style={{ textDecoration: 'none', color: 'inherit', display: 'block', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.95rem', backgroundColor: '#ffffff', boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.seriesName}
                    </div>
                    <span style={{ padding: '0.15rem 0.5rem', borderRadius: '10px', backgroundColor: '#1e1b18', color: '#ffffff', fontSize: '0.7rem', fontWeight: 700, flexShrink: 0 }}>
                      {m.status === 'COMPLETED' ? 'Past' : m.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: '0.15rem' }}>
                    {[m.venueName, m.city, fmtDate(m.matchDate), `${m.totalOvers} Ov.`].filter(Boolean).join(', ')}
                  </div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '0.65rem' }}>
                    {m.stage}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontVariantNumeric: 'tabular-nums' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700 }}>
                      <span style={{ color: '#0f172a', textTransform: 'uppercase' }}>{m.teamA?.name}</span>
                      <span>{m.teamA?.runs}/{m.teamA?.wickets} <span style={{ color: '#64748b', fontWeight: 500, fontSize: '0.76rem' }}>({m.teamA?.overs})</span></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
                      <span style={{ color: '#475569', textTransform: 'uppercase' }}>{m.teamB?.name}</span>
                      <span>{m.teamB?.runs}/{m.teamB?.wickets} <span style={{ color: '#64748b', fontWeight: 500, fontSize: '0.76rem' }}>({m.teamB?.overs})</span></span>
                    </div>
                  </div>
                  {m.resultSummary && (
                    <div style={{ marginTop: '0.6rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                      {m.resultSummary}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )
        ) : activeTab === 'stats' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))', gap: '0.75rem' }}>
            {[
              { label: 'Matches', val: stats.matches ?? 0 },
              { label: 'Innings (Bat)', val: stats.innings ?? 0 },
              { label: 'Runs', val: stats.runs ?? 0 },
              { label: 'High Score', val: stats.highScore ?? 0 },
              { label: 'Bat Avg', val: stats.avg ?? '0.00' },
              { label: 'Strike Rate', val: stats.sr ?? '0.00' },
              { label: 'Fours', val: stats.fours ?? 0 },
              { label: 'Sixes', val: stats.sixes ?? 0 },
              { label: "50's", val: stats.fifties ?? 0 },
              { label: "100's", val: stats.hundreds ?? 0 },
              { label: 'Innings (Bowl)', val: stats.bowlInnings ?? 0 },
              { label: 'Overs', val: stats.overs ?? '0.0' },
              { label: 'Wickets', val: stats.wickets ?? 0 },
              { label: 'Economy', val: stats.econ ?? '0.00' },
              { label: 'Bowl Avg', val: stats.bowlAvg ?? '0.00' },
              { label: 'Catches', val: stats.catches ?? 0 },
              { label: 'Stumpings', val: stats.stumpings ?? 0 },
              { label: 'Run Outs', val: stats.runOuts ?? 0 }
            ].map((s) => (
              <div key={s.label} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.85rem 0.65rem', textAlign: 'center', backgroundColor: '#f8fafc' }}>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>{s.val}</div>
                <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569', marginTop: '0.2rem' }}>{s.label}</div>
              </div>
            ))}
          </div>
        ) : activeTab === 'awards' ? (
          awards.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>No awards won yet.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '0.85rem' }}>
              {awards.map((a) => (
                <div key={a.id} style={{ border: '1px solid #fde68a', backgroundColor: '#fffbeb', borderRadius: '12px', padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, color: '#b45309', fontSize: '0.9rem' }}>
                    <Trophy size={16} /> {a.awardName}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '0.25rem' }}>{a.tournamentName}</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', marginTop: '0.4rem' }}>{a.statValue}</div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'badges' ? (
          badges.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>Play matches to unlock Cricket milestone badges.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))', gap: '0.85rem' }}>
              {badges.map((b) => (
                <div key={b.key} style={{ border: '1px solid #a7f3d0', backgroundColor: '#ecfdf5', borderRadius: '12px', padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', backgroundColor: '#0d9488', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Award size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#065f46' }}>{b.title}</div>
                    <div style={{ fontSize: '0.76rem', color: '#047857' }}>{b.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'teams' ? (
          teams.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>Not a member of any team yet.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: '0.9rem' }}>
              {teams.map((t) => (
                <Link
                  key={t.teamId}
                  href={`/teams/${t.teamUuid || t.teamId}`}
                  style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '0.85rem', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.9rem', backgroundColor: '#ffffff' }}
                >
                  <div style={{ width: 48, height: 48, borderRadius: '10px', backgroundColor: '#0d9488', color: '#ffffff', fontWeight: 800, fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {(t.name || 'TM').slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.name}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b', fontStyle: 'italic', marginTop: '0.1rem' }}>
                      Since {fmtDate(t.sinceDate)}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#334155', fontWeight: 600, marginTop: '0.3rem', fontVariantNumeric: 'tabular-nums' }}>
                      Played <strong>{t.played}</strong> &nbsp; Won <strong>{t.won}</strong> &nbsp; Lost <strong>{t.lost}</strong>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : activeTab === 'photos' ? (
          photos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>No photos uploaded yet.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.85rem' }}>
              {photos.map((ph, idx) => (
                <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', backgroundColor: '#f8fafc' }}>
                  <img src={ph.url} alt={ph.caption} style={{ width: '100%', height: 140, objectFit: 'cover', display: 'block' }} />
                  <div style={{ padding: '0.45rem 0.6rem', fontSize: '0.75rem', fontWeight: 600, color: '#334155', textAlign: 'center' }}>{ph.caption}</div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'connections' ? (
          connections.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>No teammate connections found yet.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: '0.85rem' }}>
              {connections.map((c) => (
                <Link
                  key={c.id}
                  href={`/players/${c.id}`}
                  style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.8rem', backgroundColor: '#ffffff' }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#0d9488', flexShrink: 0 }}>
                    {(c.fullName || 'P').slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.fullName}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{c.teamName}{c.city ? ` • ${c.city}` : ''}</div>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))', gap: '0.85rem' }}>
            {[
              { label: 'Full Name', value: p.fullName || '–' },
              { label: 'Username', value: p.username ? `@${p.username}` : '–' },
              { label: 'City', value: p.city || 'India' },
              { label: 'Batting Style', value: p.battingStyle || 'RHB' },
              { label: 'Bowling Style', value: p.bowlingStyle || 'Right-arm Medium' },
              { label: 'Preferred Hand', value: p.preferredHandFoot || 'Right' },
              { label: 'Primary Position', value: p.primaryPosition || 'All-Rounder' },
              { label: 'Experience Level', value: p.experienceLevel || 'Club' },
              { label: 'Jersey Number', value: p.jerseyNumber || '–' }
            ].map((item) => (
              <div key={item.label} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 0.9rem', backgroundColor: '#f8fafc' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{item.label}</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>{item.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

