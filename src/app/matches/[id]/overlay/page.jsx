'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useParams, useSearchParams } from 'next/navigation';
import { socket } from '../../../../services/socket';
import { YellowPickleballIcon } from '../../../../components/streaming/LiveStreamManagerModal';
import { getStreamAdsApi } from '../../../../services/advertisementService';
import { StreamCornerLogo } from '../../../../components/streaming/StreamCornerLogo';

const OVERLAY_THEMES = {
  modern_dark: {
    barBg: 'linear-gradient(180deg, rgba(15, 23, 42, 0.94) 0%, rgba(9, 13, 24, 0.97) 100%)',
    panelBg: 'rgba(15, 23, 42, 0.85)',
    headerBg: 'rgba(2, 6, 23, 0.72)',
    border: '1.5px solid rgba(255, 255, 255, 0.16)',
    shadow: '0 12px 32px rgba(0, 0, 0, 0.75)',
    titleColor: '#10b981',
    sportColor: '#cbd5e1',
    teamText: '#ffffff',
    subText: '#94a3b8',
    scoreText: '#ffffff',
    accentScore: '#fb7185',
    calloutText: '#fbbf24',
    divider: 'rgba(255, 255, 255, 0.14)',
    teamABadge: 'linear-gradient(135deg, #0284c7, #0369a1)',
    teamBBadge: 'linear-gradient(135deg, #e11d48, #be123c)',
    bannerGradient: 'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.92) 20%, rgba(5, 150, 105, 0.96) 50%, rgba(16, 185, 129, 0.92) 80%, transparent 100%)'
  },
  broadcast_pro: {
    barBg: 'linear-gradient(180deg, rgba(23, 32, 51, 0.95) 0%, rgba(11, 17, 32, 0.97) 100%)',
    panelBg: 'rgba(15, 23, 42, 0.88)',
    headerBg: 'rgba(2, 6, 23, 0.75)',
    border: '1.5px solid rgba(56, 189, 248, 0.35)',
    shadow: '0 12px 32px rgba(0, 0, 0, 0.78)',
    titleColor: '#38bdf8',
    sportColor: '#e2e8f0',
    teamText: '#f8fafc',
    subText: '#94a3b8',
    scoreText: '#ffffff',
    accentScore: '#38bdf8',
    calloutText: '#fde047',
    divider: 'rgba(148, 163, 184, 0.22)',
    teamABadge: 'linear-gradient(135deg, #0ea5e9, #0369a1)',
    teamBBadge: 'linear-gradient(135deg, #6366f1, #4338ca)',
    bannerGradient: 'linear-gradient(90deg, transparent 0%, rgba(14, 165, 233, 0.92) 20%, rgba(2, 132, 199, 0.96) 50%, rgba(14, 165, 233, 0.92) 80%, transparent 100%)'
  },
  vibrant: {
    barBg: 'linear-gradient(135deg, rgba(6, 78, 59, 0.95) 0%, rgba(4, 47, 46, 0.97) 100%)',
    panelBg: 'rgba(4, 47, 46, 0.85)',
    headerBg: 'rgba(2, 44, 34, 0.75)',
    border: '1.5px solid rgba(52, 211, 153, 0.45)',
    shadow: '0 12px 32px rgba(0, 0, 0, 0.72)',
    titleColor: '#34d399',
    sportColor: '#d1fae5',
    teamText: '#ffffff',
    subText: '#a7f3d0',
    scoreText: '#ffffff',
    accentScore: '#34d399',
    calloutText: '#fde047',
    divider: 'rgba(52, 211, 153, 0.25)',
    teamABadge: 'linear-gradient(135deg, #10b981, #059669)',
    teamBBadge: 'linear-gradient(135deg, #14b8a6, #0f766e)',
    bannerGradient: 'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.92) 20%, rgba(5, 150, 105, 0.96) 50%, rgba(16, 185, 129, 0.92) 80%, transparent 100%)'
  },
  championship_gold: {
    barBg: 'linear-gradient(135deg, rgba(24, 24, 27, 0.96) 0%, rgba(39, 39, 42, 0.97) 100%)',
    panelBg: 'rgba(24, 24, 27, 0.9)',
    headerBg: 'rgba(0, 0, 0, 0.7)',
    border: '1.5px solid rgba(245, 158, 11, 0.55)',
    shadow: '0 12px 32px rgba(0, 0, 0, 0.78)',
    titleColor: '#fbbf24',
    sportColor: '#fde68a',
    teamText: '#ffffff',
    subText: '#d4d4d8',
    scoreText: '#fef3c7',
    accentScore: '#fbbf24',
    calloutText: '#fde68a',
    divider: 'rgba(245, 158, 11, 0.28)',
    teamABadge: 'linear-gradient(135deg, #f59e0b, #b45309)',
    teamBBadge: 'linear-gradient(135deg, #eab308, #a16207)',
    bannerGradient: 'linear-gradient(90deg, transparent 0%, rgba(245, 158, 11, 0.92) 20%, rgba(217, 119, 6, 0.96) 50%, rgba(245, 158, 11, 0.92) 80%, transparent 100%)'
  },
  clean_light: {
    barBg: 'rgba(255, 255, 255, 0.95)',
    panelBg: 'rgba(248, 250, 252, 0.92)',
    headerBg: 'rgba(241, 245, 249, 0.96)',
    border: '1.5px solid rgba(15, 23, 42, 0.16)',
    shadow: '0 10px 28px rgba(15, 23, 42, 0.25)',
    titleColor: '#059669',
    sportColor: '#475569',
    teamText: '#0f172a',
    subText: '#64748b',
    scoreText: '#0f172a',
    accentScore: '#dc2626',
    calloutText: '#0284c7',
    divider: 'rgba(15, 23, 42, 0.12)',
    teamABadge: 'linear-gradient(135deg, #10b981, #059669)',
    teamBBadge: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
    bannerGradient: 'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.92) 20%, rgba(5, 150, 105, 0.96) 50%, rgba(16, 185, 129, 0.92) 80%, transparent 100%)'
  },
  crimson_live: {
    barBg: 'linear-gradient(135deg, rgba(24, 15, 22, 0.96) 0%, rgba(45, 12, 22, 0.97) 100%)',
    panelBg: 'rgba(24, 15, 22, 0.9)',
    headerBg: 'rgba(0, 0, 0, 0.65)',
    border: '1.5px solid rgba(239, 68, 68, 0.5)',
    shadow: '0 12px 32px rgba(0, 0, 0, 0.78)',
    titleColor: '#f87171',
    sportColor: '#fecaca',
    teamText: '#ffffff',
    subText: '#cbd5e1',
    scoreText: '#ffffff',
    accentScore: '#f87171',
    calloutText: '#fde047',
    divider: 'rgba(239, 68, 68, 0.28)',
    teamABadge: 'linear-gradient(135deg, #ef4444, #b91c1c)',
    teamBBadge: 'linear-gradient(135deg, #f97316, #c2410c)',
    bannerGradient: 'linear-gradient(90deg, transparent 0%, rgba(239, 68, 68, 0.92) 20%, rgba(185, 28, 28, 0.96) 50%, rgba(239, 68, 68, 0.92) 80%, transparent 100%)'
  }
};

