'use client';

import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useParams, useSearchParams } from 'next/navigation';
import { socket } from '../../../../services/socket';
import { YellowPickleballIcon } from '../../../../components/streaming/LiveStreamManagerModal';
import { getStreamAdsApi } from '../../../../services/advertisementService';
import { StreamCornerLogo } from '../../../../components/streaming/StreamCornerLogo';

const OVERLAY_THEMES = {
  modern_dark: {
    barBg: 'rgba(15, 23, 42, 0.90)',
    headerBg: 'rgba(0, 0, 0, 0.45)',
    border: '1.5px solid rgba(255, 255, 255, 0.18)',
    shadow: '0 14px 36px rgba(0, 0, 0, 0.65), 0 0 18px rgba(16, 185, 129, 0.22)',
    titleColor: '#10b981',
    sportColor: '#cbd5e1',
    teamText: '#ffffff',
    subText: '#94a3b8',
    scoreText: '#ffffff',
    calloutText: '#38bdf8',
    divider: 'rgba(255, 255, 255, 0.14)',
    teamABadge: 'linear-gradient(135deg, #10b981, #047857)',
    teamBBadge: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
  },
  broadcast_pro: {
    barBg: 'linear-gradient(180deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.96) 100%)',
    headerBg: 'rgba(2, 6, 23, 0.65)',
    border: '1.5px solid rgba(148, 163, 184, 0.45)',
    shadow: '0 14px 36px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255,255,255,0.18)',
    titleColor: '#38bdf8',
    sportColor: '#e2e8f0',
    teamText: '#f8fafc',
    subText: '#94a3b8',
    scoreText: '#ffffff',
    calloutText: '#7dd3fc',
    divider: 'rgba(148, 163, 184, 0.25)',
    teamABadge: 'linear-gradient(135deg, #0ea5e9, #0369a1)',
    teamBBadge: 'linear-gradient(135deg, #6366f1, #4338ca)',
  },
  vibrant: {
    barBg: 'linear-gradient(135deg, rgba(6, 78, 59, 0.94) 0%, rgba(4, 47, 46, 0.95) 100%)',
    headerBg: 'rgba(2, 44, 34, 0.6)',
    border: '1.5px solid rgba(52, 211, 153, 0.45)',
    shadow: '0 14px 36px rgba(0, 0, 0, 0.6), 0 0 20px rgba(16, 185, 129, 0.3)',
    titleColor: '#34d399',
    sportColor: '#d1fae5',
    teamText: '#ffffff',
    subText: '#a7f3d0',
    scoreText: '#ffffff',
    calloutText: '#6ee7b7',
    divider: 'rgba(52, 211, 153, 0.25)',
    teamABadge: 'linear-gradient(135deg, #10b981, #059669)',
    teamBBadge: 'linear-gradient(135deg, #14b8a6, #0f766e)',
  },
  championship_gold: {
    barBg: 'linear-gradient(135deg, rgba(24, 24, 27, 0.95) 0%, rgba(39, 39, 42, 0.95) 100%)',
    headerBg: 'rgba(0, 0, 0, 0.6)',
    border: '1.5px solid rgba(245, 158, 11, 0.55)',
    shadow: '0 14px 36px rgba(0, 0, 0, 0.72), 0 0 20px rgba(245, 158, 11, 0.22)',
    titleColor: '#fbbf24',
    sportColor: '#fde68a',
    teamText: '#ffffff',
    subText: '#d4d4d8',
    scoreText: '#fef3c7',
    calloutText: '#fbbf24',
    divider: 'rgba(245, 158, 11, 0.28)',
    teamABadge: 'linear-gradient(135deg, #f59e0b, #b45309)',
    teamBBadge: 'linear-gradient(135deg, #eab308, #a16207)',
  },
  clean_light: {
    barBg: 'rgba(255, 255, 255, 0.94)',
    headerBg: 'rgba(241, 245, 249, 0.95)',
    border: '1.5px solid rgba(15, 23, 42, 0.14)',
    shadow: '0 12px 32px rgba(15, 23, 42, 0.22)',
    titleColor: '#059669',
    sportColor: '#475569',
    teamText: '#0f172a',
    subText: '#64748b',
    scoreText: '#0f172a',
    calloutText: '#0284c7',
    divider: 'rgba(15, 23, 42, 0.12)',
    teamABadge: 'linear-gradient(135deg, #10b981, #059669)',
    teamBBadge: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
  },
  crimson_live: {
    barBg: 'linear-gradient(135deg, rgba(24, 15, 22, 0.95) 0%, rgba(45, 12, 22, 0.95) 100%)',
    headerBg: 'rgba(0, 0, 0, 0.55)',
    border: '1.5px solid rgba(239, 68, 68, 0.45)',
    shadow: '0 14px 36px rgba(0, 0, 0, 0.72), 0 0 20px rgba(239, 68, 68, 0.22)',
    titleColor: '#f87171',
    sportColor: '#fecaca',
    teamText: '#ffffff',
    subText: '#cbd5e1',
    scoreText: '#ffffff',
    calloutText: '#fca5a5',
    divider: 'rgba(239, 68, 68, 0.28)',
    teamABadge: 'linear-gradient(135deg, #ef4444, #b91c1c)',
    teamBBadge: 'linear-gradient(135deg, #f97316, #c2410c)',
  }
};

