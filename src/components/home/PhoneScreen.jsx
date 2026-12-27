'use client';
import React, { useEffect, useState } from 'react';
import {
  Trophy, Radio, CheckCircle2, ChevronRight, Share2, Award, Plus, Minus, Shield
} from 'lucide-react';

export const PHONE_SCREEN_DESCRIPTIONS = {
  overview: 'Tournament overview showing Dihor Premier League, Semi final Live tile, upcoming ties, and View bracket button.',
  create: 'Tournament stage builder with team count steppers 16 to 8 to 4 to 2 and advancing rules.',
  pickleball: 'Live pickleball scorer with Andheri Aces 10, Bandra Smashers 7, serve side indicator, and +1 Point control.',
  cricket: 'Live cricket scorecard showing Dihor Daredevils 116 for 3 in 13.6 overs, this-over ball dots, and batters.',
  standings: 'Live tournament standings with qualified rows in light green, eliminated rows muted, and Qualified for Semi final toast.',
  bracket: 'Knockout bracket showing Quarter final winners advancing into Semi final and Final.',
  champion: 'Final results screen with Champion, Runner-up, Third place podium, and Share results button.',
  profile: 'Player profile showing career matches, runs, wickets, match history, and earned milestone badges.'
};

export default function PhoneScreen({
  mode = 'overview',
  reducedMotion = false,
  isLight = true,
  storyProgress = 0
}) {
  const [pbTick, setPbTick] = useState(0);
  const [crTick, setCrTick] = useState(0);
  const [ovTick, setOvTick] = useState(0);
  const [standingsFlipped, setStandingsFlipped] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    if (mode === 'overview') {
      const iv = setInterval(() => setOvTick((t) => (t + 1) % 3), 2600);
      return () => clearInterval(iv);
    }
    if (mode === 'pickleball') {
      const iv = setInterval(() => setPbTick((t) => (t + 1) % 3), 2400);
      return () => clearInterval(iv);
    }
    if (mode === 'cricket') {
      const iv = setInterval(() => setCrTick((t) => (t + 1) % 4), 1800);
      return () => clearInterval(iv);
    }
    if (mode === 'standings') {
      const t = setTimeout(() => setStandingsFlipped(true), 700);
      return () => clearTimeout(t);
    }
    setStandingsFlipped(false);
  }, [mode, reducedMotion]);

  const cardBg = isLight ? '#FFFFFF' : '#1E293B';
  const surfaceBg = isLight ? '#F8FAFC' : '#0F172A';
  const textMain = isLight ? '#0A0F0D' : '#F4F1E6';
  const textMuted = isLight ? '#475569' : '#94A3B8';
  const borderCol = isLight ? '#E2E8F0' : 'rgba(255,255,255,0.12)';

  const HeaderBar = ({ title, rightBadge }) => (
    <div style={{ padding: '10px 14px', borderBottom: `1px solid ${borderCol}`, backgroundColor: cardBg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: '13px', fontWeight: 800, color: textMain }}>{title}</span>
      {rightBadge}
    </div>
  );

  const BottomAction = ({ label, icon = null, accent = '#059669' }) => (
    <div style={{ padding: '10px 14px 14px 14px', marginTop: 'auto', borderTop: `1px solid ${borderCol}`, backgroundColor: cardBg }}>
      <div style={{ backgroundColor: accent, color: '#FFFFFF', borderRadius: '10px', padding: '11px 12px', textAlign: 'center', fontWeight: 800, fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
        {icon}
        <span>{label}</span>
      </div>
    </div>
  );

  if (mode === 'overview') {
    const ovRuns = ovTick === 0 ? 84 : ovTick === 1 ? 88 : 94;
    const ovOvers = ovTick === 0 ? '8.4' : ovTick === 1 ? '8.5' : '9.0';
    const overDots = ['1', '4', '0', ...(ovTick >= 1 ? ['4'] : []), ...(ovTick >= 2 ? ['6'] : [])];
    const deliveries = [
      { ball: '8.4', txt: 'Rohit sweeps past square leg', badge: '4', col: '#059669' },
      { ball: '8.5', txt: 'Lofted straight over long-on', badge: '6', col: '#FF3B30' },
      { ball: '8.3', txt: 'Quick single to mid-wicket', badge: '1', col: '#0F766E' }
    ];

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: surfaceBg, color: textMain, fontVariantNumeric: 'tabular-nums' }}>
        <HeaderBar
          title="Dihor Premier League"
          rightBadge={
            <span style={{ fontSize: '10px', fontWeight: 800, color: '#047857', backgroundColor: 'rgba(198,244,50,0.35)', padding: '2px 7px', borderRadius: '999px' }}>
              Active
            </span>
          }
        />
        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, overflow: 'hidden' }}>
          {/* Live Tile */}
          <div style={{ backgroundColor: '#047857', color: '#FFFBEF', borderRadius: '12px', padding: '10px 12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, opacity: 0.9 }}>Semi final • Match 13</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 800, color: '#0A0F0D', backgroundColor: '#C6F432', padding: '2px 7px', borderRadius: '999px' }}>
                <Radio size={10} /> Live
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 800, marginBottom: '3px' }}>
              <span>Super Kings</span>
              <span>{ovRuns}/2 ({ovOvers})</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', opacity: 0.9 }}>
              <span>Daredevils</span>
              <span>Yet to bat</span>
            </div>
          </div>

          {/* Up Next */}
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '10px', color: textMuted, fontWeight: 700 }}>Up next • Semi final 2</div>
              <div style={{ fontSize: '12px', fontWeight: 700 }}>Warriors vs Ketan XI</div>
            </div>
            <ChevronRight size={14} color={textMuted} />
          </div>

          {/* This Over + Sparkline */}
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '8px 10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: textMuted }}>This over</span>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#047857' }}>CRR 10.44</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '4px' }}>
                {overDots.map((d, i) => (
                  <span
                    key={i}
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '10px',
                      fontWeight: 800,
                      backgroundColor: d === '6' ? '#FF3B30' : d === '4' ? '#047857' : surfaceBg,
                      color: d === '6' || d === '4' ? '#FFFBEF' : textMain,
                      border: `1px solid ${borderCol}`
                    }}
                  >
                    {d}
                  </span>
                ))}
              </div>
              <svg width="72" height="22" viewBox="0 0 72 22" aria-hidden="true">
                <polyline
                  fill="none"
                  stroke="#0E9F6E"
                  strokeWidth="2"
                  strokeLinecap="round"
                  points="2,18 16,14 30,15 44,9 58,10 70,4"
                />
              </svg>
            </div>
          </div>

          {/* Ball by ball last 3 deliveries */}
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div style={{ fontSize: '10px', fontWeight: 800, color: textMuted }}>Ball by ball</div>
            {deliveries.map((del) => (
              <div key={del.ball} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '10.5px' }}>
                <span style={{ color: textMuted, fontWeight: 700 }}>{del.ball}</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{del.txt}</span>
                <span style={{ width: '18px', height: '18px', borderRadius: '4px', backgroundColor: del.col, color: '#FFFBEF', fontSize: '10px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {del.badge}
                </span>
              </div>
            ))}
          </div>
        </div>
        <BottomAction label="View bracket" icon={<Trophy size={14} />} />
      </div>
    );
  }

  if (mode === 'create') {
    const stages = [
      { name: 'League stage', count: 16, rule: 'Top 8 advance' },
      { name: 'Quarter final', count: 8, rule: '4 matches' },
      { name: 'Semi final', count: 4, rule: '2 matches' },
      { name: 'Final', count: 2, rule: 'Champion' }
    ];
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: surfaceBg, color: textMain, fontVariantNumeric: 'tabular-nums' }}>
        <HeaderBar title="Set up stages" rightBadge={<span style={{ fontSize: '10px', fontWeight: 700, color: '#047857' }}>15 Fixtures</span>} />
        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '7px', flex: 1, overflow: 'hidden' }}>
          {stages.map((st, idx) => (
            <div key={st.name} style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 800 }}>{st.name}</div>
                <div style={{ fontSize: '9.5px', color: textMuted }}>{st.rule}</div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', backgroundColor: surfaceBg, border: `1px solid ${borderCol}`, borderRadius: '8px', padding: '3px 7px' }}>
                <Minus size={10} color={textMuted} />
                <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#047857', minWidth: '16px', textAlign: 'center' }}>{st.count}</span>
                <Plus size={10} color={idx === 0 ? '#047857' : textMuted} />
              </div>
            </div>
          ))}
          {/* Group A Mini-Table Preview */}
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '8px 10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 800, color: textMuted, marginBottom: '4px' }}>
              <span>Group A preview</span>
              <span>4 Teams</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 700 }}>
              <span>Super Kings • Daredevils</span>
              <span style={{ color: '#047857' }}>Top 2</span>
            </div>
          </div>
        </div>
        <BottomAction label="Generate fixtures" />
      </div>
    );
  }

  if (mode === 'pickleball') {
    const scoreA = 9 + (pbTick >= 1 ? 1 : 0);
    const scoreB = 7 + (pbTick === 2 ? 1 : 0);
    const server = pbTick === 2 ? 'B' : 'A';
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: surfaceBg, color: textMain, fontVariantNumeric: 'tabular-nums' }}>
        <HeaderBar
          title="Court 2 • Semi final"
          rightBadge={<span style={{ fontSize: '10px', fontWeight: 800, color: '#DC2626', display: 'inline-flex', alignItems: 'center', gap: '3px' }}><Radio size={10} /> Live</span>}
        />
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '12px', padding: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '999px', backgroundColor: server === 'A' ? '#F2C230' : 'transparent', border: '1px solid #F2C230' }} />
                <span style={{ fontSize: '13px', fontWeight: 800 }}>Andheri Aces</span>
              </div>
              <span style={{ fontSize: '24px', fontWeight: 900, color: '#059669' }}>{scoreA}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '999px', backgroundColor: server === 'B' ? '#F2C230' : 'transparent', border: '1px solid #F2C230' }} />
                <span style={{ fontSize: '13px', fontWeight: 800 }}>Bandra Smashers</span>
              </div>
              <span style={{ fontSize: '24px', fontWeight: 900 }}>{scoreB}</span>
            </div>
            <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: `1px solid ${borderCol}`, fontSize: '11px', color: textMuted, display: 'flex', justifyContent: 'space-between' }}>
              <span>Game 1 of 3</span>
              <span>Server: {server === 'A' ? 'Right box' : 'Left box'}</span>
            </div>
          </div>

          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '12px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div style={{ fontSize: '10px', fontWeight: 800, color: textMuted }}>Last 3 rallies</div>
            <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between' }}>
              <span>R14 • Kitchen dink winner</span><span style={{ fontWeight: 700, color: '#047857' }}>Aces</span>
            </div>
            <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between' }}>
              <span>R13 • Side-out fault</span><span style={{ fontWeight: 700 }}>Smashers</span>
            </div>
          </div>
        </div>
        <BottomAction label="+1 Point • Andheri Aces" />
      </div>
    );
  }

  if (mode === 'cricket') {
    const baseBalls = ['1', '4', '0', '6'];
    const extra = crTick >= 1 ? ['1'] : [];
    const extra2 = crTick >= 2 ? ['4'] : [];
    const balls = [...baseBalls, ...extra, ...extra2];
    const runs = 112 + (crTick >= 1 ? 1 : 0) + (crTick >= 2 ? 4 : 0);
    const ov = crTick === 0 ? '13.4' : crTick === 1 ? '13.5' : '14.0';

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: surfaceBg, color: textMain, fontVariantNumeric: 'tabular-nums' }}>
        <HeaderBar title="Cricket Scorecard" rightBadge={<span style={{ fontSize: '10px', fontWeight: 700, color: '#059669' }}>1st Inn</span>} />
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '12px', padding: '12px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: textMuted }}>Dihor Daredevils</div>
            <div style={{ fontSize: '26px', fontWeight: 900, lineHeight: 1.15, marginTop: '2px' }}>
              {runs}/3 <span style={{ fontSize: '13px', fontWeight: 600, color: textMuted }}>({ov} ov)</span>
            </div>
            <div style={{ display: 'flex', gap: '5px', marginTop: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: textMuted, marginRight: '2px' }}>This over</span>
              {balls.map((b, i) => (
                <span
                  key={i}
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: 800,
                    backgroundColor: b === '4' ? '#059669' : b === '6' ? '#DC2626' : surfaceBg,
                    color: b === '4' || b === '6' ? '#FFFFFF' : textMain,
                    border: `1px solid ${borderCol}`
                  }}
                >
                  {b}
                </span>
              ))}
            </div>
          </div>

          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '12px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: textMuted }}>
              <span>Batters</span>
              <span>R (B)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 800 }}>
              <span>Neel Mpl *</span>
              <span>{48 + (crTick >= 2 ? 4 : 0)} (27)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
              <span>Harsh Shah</span>
              <span>31 (19)</span>
            </div>
          </div>
        </div>
        <BottomAction label="Full scorecard" />
      </div>
    );
  }

  if (mode === 'standings') {
    const rows = standingsFlipped
      ? [
          { rank: 1, name: 'Super Kings', m: 4, w: 3, nrr: '+4.657', pts: 7, status: 'Qualified', qual: true },
          { rank: 2, name: 'Daredevils', m: 4, w: 3, nrr: '+1.309', pts: 6, status: 'Qualified', qual: true },
          { rank: 3, name: 'Warriors', m: 4, w: 2, nrr: '+0.263', pts: 4, status: 'Eliminated', qual: false },
          { rank: 4, name: 'Ketan XI', m: 4, w: 2, nrr: '-1.043', pts: 4, status: 'Eliminated', qual: false }
        ]
      : [
          { rank: 1, name: 'Super Kings', m: 4, w: 3, nrr: '+4.657', pts: 7, status: 'Qualified', qual: true },
          { rank: 2, name: 'Warriors', m: 4, w: 2, nrr: '+0.263', pts: 4, status: 'In contention', qual: true },
          { rank: 3, name: 'Daredevils', m: 3, w: 2, nrr: '+0.850', pts: 4, status: 'In contention', qual: false },
          { rank: 4, name: 'Ketan XI', m: 4, w: 2, nrr: '-1.043', pts: 4, status: 'Eliminated', qual: false }
        ];

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: surfaceBg, color: textMain, fontVariantNumeric: 'tabular-nums' }}>
        <HeaderBar title="Standings & results" rightBadge={<span style={{ fontSize: '10px', fontWeight: 700, color: '#047857' }}>Top 2 advance</span>} />
        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '7px', flex: 1, overflow: 'hidden' }}>
          {standingsFlipped && (
            <div style={{ padding: '6px 9px', borderRadius: '8px', backgroundColor: '#047857', color: '#FFFBEF', fontSize: '10.5px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
              <CheckCircle2 size={12} /> Daredevils qualified for Semi final
            </div>
          )}
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '20px 1fr 22px 46px 26px', padding: '7px 9px', fontSize: '9.5px', fontWeight: 800, color: textMuted, borderBottom: `1px solid ${borderCol}` }}>
              <span>#</span><span>Team</span><span style={{ textAlign: 'center' }}>W</span><span style={{ textAlign: 'right' }}>NRR</span><span style={{ textAlign: 'right' }}>Pt</span>
            </div>
            {rows.map((r, idx) => (
              <React.Fragment key={r.name}>
                {idx === 2 && (
                  <div style={{ borderTop: '2px dashed #047857', padding: '2px 9px', fontSize: '9px', fontWeight: 800, color: '#047857', backgroundColor: isLight ? '#ECFDF5' : 'rgba(5,150,105,0.12)' }}>
                    Qualification line • Semi final
                  </div>
                )}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '20px 1fr 22px 46px 26px',
                    alignItems: 'center',
                    padding: '7px 9px',
                    fontSize: '10.5px',
                    backgroundColor: r.qual ? (isLight ? '#F0FDF4' : 'rgba(5,150,105,0.16)') : 'transparent',
                    color: !r.qual ? textMuted : textMain,
                    borderBottom: `1px solid ${borderCol}`,
                    transition: 'all 0.35s ease'
                  }}
                >
                  <span style={{ fontWeight: 800, color: r.qual ? '#047857' : textMuted }}>{r.rank}</span>
                  <div>
                    <div style={{ fontWeight: 700 }}>{r.name}</div>
                    <div style={{ fontSize: '9px', fontWeight: 700, color: r.qual ? '#047857' : textMuted }}>{r.status}</div>
                  </div>
                  <span style={{ textAlign: 'center' }}>{r.w}</span>
                  <span style={{ textAlign: 'right', color: r.nrr.startsWith('+') ? '#047857' : '#FF3B30', fontWeight: 700 }}>{r.nrr}</span>
                  <span style={{ textAlign: 'right', fontWeight: 800 }}>{r.pts}</span>
                </div>
              </React.Fragment>
            ))}
          </div>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '7px 10px', display: 'flex', justifyContent: 'space-between', fontSize: '10.5px' }}>
            <span style={{ color: textMuted, fontWeight: 700 }}>Next fixture</span>
            <span style={{ fontWeight: 700 }}>SF 1 • Super Kings vs Daredevils</span>
          </div>
        </div>
        <BottomAction label="View full table" />
      </div>
    );
  }

  if (mode === 'bracket') {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: surfaceBg, color: textMain }}>
        <HeaderBar title="Knockout bracket" rightBadge={<span style={{ fontSize: '10px', fontWeight: 700, color: '#059669' }}>Final set</span>} />
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '10px' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: textMuted, marginBottom: '4px' }}>Semi final 1 • Completed</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 800, color: '#047857' }}>
              <span>Super Kings</span><span>Won by 18 runs</span>
            </div>
          </div>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '10px' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: textMuted, marginBottom: '4px' }}>Semi final 2 • Completed</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 800, color: '#047857' }}>
              <span>Daredevils</span><span>Won by 5 wkts</span>
            </div>
          </div>
          <div style={{ backgroundColor: '#047857', color: '#FFFBEF', borderRadius: '10px', padding: '12px' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: '#FFB020', marginBottom: '4px' }}>Grand Final</div>
            <div style={{ fontSize: '13px', fontWeight: 800 }}>Super Kings vs Daredevils</div>
          </div>
        </div>
        <BottomAction label="Open Final match" />
      </div>
    );
  }

  if (mode === 'champion') {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: surfaceBg, color: textMain }}>
        <HeaderBar title="Final results" rightBadge={<Trophy size={14} color="#D9A441" />} />
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          <div style={{ backgroundColor: '#064E3B', color: '#FFFBEF', borderRadius: '12px', padding: '14px', textAlign: 'center', border: '1px solid #FFB020' }}>
            <Trophy size={26} color="#FFB020" style={{ margin: '0 auto 6px auto' }} />
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#FFB020', letterSpacing: '0.06em' }}>CHAMPION • 1ST</div>
            <div style={{ fontSize: '16px', fontWeight: 900, marginTop: '2px' }}>Super Kings</div>
          </div>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: textMuted }}>RUNNER-UP • 2ND</div>
              <div style={{ fontSize: '13px', fontWeight: 800 }}>Daredevils</div>
            </div>
            <Shield size={16} color={textMuted} />
          </div>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: textMuted }}>THIRD PLACE • 3RD</div>
              <div style={{ fontSize: '13px', fontWeight: 800 }}>Warriors</div>
            </div>
            <Award size={16} color={textMuted} />
          </div>
        </div>
        <BottomAction label="Share results" icon={<Share2 size={14} />} />
      </div>
    );
  }

  // 'profile' mode
  const mult = Math.max(0.4, Math.min(1, 0.5 + storyProgress * 0.5));
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: surfaceBg, color: textMain, fontVariantNumeric: 'tabular-nums' }}>
      <HeaderBar title="Player profile" rightBadge={<span style={{ fontSize: '10px', fontWeight: 700, color: '#059669' }}>Verified</span>} />
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, overflow: 'hidden' }}>
        <div style={{ backgroundColor: '#064E3B', borderRadius: '12px', padding: '11px', color: '#FFFBEF' }}>
          <div style={{ fontSize: '14px', fontWeight: 800 }}>Samkit Shah</div>
          <div style={{ fontSize: '10px', opacity: 0.85, marginBottom: '8px' }}>Mumbai • RHB | Off-break</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            {[
              { l: 'Matches', v: Math.round(18 * mult) },
              { l: 'Runs', v: Math.round(412 * mult) },
              { l: 'Wickets', v: Math.round(14 * mult) }
            ].map((x) => (
              <div key={x.l} style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: '8px', padding: '6px', textAlign: 'center' }}>
                <div style={{ fontSize: '14px', fontWeight: 800 }}>{x.v}</div>
                <div style={{ fontSize: '9px', opacity: 0.9 }}>{x.l}</div>
              </div>
            ))}
          </div>
        </div>
        {/* Recent Form Strip */}
        <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '7px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: textMuted }}>Recent form</span>
          <div style={{ display: 'flex', gap: '4px' }}>
            {['W', 'W', 'L', 'W'].map((r, i) => (
              <span key={i} style={{ width: '18px', height: '18px', borderRadius: '4px', backgroundColor: r === 'W' ? '#047857' : '#FF3B30', color: '#FFFBEF', fontSize: '9.5px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {r}
              </span>
            ))}
          </div>
        </div>
        <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 800 }}>Recent match history</div>
          <div style={{ fontSize: '10.5px', display: 'flex', justifyContent: 'space-between' }}>
            <span>vs Warriors</span>
            <span style={{ fontWeight: 700, color: '#047857' }}>64 (29) • Won</span>
          </div>
          <div style={{ fontSize: '10.5px', display: 'flex', justifyContent: 'space-between' }}>
            <span>vs Daredevils</span>
            <span style={{ fontWeight: 700 }}>38 (18) • Won</span>
          </div>
        </div>
        <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '7px 10px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10.5px', fontWeight: 700 }}>
          <Award size={14} color="#FFB020" /> Player of the Match (2) • Half-Centurion
        </div>
      </div>
      <BottomAction label="View full profile" />
    </div>
  );
}