export default function MatchOBSOverlayPage({ params }) {
  const routeParams = useParams();
  const searchParams = useSearchParams();
  const matchId = routeParams?.id || params?.id;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [celebration, setCelebration] = useState(null);
  const [scoreFlash, setScoreFlash] = useState(false);
  const [cornerLogos, setCornerLogos] = useState({ topLeft: [], topRight: [] });
  const bannerTimerRef = useRef(null);

  const triggerBanner = useCallback((headline, subline = '') => {
    if (!headline) return;
    setCelebration({ headline, subline });
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => {
      setCelebration(null);
    }, 2800);
  }, []);

  // Force 100% transparent root html/body so PRISM Live & OBS never show a dark opaque box
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    const prevBodyBgColor = document.body.style.backgroundColor;
    document.documentElement.style.background = 'transparent';
    document.documentElement.style.backgroundColor = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.backgroundColor = 'transparent';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.body.style.backgroundColor = prevBodyBgColor;
    };
  }, []);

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
        return;
      }

      if (payload.celebration) {
        triggerBanner(String(payload.celebration), payload.celebrationSubtext || '');
      } else if (['FOUR', 'SIX', 'WICKET', 'GOAL', 'WIDE', 'NOBALL', 'NO_BALL', 'ACE', 'GAME_POINT', 'MATCH_POINT'].includes(String(payload.type || '').toUpperCase())) {
        const t = String(payload.type).toUpperCase();
        const map = {
          FOUR: ['FOUR +4', 'BOUNDARY'],
          SIX: ['SIX +6', 'MAXIMUM'],
          WICKET: ['WICKET!', 'OUT'],
          GOAL: ['GOAL!', 'SCORE'],
          WIDE: ['WIDE +1', 'WIDE + 1 RUN'],
          NOBALL: ['NO BALL +1', 'FREE HIT'],
          NO_BALL: ['NO BALL +1', 'FREE HIT'],
          ACE: ['ACE!', 'SERVICE WINNER'],
          GAME_POINT: ['GAME POINT', 'DECIDING POINT'],
          MATCH_POINT: ['MATCH POINT', 'CHAMPIONSHIP POINT']
        };
        const [h, s] = map[t] || [t, ''];
        triggerBanner(h, s);
      }

      setScoreFlash(true);
      setTimeout(() => setScoreFlash(false), 600);

      setData((prev) => {
        if (!prev) return prev;
        const newScoreSummary =
          payload.scoreSummary ||
          payload.liveScoreSummary ||
          payload.live_score_summary ||
          (payload.teamAScore !== undefined && payload.teamBScore !== undefined
            ? `${payload.teamAScore} - ${payload.teamBScore}`
            : prev.scoreSummary);
        const newSubtext =
          payload.subtext !== undefined
            ? payload.subtext
            : payload.liveSubtext !== undefined
              ? payload.liveSubtext
              : payload.live_subtext || prev.subtext;
        const newSportState = payload.sportState || payload.state || payload.sport_state || prev.sportState;

        // Auto-trigger subtle point banner when score changes on non-celebration point events
        if (!payload.celebration && !payload.type && newScoreSummary !== prev.scoreSummary) {
          const prevA = Number(prev.teamAScore ?? 0);
          const prevB = Number(prev.teamBScore ?? 0);
          const nextA = payload.teamAScore !== undefined ? Number(payload.teamAScore) : prevA;
          const nextB = payload.teamBScore !== undefined ? Number(payload.teamBScore) : prevB;
          if (nextA > prevA) {
            triggerBanner('+1 POINT', prev.teamA?.name || 'TEAM A');
          } else if (nextB > prevB) {
            triggerBanner('+1 POINT', prev.teamB?.name || 'TEAM B');
          }
        }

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
          servingTeam: payload.servingTeam || newSportState?.servingTeam || prev.servingTeam,
          servingPlayer: payload.servingPlayer || newSportState?.servingPlayer || prev.servingPlayer,
          call: payload.call || newSportState?.call || prev.call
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
      setData((prev) => (prev ? { ...prev, overlayConfig } : prev));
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
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [matchId, fetchData, fetchCornerLogos, triggerBanner]);

  const globalTransparentStyle = (
    <style jsx global>{`
      html, body, #__next, main {
        background: transparent !important;
        background-color: transparent !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
      }
      @keyframes broadcastBannerIn {
        0% { opacity: 0; transform: translateY(-10px) scaleX(0.92); }
        100% { opacity: 1; transform: translateY(0) scaleX(1); }
      }
      @keyframes scorePop {
        0% { transform: scale(1); }
        45% { transform: scale(1.12); }
        100% { transform: scale(1); }
      }
      @keyframes liveBlink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.35; }
      }
    `}</style>
  );

  if (loading || !data || data.overlayConfig?.enabled === false) {
    return (
      <>
        {globalTransparentStyle}
        <div style={{ background: 'transparent', minHeight: '100vh', width: '100vw' }} />
      </>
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

  const isCricket = sportSlug === 'cricket' || (!sportSlug && scoreSummary?.includes('/'));
  const isPickleball = sportSlug === 'pickleball' || String(data.sportName || '').toLowerCase().includes('pickleball');
  const queryPos = searchParams?.get('position');
  const queryTheme = searchParams?.get('theme');
  const querySide = (searchParams?.get('side') || overlayConfig?.side || 'left').toLowerCase();
  const isTop = (queryPos || overlayConfig?.position) === 'top';
  const themeKey = queryTheme || overlayConfig?.theme || 'modern_dark';
  const activeTheme = OVERLAY_THEMES[themeKey] || OVERLAY_THEMES.modern_dark;

  const sTeam = sportState?.servingTeam || data?.servingTeam;
  const isServingTeamA = isPickleball && (sTeam === 'teamA' || sTeam === 'team_a');
  const isServingTeamB = isPickleball && (sTeam === 'teamB' || sTeam === 'team_b');

  const teamAShort = (teamA?.name || 'TEAM A').slice(0, 14).toUpperCase();
  const teamBShort = (teamB?.name || 'TEAM B').slice(0, 14).toUpperCase();
  const isRightStick = querySide === 'right';

  const recentBalls = Array.isArray(sportState?.currentOverBalls) ? sportState.currentOverBalls : [];
  const gameScores = Array.isArray(data.scores) ? data.scores : [];

  const isWicketBanner = celebration?.headline?.includes('WICKET');
  const bannerBg = isWicketBanner
    ? 'linear-gradient(90deg, transparent 0%, rgba(239, 68, 68, 0.92) 20%, rgba(185, 28, 28, 0.96) 50%, rgba(239, 68, 68, 0.92) 80%, transparent 100%)'
    : activeTheme.bannerGradient;

  return (
    <>
      {globalTransparentStyle}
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
          alignItems: isRightStick ? 'flex-end' : 'flex-start',
          padding: 0,
          boxSizing: 'border-box',
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}
      >
        {/* Corner Logo Overlays */}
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

        {/* Animated Full-Width Broadcast Event Banner (Reference Style) */}
        {celebration && (
          <div
            style={{
              position: 'absolute',
              top: '34%',
              left: 0,
              right: 0,
              zIndex: 100,
              background: bannerBg,
              borderTop: '2px solid rgba(255,255,255,0.45)',
              borderBottom: '2px solid rgba(255,255,255,0.45)',
              padding: '0.85rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
              animation: 'broadcastBannerIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <div
              style={{
                color: '#ffffff',
                fontWeight: 900,
                fontSize: 'clamp(1.6rem, 3.8vw, 2.75rem)',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                textShadow: '0 2px 12px rgba(0,0,0,0.45)',
                lineHeight: 1.05
              }}
            >
              {celebration.headline}
            </div>
            {celebration.subline ? (
              <div
                style={{
                  color: 'rgba(255,255,255,0.92)',
                  fontWeight: 800,
                  fontSize: 'clamp(0.7rem, 1.3vw, 0.9rem)',
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  marginTop: '0.2rem'
                }}
              >
                {celebration.subline}
              </div>
            ) : null}
          </div>
        )}

        {/* Horizontal 3-Panel Broadcast Bar (Flush Bottom, Left-Anchored Default) */}
        <div
          style={{
            width: '100%',
            background: activeTheme.barBg,
            backdropFilter: 'blur(16px)',
            borderTop: activeTheme.border,
            borderBottom: isTop ? activeTheme.border : 'none',
            boxShadow: activeTheme.shadow,
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1.15fr) minmax(0, 1.05fr)',
            alignItems: 'stretch',
            overflow: 'hidden'
          }}
        >
          {/* LEFT PANEL: Team A / Batting / Serving Squad */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              borderRight: `1px solid ${activeTheme.divider}`,
              background: activeTheme.panelBg,
              minWidth: 0
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.32rem 0.75rem',
                background: activeTheme.headerBg,
                borderBottom: `1px solid ${activeTheme.divider}`,
                gap: '0.4rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
                <span
                  style={{
                    background: activeTheme.teamABadge,
                    color: '#ffffff',
                    fontWeight: 900,
                    fontSize: '0.68rem',
                    padding: '0.12rem 0.45rem',
                    borderRadius: '4px',
                    letterSpacing: '0.04em',
                    flexShrink: 0
                  }}
                >
                  {teamAShort}
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: 800, color: activeTheme.calloutText, letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
                  {isCricket && sportState?.battingTeamName === teamA?.name
                    ? 'BATTING'
                    : isServingTeamA
                      ? 'SERVING'
                      : 'SQUAD A'}
                </span>
              </div>
              {isServingTeamA && <YellowPickleballIcon size={14} />}
            </div>

            <div style={{ padding: '0.42rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.22rem', justifyContent: 'center', flex: 1 }}>
              {isCricket && (sportState?.striker || sportState?.nonStriker) ? (
                <>
                  {sportState.striker && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontWeight: 800, color: activeTheme.teamText }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>▸ {sportState.striker.name}</span>
                      <span style={{ fontVariantNumeric: 'tabular-nums', flexShrink: 0, marginLeft: '0.4rem' }}>
                        {sportState.striker.runs} <span style={{ color: activeTheme.subText, fontSize: '0.7rem' }}>({sportState.striker.balls})</span>
                      </span>
                    </div>
                  )}
                  {sportState.nonStriker && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', fontWeight: 600, color: activeTheme.subText }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sportState.nonStriker.name}</span>
                      <span style={{ fontVariantNumeric: 'tabular-nums', flexShrink: 0, marginLeft: '0.4rem' }}>
                        {sportState.nonStriker.runs} <span style={{ fontSize: '0.68rem' }}>({sportState.nonStriker.balls})</span>
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ color: activeTheme.teamText, fontWeight: 800, fontSize: 'clamp(0.85rem, 1.5vw, 1.02rem)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {teamA?.name || 'Team A'}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: activeTheme.subText, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {isServingTeamA && data.servingPlayer ? `Server: ${data.servingPlayer}` : (tournamentName || 'Live Match')}
                    </div>
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: activeTheme.scoreText, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                    {data.teamAScore ?? ''}
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                padding: '0.2rem 0.75rem',
                background: activeTheme.headerBg,
                borderTop: `1px solid ${activeTheme.divider}`,
                fontSize: '0.64rem',
                fontWeight: 700,
                color: activeTheme.subText,
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {tournamentName || 'SCOREAVENUE LIVE'} • {data.sportName || 'MATCH'}
            </div>
          </div>

          {/* CENTER PANEL: Hero Score & VS Strip */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              borderRight: `1px solid ${activeTheme.divider}`,
              minWidth: 0
            }}
          >
            {/* Top VS Strip */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: activeTheme.headerBg,
                borderBottom: `1px solid ${activeTheme.divider}`,
                padding: '0.28rem 0.65rem',
                gap: '0.35rem'
              }}
            >
              <span style={{ background: activeTheme.teamABadge, color: '#fff', fontSize: '0.64rem', fontWeight: 900, padding: '0.1rem 0.4rem', borderRadius: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '40%' }}>
                {teamAShort}
              </span>
              <span style={{ fontSize: '0.64rem', fontWeight: 800, color: activeTheme.subText }}>VS</span>
              <span style={{ background: activeTheme.teamBBadge, color: '#fff', fontSize: '0.64rem', fontWeight: 900, padding: '0.1rem 0.4rem', borderRadius: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '40%' }}>
                {teamBShort}
              </span>
            </div>

            {/* Big Score */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.35rem 0.85rem',
                gap: '0.5rem',
                flex: 1
              }}
            >
              <div
                style={{
                  fontSize: 'clamp(1.35rem, 3vw, 2.05rem)',
                  fontWeight: 900,
                  color: activeTheme.accentScore,
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.05,
                  whiteSpace: 'nowrap',
                  animation: scoreFlash ? 'scorePop 0.45s ease' : 'none'
                }}
              >
                {scoreSummary || '0 - 0'}
              </div>

              <div style={{ textAlign: 'right', minWidth: 0 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    background: status === 'LIVE' ? 'rgba(239, 68, 68, 0.22)' : 'rgba(59, 130, 246, 0.22)',
                    color: status === 'LIVE' ? '#f87171' : '#60a5fa',
                    padding: '0.12rem 0.45rem',
                    borderRadius: '999px',
                    border: `1px solid ${status === 'LIVE' ? 'rgba(239, 68, 68, 0.5)' : 'rgba(59, 130, 246, 0.5)'}`,
                    fontWeight: 800,
                    fontSize: '0.62rem'
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: status === 'LIVE' ? '#ef4444' : '#3b82f6',
                      animation: status === 'LIVE' ? 'liveBlink 1.3s infinite' : 'none'
                    }}
                  />
                  {status || 'LIVE'}
                </div>
                {subtext ? (
                  <div style={{ fontSize: '0.7rem', color: activeTheme.calloutText, fontWeight: 800, marginTop: '0.15rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {subtext}
                  </div>
                ) : null}
              </div>
            </div>

            <div
              style={{
                padding: '0.2rem 0.65rem',
                background: activeTheme.headerBg,
                borderTop: `1px solid ${activeTheme.divider}`,
                fontSize: '0.64rem',
                fontWeight: 800,
                color: activeTheme.sportColor,
                textAlign: 'center',
                letterSpacing: '0.06em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {data.call
                ? `CALL: ${data.call}`
                : data?.sportState?.nextPowerBallInfo?.isPowerBall
                ? `⚡ POWER BALL ${data.sportState.nextPowerBallInfo.multiplier || 2}X ACTIVE`
                : (data.goldenPoint ? 'GOLDEN POINT ACTIVE' : 'LIVE BROADCAST SCORE')}
            </div>
          </div>

          {/* RIGHT PANEL: Team B / Bowling / Recent Balls or Game Sets */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              background: activeTheme.panelBg,
              minWidth: 0
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.32rem 0.75rem',
                background: activeTheme.headerBg,
                borderBottom: `1px solid ${activeTheme.divider}`,
                gap: '0.4rem'
              }}
            >
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: activeTheme.calloutText, letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
                {isCricket ? (sportState?.overNumber ? `OVER ${sportState.overNumber}` : 'THIS OVER') : (isServingTeamB ? 'SERVING' : 'SQUAD B')}
              </span>
              <span
                style={{
                  background: activeTheme.teamBBadge,
                  color: '#ffffff',
                  fontWeight: 900,
                  fontSize: '0.68rem',
                  padding: '0.12rem 0.45rem',
                  borderRadius: '4px',
                  letterSpacing: '0.04em',
                  flexShrink: 0
                }}
              >
                {teamBShort}
              </span>
            </div>

            <div style={{ padding: '0.42rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.22rem', justifyContent: 'center', flex: 1 }}>
              {isCricket && recentBalls.length > 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.28rem', flexWrap: 'nowrap', overflow: 'hidden' }}>
                  {recentBalls.slice(-6).map((b, idx) => {
                    const str = String(b).toUpperCase();
                    const isW = str === 'W';
                    const is4 = str === '4';
                    const is6 = str === '6';
                    const bg = isW ? '#ef4444' : is6 ? '#eab308' : is4 ? '#2563eb' : 'rgba(255,255,255,0.16)';
                    return (
                      <span
                        key={idx}
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: bg,
                          color: '#fff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.68rem',
                          fontWeight: 900,
                          flexShrink: 0
                        }}
                      >
                        {b}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: activeTheme.scoreText, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                    {data.teamBScore ?? ''}
                  </div>
                  <div style={{ minWidth: 0, textAlign: 'right' }}>
                    <div style={{ color: activeTheme.teamText, fontWeight: 800, fontSize: 'clamp(0.85rem, 1.5vw, 1.02rem)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.3rem' }}>
                      {isServingTeamB && <YellowPickleballIcon size={14} />}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{teamB?.name || 'Team B'}</span>
                    </div>
                    <div style={{ fontSize: '0.68rem', color: activeTheme.subText, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {gameScores.length > 0 ? gameScores.map((g, i) => `G${i + 1}:${g.teamA}-${g.teamB}`).join(' ') : 'Playing Squad'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                padding: '0.2rem 0.75rem',
                background: activeTheme.headerBg,
                borderTop: `1px solid ${activeTheme.divider}`,
                fontSize: '0.64rem',
                fontWeight: 700,
                color: activeTheme.subText,
                textAlign: 'right',
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {isCricket && sportState?.bowler
                ? `BOWLER: ${sportState.bowler.name} ${sportState.bowler.wickets}/${sportState.bowler.runs}`
                : 'SCOREMANDI.COM'}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