export default function MatchOBSOverlayPage({ params }) {
  const routeParams = useParams();
  const searchParams = useSearchParams();
  const matchId = routeParams?.id || params?.id;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [celebration, setCelebration] = useState(null);
  const [cornerLogos, setCornerLogos] = useState({ topLeft: [], topRight: [] });

  const fetchCornerLogos = useCallback(async () => {
    if (!matchId) return;
    try {
      const res = await getStreamAdsApi({ matchId, tournamentId: data?.tournamentId || data?.tournament_id });
      if (res?.success && res.data) {
        setCornerLogos({
          topLeft: res.data.topLeft || res.data.streamCornerTopLeftAds || [],
          topRight: res.data.topRight || res.data.streamCornerTopRightAds || []
        });
      }
    } catch (e) {
      console.warn('Could not load stream corner logos:', e?.message);
    }
  }, [matchId, data?.tournamentId, data?.tournament_id]);

  useEffect(() => {
    fetchCornerLogos();
  }, [fetchCornerLogos]);

  // Fetch initial overlay data
  const fetchData = useCallback(async () => {
    try {
      const res = await axios.get(`/api/matches/${matchId}/stream/overlay-data`);
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.warn('Could not load OBS overlay data:', err?.message);
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Socket.IO real-time updates
  useEffect(() => {
    if (!matchId) return;

    socket.emit('join:match', { matchId });

    const applyScorePayload = (payload) => {
      if (!payload) return;
      const eventMatchId = String(payload.matchId || payload.matchUuid || payload.id || payload.public_id || '');
      const currentMatchId = String(matchId);
      if (
        eventMatchId &&
        currentMatchId &&
        eventMatchId !== currentMatchId &&
        String(payload.matchNumericId || '') !== currentMatchId &&
        String(payload.uuid || '') !== currentMatchId
      ) {
        // Belongs to a different match
        return;
      }

      if (payload.celebration) {
        setCelebration(payload.celebration);
        setTimeout(() => setCelebration(null), 3000);
      } else if (['FOUR', 'SIX', 'WICKET', 'GOAL'].includes(payload.type)) {
        setCelebration(payload.type);
        setTimeout(() => setCelebration(null), 3000);
      }

      setData((prev) => {
        if (!prev) return prev;
        const newScoreSummary = payload.scoreSummary || payload.liveScoreSummary || payload.live_score_summary ||
          (payload.teamAScore !== undefined && payload.teamBScore !== undefined ? `${payload.teamAScore} - ${payload.teamBScore}` : prev.scoreSummary);
        const newSubtext = payload.subtext !== undefined ? payload.subtext : (payload.liveSubtext !== undefined ? payload.liveSubtext : (payload.live_subtext || prev.subtext));
        const newSportState = payload.sportState || payload.state || payload.sport_state || prev.sportState;

        return {
          ...prev,
          status: payload.status || prev.status,
          scoreSummary: newScoreSummary,
          subtext: newSubtext,
          sportState: newSportState,
          sidesSwapped: payload.sidesSwapped !== undefined ? payload.sidesSwapped : prev.sidesSwapped,
          goldenPoint: payload.goldenPoint !== undefined ? payload.goldenPoint : prev.goldenPoint,
          teamAScore: payload.teamAScore !== undefined ? payload.teamAScore : prev.teamAScore,
          teamBScore: payload.teamBScore !== undefined ? payload.teamBScore : prev.teamBScore,
          scores: payload.scores || prev.scores,
          servingTeam: payload.servingTeam || (newSportState?.servingTeam) || prev.servingTeam,
          servingPlayer: payload.servingPlayer || (newSportState?.servingPlayer) || prev.servingPlayer,
          call: payload.call || (newSportState?.call) || prev.call
        };
      });
    };

    const handleUndo = (payload) => {
      applyScorePayload(payload);
      fetchData();
    };

    const handleConnect = () => {
      socket.emit('join:match', { matchId });
      fetchData();
      fetchCornerLogos();
    };

    const handleOverlayUpdated = ({ overlayConfig }) => {
      setData((prev) => prev ? { ...prev, overlayConfig } : prev);
    };

    const handleAdsUpdated = () => {
      fetchCornerLogos();
    };

    socket.on('connect', handleConnect);
    socket.on('score:updated', applyScorePayload);
    socket.on('match:update', applyScorePayload);
    socket.on('ball:event', applyScorePayload);
    socket.on('match:ballEvent', applyScorePayload);
    socket.on('match:pointScored', applyScorePayload);
    socket.on('match:pickleballScore', applyScorePayload);
    socket.on('match:badmintonEvent', applyScorePayload);
    socket.on('match:badmintonPoint', applyScorePayload);
    socket.on('match:footballEvent', applyScorePayload);
    socket.on('tournament:matchUpdated', applyScorePayload);
    socket.on('signage:matchUpdate', applyScorePayload);
    socket.on('match:sidesSwapped', applyScorePayload);
    socket.on('match:undone', handleUndo);
    socket.on('match:undoPoint', handleUndo);
    socket.on('stream:overlay_updated', handleOverlayUpdated);
    socket.on('advertisements:updated', handleAdsUpdated);
    socket.on('stream:ads_updated', handleAdsUpdated);

    return () => {
      socket.emit('leave:match', { matchId });
      socket.off('connect', handleConnect);
      socket.off('score:updated', applyScorePayload);
      socket.off('match:update', applyScorePayload);
      socket.off('ball:event', applyScorePayload);
      socket.off('match:ballEvent', applyScorePayload);
      socket.off('match:pointScored', applyScorePayload);
      socket.off('match:pickleballScore', applyScorePayload);
      socket.off('match:badmintonEvent', applyScorePayload);
      socket.off('match:badmintonPoint', applyScorePayload);
      socket.off('match:footballEvent', applyScorePayload);
      socket.off('tournament:matchUpdated', applyScorePayload);
      socket.off('signage:matchUpdate', applyScorePayload);
      socket.off('match:sidesSwapped', applyScorePayload);
      socket.off('match:undone', handleUndo);
      socket.off('match:undoPoint', handleUndo);
      socket.off('stream:overlay_updated', handleOverlayUpdated);
      socket.off('advertisements:updated', handleAdsUpdated);
      socket.off('stream:ads_updated', handleAdsUpdated);
    };
  }, [matchId, fetchData, fetchCornerLogos]);

  if (loading || !data) {
    return (
      <div style={{ background: 'transparent', minHeight: '100vh', width: '100vw' }} />
    );
  }

  const {
    teamA,
    teamB,
    scoreSummary,
    subtext,
    sportSlug,
    tournamentName,
    status,
    sportState,
    overlayConfig
  } = data;

  if (overlayConfig?.enabled === false) {
    return <div style={{ background: 'transparent', minHeight: '100vh', width: '100vw' }} />;
  }

  const isCricket = sportSlug === 'cricket' || (!sportSlug && scoreSummary?.includes('/'));
  const isPickleball = sportSlug === 'pickleball' || String(data.sportName || '').toLowerCase().includes('pickleball');
  const isBadminton = sportSlug === 'badminton';
  const isFootball = sportSlug === 'football';

  const queryPos = searchParams?.get('position');
  const queryTheme = searchParams?.get('theme');
  const isTop = (queryPos || overlayConfig?.position) === 'top';
  const themeKey = queryTheme || overlayConfig?.theme || 'modern_dark';
  const activeTheme = OVERLAY_THEMES[themeKey] || OVERLAY_THEMES.modern_dark;

  const sTeam = sportState?.servingTeam || data?.servingTeam;
  const isServingTeamA = isPickleball && (sTeam === 'teamA' || sTeam === 'team_a');
  const isServingTeamB = isPickleball && (sTeam === 'teamB' || sTeam === 'team_b');

  return (
    <div
      style={{
        background: 'transparent',
        minHeight: '100vh',
        width: '100vw',
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: isTop ? 'flex-start' : 'flex-end',
        padding: '0.85rem 1.25rem',
        boxSizing: 'border-box',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      {/* ── CORNER LOGO OVERLAYS: TOP-LEFT & TOP-RIGHT (OBS BROWSER SOURCE) ── */}
      <StreamCornerLogo
        position="top-left"
        logos={cornerLogos.topLeft}
        adsEnabled={true}
        isBroadcastPreview={true}
      />
      <StreamCornerLogo
        position="top-right"
        logos={cornerLogos.topRight}
        adsEnabled={true}
        isBroadcastPreview={true}
      />
      {/* Point Celebration Banner */}
      {celebration && (
        <div
          style={{
            position: 'absolute',
            top: '25%',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100,
            padding: '1rem 3rem',
            borderRadius: '50px',
            background: celebration === 'WICKET'
              ? 'linear-gradient(135deg, #ef4444, #991b1b)'
              : (celebration === 'SIX' ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)' : 'linear-gradient(135deg, #10b981, #059669)'),
            color: '#fff',
            fontWeight: 900,
            fontSize: '2.2rem',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
            border: '2px solid rgba(255,255,255,0.4)',
            animation: 'celebratePulse 0.4s ease-in-out'
          }}
        >
          {celebration}
        </div>
      )}

      {/* Main Broadcast Lower-Third Overlay Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: '1200px',
          margin: '0 auto',
          background: activeTheme.barBg,
          backdropFilter: 'blur(16px)',
          borderRadius: '14px',
          border: activeTheme.border,
          boxShadow: activeTheme.shadow,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Top Header Strip: Tournament & Live Status */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.35rem 1rem',
            background: activeTheme.headerBg,
            borderBottom: `1px solid ${activeTheme.divider}`,
            fontSize: '0.75rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.07em'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: activeTheme.subText, minWidth: 0 }}>
            <span style={{ color: activeTheme.titleColor, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              🏆 {tournamentName || 'TURF TOURNAMENT'}
            </span>
            <span>•</span>
            <span style={{ color: activeTheme.sportColor, whiteSpace: 'nowrap' }}>{data.sportName || 'LIVE MATCH'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                background: status === 'LIVE' ? 'rgba(239, 68, 68, 0.22)' : 'rgba(59, 130, 246, 0.22)',
                color: status === 'LIVE' ? '#ef4444' : '#3b82f6',
                padding: '0.15rem 0.55rem',
                borderRadius: '20px',
                border: `1px solid ${status === 'LIVE' ? 'rgba(239, 68, 68, 0.5)' : 'rgba(59, 130, 246, 0.5)'}`,
                fontWeight: 800,
                fontSize: '0.68rem'
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: status === 'LIVE' ? '#ef4444' : '#3b82f6', display: 'inline-block' }} />
              {status || 'LIVE'}
            </span>
          </div>
        </div>

        {/* Middle Main Content Strip: Teams & Scores (Single horizontal row for landscape lower-third) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.6rem 1rem',
            gap: '0.75rem',
            flexWrap: 'nowrap'
          }}
        >
          {/* Team A */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '10px',
                background: activeTheme.teamABadge,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: '0.95rem',
                flexShrink: 0,
                boxShadow: '0 4px 10px rgba(0, 0, 0, 0.25)'
              }}
            >
              {teamA?.name ? teamA.name.slice(0, 2).toUpperCase() : 'TA'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: activeTheme.teamText, fontWeight: 800, fontSize: 'clamp(0.88rem, 1.8vw, 1.1rem)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{teamA?.name || 'Team A'}</span>
                {isServingTeamA && <YellowPickleballIcon size={16} />}
              </div>
              <div style={{ fontSize: '0.7rem', color: activeTheme.subText, whiteSpace: 'nowrap' }}>
                {isCricket && sportState?.battingTeamName === teamA?.name ? '🏏 Batting' : 'Playing Squad'}
              </div>
            </div>
          </div>

          {/* Center Score Display */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 1rem',
              flexShrink: 0,
              borderLeft: `1px solid ${activeTheme.divider}`,
              borderRight: `1px solid ${activeTheme.divider}`
            }}
          >
            <div
              style={{
                fontSize: 'clamp(1.25rem, 2.8vw, 1.85rem)',
                fontWeight: 900,
                letterSpacing: '0.03em',
                color: activeTheme.scoreText,
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {scoreSummary || '0 - 0'}
            </div>
            {subtext && (
              <div style={{ fontSize: '0.74rem', color: activeTheme.calloutText, fontWeight: 700, marginTop: '0.1rem', whiteSpace: 'nowrap' }}>
                {subtext}
              </div>
            )}
          </div>

          {/* Team B */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0, justifyContent: 'flex-end', textAlign: 'right' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: activeTheme.teamText, fontWeight: 800, fontSize: 'clamp(0.88rem, 1.8vw, 1.1rem)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.35rem' }}>
                {isServingTeamB && <YellowPickleballIcon size={16} />}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{teamB?.name || 'Team B'}</span>
              </div>
              <div style={{ fontSize: '0.7rem', color: activeTheme.subText, whiteSpace: 'nowrap' }}>
                {isCricket && sportState?.battingTeamName === teamB?.name ? '🏏 Batting' : 'Playing Squad'}
              </div>
            </div>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '10px',
                background: activeTheme.teamBBadge,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: '0.95rem',
                flexShrink: 0,
                boxShadow: '0 4px 10px rgba(0, 0, 0, 0.25)'
              }}
            >
              {teamB?.name ? teamB.name.slice(0, 2).toUpperCase() : 'TB'}
            </div>
          </div>
        </div>

        {/* Cricket Specific Details (Overs, Batsmen, Bowler, Current Over Balls) */}
        {isCricket && sportState && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.55rem 1.5rem',
              background: 'rgba(0, 0, 0, 0.35)',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: '0.85rem',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            {/* Striker & Non-Striker */}
            <div style={{ display: 'flex', gap: '1rem', color: '#cbd5e1' }}>
              {sportState.striker && (
                <span>
                  <strong style={{ color: '#ffffff' }}>{sportState.striker.name}*</strong> {sportState.striker.runs} ({sportState.striker.balls})
                </span>
              )}
              {sportState.nonStriker && (
                <span style={{ color: '#94a3b8' }}>
                  {sportState.nonStriker.name} {sportState.nonStriker.runs} ({sportState.nonStriker.balls})
                </span>
              )}
            </div>

            {/* Current Over Balls */}
            {Array.isArray(sportState.currentOverBalls) && sportState.currentOverBalls.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginRight: '0.2rem' }}>This Over:</span>
                {sportState.currentOverBalls.map((b, idx) => {
                  const isW = String(b).toUpperCase() === 'W';
                  const is4 = String(b) === '4';
                  const is6 = String(b) === '6';
                  let bg = 'rgba(255, 255, 255, 0.15)';
                  let color = '#fff';
                  if (isW) { bg = '#ef4444'; color = '#fff'; }
                  else if (is6) { bg = '#8b5cf6'; color = '#fff'; }
                  else if (is4) { bg = '#10b981'; color = '#fff'; }

                  const isPickleball = String(data.sportName || '').toLowerCase().includes('pickleball') || String(data.sportSlug || '').toLowerCase().includes('pickleball');
  const sTeam = sportState?.servingTeam || data.servingTeam;
  const isServingTeamA = isPickleball && (sTeam === 'teamA' || sTeam === 'team_a');
  const isServingTeamB = isPickleball && (sTeam === 'teamB' || sTeam === 'team_b');

  return (
                    <span
                      key={idx}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: bg,
                        color,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.72rem',
                        fontWeight: 800
                      }}
                    >
                      {b}
                    </span>
                  );
                })}
              </div>
            )}

            {/* Bowler */}
            {sportState.bowler && (
              <div style={{ color: '#94a3b8' }}>
                Bowler: <strong style={{ color: '#ffffff' }}>{sportState.bowler.name}</strong> {sportState.bowler.wickets}/{sportState.bowler.runs} ({sportState.bowler.overs})
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
