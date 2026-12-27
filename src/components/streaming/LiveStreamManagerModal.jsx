'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { socket } from '../../services/socket';
import {
  X, Radio, Camera, Video, Youtube, Settings, Copy,
  Check, RefreshCw, Eye, EyeOff, Play, Pause, Square,
  Shield, AlertCircle, CheckCircle, Smartphone, ExternalLink,
  Layers, Volume2, VolumeX, RotateCw, Monitor, Sparkles,
  Minimize2, Maximize2, Coffee, Clock, Plus, Minus, Table, Trophy, Sliders, MoreHorizontal
} from 'lucide-react';
import { startMatchBreakApi, endMatchBreakApi, getMatchBreakApi, getStreamAdsApi } from '../../services/advertisementService';
import { StreamCornerLogo, MatchBreakOverlay } from './StreamAdLayers';
import StreamScoreboardStrip from './StreamScoreboardStrip';
import StreamCelebrationBanner from './StreamCelebrationBanner';
import StreamOverlayPanel from './StreamOverlayPanel';

export function YellowPickleballIcon({ size = 16, style = {} }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 26 26"
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0,
        filter: 'drop-shadow(0 0 4px rgba(250, 204, 21, 0.6))',
        ...style
      }}
      aria-label="Serving Ball"
      title="Currently Serving"
    >
      <circle cx="13" cy="13" r="12" fill="rgba(250, 204, 21, 0.25)" />
      <circle cx="13" cy="13" r="10.5" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />
      <circle cx="9.5" cy="9.5" r="1.6" fill="#854d0e" />
      <circle cx="16.5" cy="9.5" r="1.6" fill="#854d0e" />
      <circle cx="9.5" cy="16.5" r="1.6" fill="#854d0e" />
      <circle cx="16.5" cy="16.5" r="1.6" fill="#854d0e" />
      <circle cx="13" cy="13" r="1.6" fill="#854d0e" />
    </svg>
  );
}

export function parseYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  let trimmed = input.trim().replace(/^["']|["']$/g, '');
  const iframeMatch = trimmed.match(/src=["']([^"']+)["']/i);
  if (iframeMatch) trimmed = iframeMatch[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const studioMatch = trimmed.match(/studio\.youtube\.com\/video\/([a-zA-Z0-9_-]{11})/i);
  if (studioMatch) return studioMatch[1];
  const liveMatch = trimmed.match(/(?:youtube\.com|youtube-nocookie\.com)\/live\/([a-zA-Z0-9_-]{11})/i);
  if (liveMatch) return liveMatch[1];
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/i);
  if (shortMatch) return shortMatch[1];
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/i);
  if (watchMatch) return watchMatch[1];
  const embedMatch = trimmed.match(/(?:youtube\.com|youtube-nocookie\.com)\/embed\/([a-zA-Z0-9_-]{11})/i);
  if (embedMatch) return embedMatch[1];
  const shortsMatch = trimmed.match(/(?:youtube\.com|youtube-nocookie\.com)\/shorts\/([a-zA-Z0-9_-]{11})/i);
  if (shortsMatch) return shortsMatch[1];
  const genericMatch = trimmed.match(/(?:\/video\/|\/v\/)([a-zA-Z0-9_-]{11})/i);
  if (genericMatch) return genericMatch[1];
  return null;
}

export function isYouTubeStreamKeyOrRtmp(input) {
  if (!input || typeof input !== 'string') return false;
  const trimmed = input.trim();
  const isKey = /^[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/i.test(trimmed);
  const isRtmp = /^rtmps?:\/\//i.test(trimmed);
  return isKey || isRtmp;
}

export default function LiveStreamManagerModal({
  matchId,
  match,
  matchData: matchDataProp,
  isOpen,
  onClose,
  onStreamUpdated,
  onStreamStatusChange
}) {
  const matchData = match || matchDataProp || {};
  const teamAName = matchData.teamA?.name || matchData.team_a_name || matchData.teamAName || 'Team A';
  const teamBName = matchData.teamB?.name || matchData.team_b_name || matchData.teamBName || 'Team B';
  const matchNumber = matchData.matchNumber || matchData.match_number || 1;
  const courtName = matchData.court?.name || matchData.court_name || matchData.courtName || '';

  const resolveScore = (m) => {
    if (!m) return '0 - 0';
    if (m.pickleball?.scores) {
      const sA = m.pickleball.scores.teamA ?? 0;
      const sB = m.pickleball.scores.teamB ?? 0;
      const srv = m.pickleball.currentServer ? ` • S${m.pickleball.currentServer}` : '';
      const gm = m.pickleball.gameNumber ? ` (Game ${m.pickleball.gameNumber})` : '';
      return `${sA} - ${sB}${srv}${gm}`;
    }
    if (m.scores) {
      const sA = m.scores.teamA ?? 0;
      const sB = m.scores.teamB ?? 0;
      return `${sA} - ${sB}`;
    }
    if (m.score?.summary) return m.score.summary;
    if (m.liveScoreSummary) return m.liveScoreSummary;
    if (m.scoreA !== undefined && m.scoreB !== undefined) {
      return `${m.scoreA} - ${m.scoreB}`;
    }
    if (m.teamAScore !== undefined && m.teamBScore !== undefined) {
      return `${m.teamAScore} - ${m.teamBScore}`;
    }
    return '0 - 0';
  };

  const resolveServingTeam = (m) => {
    if (!m) return 'teamA';
    const st = m.sportState?.servingTeam || m.sport_state?.servingTeam || m.servingTeam || m.state?.sportState?.servingTeam || m.state?.servingTeam;
    if (st) {
      return (st === 'teamB' || st === 'team_b') ? 'teamB' : 'teamA';
    }
    if (m.serveState?.isTeamAServing !== undefined) {
      return m.serveState.isTeamAServing ? 'teamA' : 'teamB';
    }
    if (m.isTeamAServing !== undefined) {
      return m.isTeamAServing ? 'teamA' : 'teamB';
    }
    return 'teamA';
  };

  const resolveSidesSwapped = (m) => {
    if (!m) return false;
    return Boolean(
      m.sidesSwapped ??
      m.sportState?.sidesSwapped ??
      m.sport_state?.sidesSwapped ??
      m.state?.sportState?.sidesSwapped ??
      m.state?.sidesSwapped ??
      false
    );
  };

  const [liveScore, setLiveScore] = useState(() => resolveScore(matchData));
  const [servingTeam, setServingTeam] = useState(() => resolveServingTeam(matchData));
  const [sidesSwapped, setSidesSwapped] = useState(() => resolveSidesSwapped(matchData));

  // Fullscreen and Zoom State
  const cameraContainerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const idleTimeoutRef = useRef(null);

  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [maxZoom, setMaxZoom] = useState(5.0);
  const [supportsNativeZoom, setSupportsNativeZoom] = useState(false);
  const touchStartDistRef = useRef(null);
  const touchStartZoomRef = useRef(1.0);

  // Match Break State
  const [breakState, setBreakState] = useState({ isBreak: false, reason: 'Interval', durationMinutes: null });
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [breakReason, setBreakReason] = useState('Interval');
  const [breakDuration, setBreakDuration] = useState('2');
  const [breakActionLoading, setBreakActionLoading] = useState(false);

  // Corner Logos State
  const [cornerLogos, setCornerLogos] = useState({ topLeft: [], topRight: [] });
  const [breakAds, setBreakAds] = useState([]);
  const [showFsMorePopover, setShowFsMorePopover] = useState(false);

  const fetchCornerLogos = useCallback(async () => {
    if (!matchId) return;
    try {
      const tournamentId = matchData.tournamentId || matchData.tournament_id || matchData.tournament?.id;
      const venueId = matchData.venueId || matchData.venue_id || matchData.venue?.id;
      const res = await getStreamAdsApi({ matchId, tournamentId, venueId });
      if (res?.success && res.data) {
        setCornerLogos({
          topLeft: res.data.topLeft || res.data.streamCornerTopLeftAds || [],
          topRight: res.data.topRight || res.data.streamCornerTopRightAds || []
        });
        setBreakAds(res.data.streamBreakAds || res.data.breakAds || []);
      }
    } catch (e) {
      console.warn('Failed to load stream corner logos:', e.message);
    }
  }, [matchId, matchData]);

  useEffect(() => {
    fetchCornerLogos();
  }, [fetchCornerLogos]);

  useEffect(() => {
    const onAdsUpdated = () => fetchCornerLogos();
    socket.on('advertisements:updated', onAdsUpdated);
    socket.on('stream:ads_updated', onAdsUpdated);
    return () => {
      socket.off('advertisements:updated', onAdsUpdated);
      socket.off('stream:ads_updated', onAdsUpdated);
    };
  }, [fetchCornerLogos]);

  // Sync real-time score & break state in modal
  useEffect(() => {
    if (matchId) {
      getMatchBreakApi(matchId).then(res => {
        if (res?.success && res.data) {
          setBreakState(res.data);
        }
      }).catch(() => {});
    }

    const onScoreChange = (payload) => {
      if (!payload) return;
      const tId = payload.matchId || payload.matchUuid || payload.id;
      if (tId && String(tId) !== String(matchId)) return;

      if (payload.scores || payload.pickleball || payload.score) {
        setLiveScore(resolveScore(payload));
      } else if (payload.liveScoreSummary || payload.scoreSummary) {
        setLiveScore(payload.liveScoreSummary || payload.scoreSummary);
      } else if (payload.teamAScore !== undefined && payload.teamBScore !== undefined) {
        setLiveScore(`${payload.teamAScore} - ${payload.teamBScore}`);
      }

      const sTeam = payload.sportState?.servingTeam || payload.sport_state?.servingTeam || payload.servingTeam || payload.state?.sportState?.servingTeam || payload.state?.servingTeam;
      if (sTeam) {
        setServingTeam((sTeam === 'teamB' || sTeam === 'team_b') ? 'teamB' : 'teamA');
      } else if (payload.serveState?.isTeamAServing !== undefined) {
        setServingTeam(payload.serveState.isTeamAServing ? 'teamA' : 'teamB');
      }

      if (payload.sidesSwapped !== undefined || payload.sportState?.sidesSwapped !== undefined || payload.sport_state?.sidesSwapped !== undefined) {
        setSidesSwapped(Boolean(payload.sidesSwapped ?? payload.sportState?.sidesSwapped ?? payload.sport_state?.sidesSwapped));
      }

      // Feature 3: Trigger point score celebration animation on stream
      if (payload.type !== 'UNDO' && (payload.pointEvent || payload.type === 'POINT_SCORED' || payload.celebration)) {
        const scoringTeam = payload.pointEvent?.team || payload.scoringTeam || (payload.servingTeam === 'teamB' ? 'teamB' : 'teamA');
        const scoringTeamName = scoringTeam === 'teamB' ? teamBName : teamAName;
        const isMatchPoint = Boolean(payload.winnerTeamId || payload.isCompleted || payload.resultSummary);
        const isGamePoint = Boolean(payload.isGamePoint || payload.isSetPoint);

        setCelebrationEvent({
          eventId: payload.pointEvent?.eventId || `pt-${matchId}-${payload.eventSeq || Date.now()}`,
          eventSeq: payload.eventSeq || payload.seq,
          matchId,
          teamName: scoringTeamName,
          isMatchPoint,
          isGamePoint,
          scoreSummary: payload.scoreSummary || payload.liveScoreSummary || (payload.teamAScore !== undefined ? `${payload.teamAScore} - ${payload.teamBScore}` : ''),
          isServing: true,
          teamColor: scoringTeam === 'teamB' ? '#3b82f6' : '#10b981',
          isUndo: payload.type === 'UNDO' || payload.isUndo
        });
      }
    };

    const handleSidesSwapped = (payload) => {
      if (!payload) return;
      const tId = payload.matchId || payload.id;
      if (tId && String(tId) !== String(matchId)) return;
      setSidesSwapped(Boolean(payload.sidesSwapped));
    };

    const handleOverlayUpdated = (data) => {
      if (!data) return;
      const tId = data.matchId || data.id;
      if (tId && String(tId) !== String(matchId)) return;
      if (data.overlayConfig) {
        setOverlayConfig(prev => ({ ...prev, ...data.overlayConfig }));
      }
    };

    const handleBreakStart = (data) => {
      if (!data) return;
      const tId = data.matchId || data.id;
      if (tId && String(tId) !== String(matchId)) return;
      setBreakState({
        isBreak: true,
        reason: data.reason || 'Interval',
        startedAt: data.startedAt,
        expectedEndAt: data.expectedEndAt
      });
    };

    const handleBreakEnd = (data) => {
      if (data) {
        const tId = data.matchId || data.id;
        if (tId && String(tId) !== String(matchId)) return;
      }
      setBreakState({ isBreak: false, reason: '', startedAt: null, expectedEndAt: null });
    };

    socket.on('score:updated', onScoreChange);
    socket.on('match:pointScored', onScoreChange);
    socket.on('match:ballEvent', onScoreChange);
    socket.on('match:pickleballScore', onScoreChange);
    socket.on('match:sidesSwapped', handleSidesSwapped);
    socket.on('stream:overlay_updated', handleOverlayUpdated);
    socket.on('signage:matchUpdate', onScoreChange);
    socket.on('match:break:start', handleBreakStart);
    socket.on('match:break:end', handleBreakEnd);
    socket.on('match:break_updated', handleBreakStart);
    socket.on('stream:break_state', handleBreakStart);

    return () => {
      socket.off('score:updated', onScoreChange);
      socket.off('match:pointScored', onScoreChange);
      socket.off('match:ballEvent', onScoreChange);
      socket.off('match:pickleballScore', onScoreChange);
      socket.off('match:sidesSwapped', handleSidesSwapped);
      socket.off('stream:overlay_updated', handleOverlayUpdated);
      socket.off('signage:matchUpdate', onScoreChange);
      socket.off('match:break:start', handleBreakStart);
      socket.off('match:break:end', handleBreakEnd);
      socket.off('match:break_updated', handleBreakStart);
      socket.off('stream:break_state', handleBreakStart);
    };
  }, [matchId]);

  const handleToggleBreak = async () => {
    if (breakState.isBreak) {
      setBreakActionLoading(true);
      try {
        await endMatchBreakApi(matchId);
        setBreakState({ isBreak: false, reason: '', startedAt: null, expectedEndAt: null });
      } catch (err) {
        console.warn('End break error:', err);
      } finally {
        setBreakActionLoading(false);
      }
    } else {
      setShowBreakModal(true);
    }
  };

  const handleConfirmStartBreak = async () => {
    setBreakActionLoading(true);
    try {
      const durNum = breakDuration ? parseInt(breakDuration, 10) : null;
      const res = await startMatchBreakApi(matchId, {
        reason: breakReason,
        durationMinutes: isNaN(durNum) ? null : durNum
      });
      if (res?.success && res.data) {
        setBreakState(res.data);
      }
      setShowBreakModal(false);
    } catch (err) {
      console.warn('Start break error:', err);
    } finally {
      setBreakActionLoading(false);
    }
  };


  const [activeTab, setActiveTab] = useState('mobile'); // 'mobile' | 'external' | 'youtube' | 'overlay'
  const [streamData, setStreamData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Mobile Camera Broadcasting State
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraState, setCameraState] = useState('idle'); // 'idle' | 'acquiring' | 'active' | 'lost' | 'denied' | 'error'
  const [cameraErrorType, setCameraErrorType] = useState(null);
  const [cameraErrorDetail, setCameraErrorDetail] = useState('');
  const [facingMode, setFacingMode] = useState('environment'); // 'user' | 'environment'
  const [videoDevices, setVideoDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [streamStatus, setStreamStatus] = useState('IDLE');
  const [viewerCount, setViewerCount] = useState(0);

  // Grace period when live broadcast loses camera
  const [isGracePeriod, setIsGracePeriod] = useState(false);
  const [graceTimeLeft, setGraceTimeLeft] = useState(30);
  const graceTimerRef = useRef(null);

  // External Camera (RTMP / OBS / CCTV / GoPro) State
  const [revealStreamKey, setRevealStreamKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [cameraType, setCameraType] = useState('CCTV');
  const [cameraSourceUrl, setCameraSourceUrl] = useState('');
  const [cctvYoutubeKey, setCctvYoutubeKey] = useState('');
  const [cctvYoutubeWatchUrl, setCctvYoutubeWatchUrl] = useState('');
  const [cctvRelayActive, setCctvRelayActive] = useState(false);
  const [copiedIngest, setCopiedIngest] = useState(false);
  const [copiedOverlay, setCopiedOverlay] = useState(false);

  // YouTube Live State
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [youtubeTitle, setYoutubeTitle] = useState('');
  const [youtubePrivacy, setYoutubePrivacy] = useState('PUBLIC');
  const [youtubeVerified, setYoutubeVerified] = useState(false);

  // Overlay Settings State
  const [overlayConfig, setOverlayConfig] = useState({
    enabled: true,
    position: 'bottom',
    theme: 'modern_dark',
    showBallByBall: true,
    showTeamLogos: true,
    activePanel: 'none',
    panelTimer: 0,
    panelUpdatedAt: null,
    showCelebrations: true
  });
  const overlayConfigRef = useRef(overlayConfig);
  const panelHideTimerRef = useRef(null);
  const hasUserExplicitlySetTimerRef = useRef(false);

  useEffect(() => {
    overlayConfigRef.current = overlayConfig;
  }, [overlayConfig]);

  const clearPanelHideTimer = useCallback(() => {
    if (panelHideTimerRef.current) {
      clearTimeout(panelHideTimerRef.current);
      panelHideTimerRef.current = null;
    }
  }, []);

  // Clean up panel timer on unmount
  useEffect(() => {
    return () => {
      clearPanelHideTimer();
    };
  }, [clearPanelHideTimer]);
  const [celebrationEvent, setCelebrationEvent] = useState(null);

  const videoPreviewRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnectionsRef = useRef(new Map());
  const candidateQueuesRef = useRef(new Map());
  const pendingViewersRef = useRef(new Set());
  const isBroadcastingRef = useRef(isBroadcasting);
  const facingModeRef = useRef(facingMode);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    isBroadcastingRef.current = isBroadcasting;
  }, [isBroadcasting]);

  useEffect(() => {
    facingModeRef.current = facingMode;
  }, [facingMode]);

  // Fullscreen and Zoom Handlers
  const applyZoom = useCallback(async (newZoom) => {
    const clamped = Math.min(maxZoom, Math.max(1.0, +(Number(newZoom).toFixed(1))));
    setZoomLevel(clamped);

    // Apply native zoom to video track if available
    const videoTrack = localStreamRef.current?.getVideoTracks()?.[0];
    if (videoTrack?.applyConstraints) {
      try {
        const caps = videoTrack.getCapabilities ? videoTrack.getCapabilities() : null;
        if (caps && 'zoom' in caps) {
          await videoTrack.applyConstraints({
            advanced: [{ zoom: clamped }]
          });
          return;
        }
      } catch (err) {
        console.warn('[CameraManager] Native zoom constraint application failed:', err);
      }
    }
  }, [maxZoom]);

  const resetIdleTimer = useCallback(() => {
    setControlsVisible(true);
    if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
    idleTimeoutRef.current = setTimeout(() => {
      if (isFullscreen || isPseudoFullscreen) {
        setControlsVisible(false);
      }
    }, 3500);
  }, [isFullscreen, isPseudoFullscreen]);

  const handleToggleFullscreen = async () => {
    const el = cameraContainerRef.current;
    if (isFullscreen || isPseudoFullscreen) {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        try {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
        } catch (e) {}
      }
      setIsPseudoFullscreen(false);
      setIsFullscreen(false);
      try {
        if (window.screen?.orientation?.unlock) window.screen.orientation.unlock();
      } catch {}
    } else {
      if (el) {
        try {
          if (el.requestFullscreen) {
            await el.requestFullscreen();
          } else if (el.webkitRequestFullscreen) {
            await el.webkitRequestFullscreen();
          } else {
            setIsPseudoFullscreen(true);
          }
        } catch (e) {
          setIsPseudoFullscreen(true);
        }
      } else {
        setIsPseudoFullscreen(true);
      }
      try {
        if (window.screen?.orientation?.lock) {
          await window.screen.orientation.lock('landscape').catch(() => {});
        }
      } catch {}
    }
    resetIdleTimer();
  };

  useEffect(() => {
    const handleFsChange = () => {
      const activeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      setIsFullscreen(activeFs);
      if (!activeFs) {
        setIsPseudoFullscreen(false);
        try {
          if (window.screen?.orientation?.unlock) window.screen.orientation.unlock();
        } catch {}
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isPseudoFullscreen) {
          setIsPseudoFullscreen(false);
        }
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          try {
            if (document.exitFullscreen) document.exitFullscreen();
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
          } catch (err) {}
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPseudoFullscreen]);

  const getAuthHeaders = () => {
    if (typeof window === 'undefined') return {};
    const token = localStorage.getItem('turf_token') || localStorage.getItem('token') || sessionStorage.getItem('turf_token') || sessionStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // OBS Overlay URL (includes selected theme & bottom lower-third position)
  const overlayQuery = `?theme=${encodeURIComponent(overlayConfig.theme || 'modern_dark')}&position=${encodeURIComponent(overlayConfig.position || 'bottom')}`;
  const obsOverlayUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/matches/${matchId}/overlay${overlayQuery}`
    : `/matches/${matchId}/overlay${overlayQuery}`;

  // 1. Fetch current stream configuration
  const fetchStreamConfig = useCallback(async () => {
    if (!matchId) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await axios.get(`/api/matches/${matchId}/stream`, {
        headers: getAuthHeaders()
      });
      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        setStreamData(d);
        if (d.stream) {
          setStreamStatus(d.stream.status || 'IDLE');
          setIsBroadcasting(d.stream.status === 'LIVE');
          setViewerCount(d.stream.viewerCount || 0);
          if (d.stream.overlayConfig) {
            setOverlayConfig(prev => {
              const loaded = d.stream.overlayConfig;
              const merged = { ...prev, ...loaded };
              // Step 3: Default to Off (Manual) for every stream session unless explicitly set in current session
              if (!hasUserExplicitlySetTimerRef.current) {
                merged.panelTimer = 0;
              }
              if (d.stream.status !== 'LIVE') {
                merged.activePanel = 'none';
              }
              return merged;
            });
          }
          if (d.stream.youtubeLiveUrl) setYoutubeUrl(d.stream.youtubeLiveUrl);

          // Select tab matching stream method
          if (d.stream.streamingMethod === 'EXTERNAL_RTMP') setActiveTab('external');
          else if (d.stream.streamingMethod === 'YOUTUBE_LIVE') setActiveTab('youtube');
        }
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to load stream settings.');
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    fetchStreamConfig();
  }, [fetchStreamConfig]);

  // Grace Period Management (30 seconds)
  const startGracePeriod = useCallback(() => {
    if (graceTimerRef.current) clearInterval(graceTimerRef.current);
    setIsGracePeriod(true);
    setGraceTimeLeft(30);
    socket.emit('stream:camera_paused', { matchId });

    let remaining = 30;
    graceTimerRef.current = setInterval(() => {
      remaining -= 1;
      setGraceTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(graceTimerRef.current);
        graceTimerRef.current = null;
        setIsGracePeriod(false);
      }
    }, 1000);
  }, [matchId]);

  const cancelGracePeriod = useCallback(() => {
    if (graceTimerRef.current) {
      clearInterval(graceTimerRef.current);
      graceTimerRef.current = null;
    }
    setIsGracePeriod(false);
    setGraceTimeLeft(30);
  }, []);

  // Replace media tracks in all active WebRTC peer connections
  const replaceTracksInPeerConnections = useCallback((newStream) => {
    const videoTrack = newStream.getVideoTracks()[0];
    const audioTrack = newStream.getAudioTracks()[0];

    peerConnectionsRef.current.forEach((pc, socketId) => {
      try {
        const senders = pc.getSenders();
        senders.forEach((sender) => {
          if (sender.track?.kind === 'video' && videoTrack) {
            sender.replaceTrack(videoTrack).catch((e) => console.warn(`[WebRTC] Video replaceTrack error (${socketId}):`, e));
          } else if (sender.track?.kind === 'audio' && audioTrack) {
            sender.replaceTrack(audioTrack).catch((e) => console.warn(`[WebRTC] Audio replaceTrack error (${socketId}):`, e));
          }
        });
      } catch (err) {
        console.warn(`[WebRTC] Peer track update warning (${socketId}):`, err);
      }
    });
  }, []);

  // Handle sudden camera loss (track ended or permission revoked mid-stream)
  const handleCameraLost = useCallback(() => {
    console.warn('[CameraManager] Camera track ended or muted');
    setCameraActive(false);
    setCameraState('lost');
    setCameraErrorType('NotAllowedError');
    setCameraErrorDetail('Camera stream was interrupted or permission was disabled. Click "Retry Camera" to re-enable.');

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch (e) {}
      });
      localStreamRef.current = null;
    }
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }

    if (isBroadcastingRef.current) {
      startGracePeriod();
    }
  }, [startGracePeriod]);

  // Attach track.onended and track.onmute listeners
  const attachTrackListeners = useCallback((stream) => {
    stream.getTracks().forEach((track) => {
      const onEnded = () => {
        handleCameraLost();
      };
      const onMute = () => {
        if (track.readyState === 'ended' || track.muted) {
          handleCameraLost();
        }
      };
      track.addEventListener('ended', onEnded);
      track.addEventListener('mute', onMute);
    });
  }, [handleCameraLost]);

  // Enumerate built-in + external USB/capture-card cameras
  const refreshVideoDevices = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const vids = devices.filter((d) => d.kind === 'videoinput');
      setVideoDevices(vids);
    } catch {}
  }, []);

  useEffect(() => {
    refreshVideoDevices();
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', refreshVideoDevices);
      return () => navigator.mediaDevices.removeEventListener('devicechange', refreshVideoDevices);
    }
  }, [refreshVideoDevices]);

  // 2. Camera Management (Mobile / Web Phone & External USB Camera)
  const startCamera = async (mode = facingModeRef.current, isRelaxed = false, deviceIdOverride = undefined) => {
    setCameraState('acquiring');
    setErrorMsg('');
    setCameraErrorType(null);
    setCameraErrorDetail('');

    // Rule 1: Always stop all old tracks and set videoEl.srcObject = null before every new getUserMedia
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch (e) {}
      });
      localStreamRef.current = null;
    }
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }

    const activeDeviceId = deviceIdOverride !== undefined ? deviceIdOverride : selectedDeviceId;

    try {
      const videoConstraint = isRelaxed
        ? true
        : activeDeviceId
          ? {
              deviceId: { exact: activeDeviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 }
            }
          : {
              facingMode: mode,
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 }
            };

      const constraints = isRelaxed
        ? { video: true, audio: true }
        : {
            video: videoConstraint,
            audio: true
          };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      refreshVideoDevices();

      // Inspect camera capabilities for hardware optical/digital zoom
      const vTrack = stream.getVideoTracks()[0];
      if (vTrack?.getCapabilities) {
        try {
          const caps = vTrack.getCapabilities();
          if (caps && 'zoom' in caps) {
            setSupportsNativeZoom(true);
            if (caps.zoom?.max) {
              setMaxZoom(Math.min(5.0, caps.zoom.max));
            }
          } else {
            setSupportsNativeZoom(false);
            setMaxZoom(5.0);
          }
        } catch {
          setSupportsNativeZoom(false);
          setMaxZoom(5.0);
        }
      } else {
        setSupportsNativeZoom(false);
        setMaxZoom(5.0);
      }
      setZoomLevel(1.0);

      // Rule 2: Listen for ended and mute events on every track
      attachTrackListeners(stream);

      // Rule 4: Set muted, playsInline and autoPlay, and call videoEl.play() in try/catch
      if (videoPreviewRef.current) {
        videoPreviewRef.current.muted = true;
        videoPreviewRef.current.playsInline = true;
        videoPreviewRef.current.autoplay = true;
        videoPreviewRef.current.srcObject = stream;

        const playPromise = videoPreviewRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn('[CameraManager] Preview play deferred:', err.message);
          });
        }

        videoPreviewRef.current.onloadedmetadata = () => {
          if (videoPreviewRef.current) {
            videoPreviewRef.current.play().catch(() => {});
          }
        };
      }

      setCameraActive(true);
      setCameraState('active');

      // Rule 7: If broadcast is live, resume on same session and replace track in existing connections
      if (isBroadcastingRef.current) {
        cancelGracePeriod();
        replaceTracksInPeerConnections(stream);
        socket.emit('stream:camera_resumed', { matchId });
        socket.emit('stream:broadcaster_ready', { matchId });
      }

      // Automatically connect any viewers who joined before camera finished initializing
      if (pendingViewersRef.current.size > 0) {
        pendingViewersRef.current.forEach((socketId) => {
          handleViewerJoined({ socketId });
        });
        pendingViewersRef.current.clear();
      }

      return stream;
    } catch (err) {
      console.error('[CameraManager] Camera error:', err);
      setCameraActive(false);

      // Rule 5: OverconstrainedError -> retry automatically with relaxed constraints
      if (err.name === 'OverconstrainedError' && !isRelaxed) {
        console.warn('[CameraManager] Overconstrained, retrying with relaxed constraints...');
        return startCamera(mode, true);
      }

      // Rule 5: Handle errors separately with friendly messages
      let errType = 'Unknown';
      let friendlyMsg = err.message || 'Unable to access camera.';

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errType = 'NotAllowedError';
        friendlyMsg = 'Camera permission is blocked or was turned off. Please allow camera & microphone access in your browser address bar (lock icon) and click "Retry Camera".';
        setCameraState('denied');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errType = 'NotFoundError';
        friendlyMsg = 'No camera device found on this system. Please connect a webcam or use your phone camera.';
        setCameraState('error');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        errType = 'NotReadableError';
        friendlyMsg = 'Camera is currently in use by another app or browser tab. Please close other applications using the camera and click "Retry Camera".';
        setCameraState('error');
      } else if (err.name === 'AbortError') {
        errType = 'AbortError';
        friendlyMsg = 'Camera initialization was aborted. Please click "Retry Camera" to reconnect.';
        setCameraState('error');
      } else if (err.name === 'OverconstrainedError') {
        errType = 'OverconstrainedError';
        friendlyMsg = 'Camera constraints could not be satisfied. Please click "Retry Camera" to use standard settings.';
        setCameraState('error');
      } else {
        setCameraState('error');
      }

      setCameraErrorType(errType);
      setCameraErrorDetail(friendlyMsg);
      setErrorMsg(friendlyMsg);

      if (isBroadcastingRef.current) {
        startGracePeriod();
      }
    }
  };

  const stopCamera = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch (e) {}
      });
      localStreamRef.current = null;
    }
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraState('idle');
  };

  const toggleCameraFacing = async () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    facingModeRef.current = nextMode;
    setZoomLevel(1.0);
    if (cameraActive) {
      await startCamera(nextMode);
    }
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      const nextMuted = !isAudioMuted;
      audioTracks.forEach((t) => {
        t.enabled = !nextMuted;
      });
      setIsAudioMuted(nextMuted);
    }
  };

  // Rule 3: navigator.permissions.query for camera with change event (auto-reacquire on granted)
  useEffect(() => {
    let permStatus = null;
    let micStatus = null;
    let mounted = true;

    const setupPermissionsObserver = async () => {
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        try {
          permStatus = await navigator.permissions.query({ name: 'camera' });
          const onCameraChange = () => {
            if (!mounted) return;
            console.log('[CameraManager] Permission state change:', permStatus.state);
            if (permStatus.state === 'granted') {
              startCamera(facingModeRef.current);
            } else if (permStatus.state === 'denied') {
              setCameraState('denied');
              setCameraActive(false);
              setCameraErrorType('NotAllowedError');
              setCameraErrorDetail('Camera permission was blocked. Please click the address bar lock icon, set Camera to Allow, and click "Retry Camera".');
              stopCamera();
            }
          };
          permStatus.addEventListener('change', onCameraChange);
        } catch (e) {
          // Firefox / Safari partial permissions support
        }

        try {
          micStatus = await navigator.permissions.query({ name: 'microphone' });
          const onMicChange = () => {
            if (!mounted) return;
            if (micStatus.state === 'denied') {
              setIsAudioMuted(true);
            }
          };
          micStatus.addEventListener('change', onMicChange);
        } catch (e) {}
      }
    };

    setupPermissionsObserver();

    // Rule 8: Document visibility change handler (tab hidden/shown)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (localStreamRef.current) {
          const videoTrack = localStreamRef.current.getVideoTracks()[0];
          if (!videoTrack || videoTrack.readyState === 'ended') {
            console.warn('[CameraManager] Track ended while backgrounded, re-acquiring...');
            startCamera(facingModeRef.current);
          } else if (videoPreviewRef.current && videoPreviewRef.current.paused) {
            videoPreviewRef.current.play().catch(() => {});
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mounted = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (permStatus) {
        try { permStatus.removeEventListener('change', () => {}); } catch (e) {}
      }
    };
  }, []);

  // Rule 8: Clean up all tracks, timers and listeners on modal close and unmount
  useEffect(() => {
    return () => {
      cancelGracePeriod();
      stopCamera();
    };
  }, [cancelGracePeriod]);

  // 3. WebRTC Broadcaster Pipeline (Distribute mobile camera stream to viewers)
  useEffect(() => {
    if (!matchId) return;

    const handleConnect = () => {
      socket.emit('stream:join', { matchId, isBroadcaster: true });
      if (isBroadcastingRef.current) {
        socket.emit('stream:broadcaster_ready', { matchId });
      }
    };

    socket.emit('stream:join', { matchId, isBroadcaster: true });
    socket.on('connect', handleConnect);

    // When a viewer joins or requests an offer, create a WebRTC PeerConnection and send an Offer
    const handleViewerJoined = async ({ socketId }) => {
      if (!localStreamRef.current) {
        // Record pending viewer until camera starts
        pendingViewersRef.current.add(socketId);
        return;
      }

      try {
        if (peerConnectionsRef.current.has(socketId)) {
          try {
            peerConnectionsRef.current.get(socketId).close();
          } catch (e) {}
          peerConnectionsRef.current.delete(socketId);
        }

        const iceServers = streamData?.iceServers || [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' }
        ];

        const pc = new RTCPeerConnection({ iceServers });

        peerConnectionsRef.current.set(socketId, pc);

        // Add local camera tracks to the peer connection
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            socket.emit('stream:signal:candidate', {
              targetSocketId: socketId,
              candidate: event.candidate
            });
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        socket.emit('stream:signal:offer', {
          targetSocketId: socketId,
          sdp: offer
        });
      } catch (err) {
        console.warn('[Broadcaster] WebRTC offer creation warning:', err);
      }
    };

    // When viewer answers with SDP
    const handleAnswer = async ({ senderSocketId, sdp }) => {
      const pc = peerConnectionsRef.current.get(senderSocketId);
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));

          // Drain queued ICE candidates received before answer/remoteDescription was established
          const queue = candidateQueuesRef.current.get(senderSocketId) || [];
          for (const cand of queue) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            } catch (e) {
              console.warn('[Broadcaster] Queued candidate error:', e);
            }
          }
          candidateQueuesRef.current.delete(senderSocketId);
        } catch (err) {
          console.warn('[Broadcaster] Set remote description warning:', err);
        }
      }
    };

    // When viewer sends ICE candidate
    const handleCandidate = async ({ senderSocketId, candidate }) => {
      const pc = peerConnectionsRef.current.get(senderSocketId);
      if (!pc || !candidate) return;
      if (pc.remoteDescription) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.warn('[Broadcaster] Add ICE candidate notice:', err);
        }
      } else {
        const queue = candidateQueuesRef.current.get(senderSocketId) || [];
        queue.push(candidate);
        candidateQueuesRef.current.set(senderSocketId, queue);
      }
    };

    const handleViewerLeft = ({ socketId, viewerCount: count }) => {
      const pc = peerConnectionsRef.current.get(socketId);
      if (pc) {
        pc.close();
        peerConnectionsRef.current.delete(socketId);
      }
      candidateQueuesRef.current.delete(socketId);
      pendingViewersRef.current.delete(socketId);
      if (count !== undefined) setViewerCount(count);
    };

    const handleViewerCount = ({ viewerCount: count }) => {
      if (count !== undefined) setViewerCount(count);
    };

    socket.on('stream:viewer_joined', handleViewerJoined);
    socket.on('stream:request_offer', handleViewerJoined);
    socket.on('stream:signal:answer', handleAnswer);
    socket.on('stream:signal:candidate', handleCandidate);
    socket.on('stream:viewer_left', handleViewerLeft);
    socket.on('stream:viewer_count', handleViewerCount);

    return () => {
      socket.emit('stream:leave', { matchId });
      socket.off('connect', handleConnect);
      socket.off('stream:viewer_joined', handleViewerJoined);
      socket.off('stream:signal:answer', handleAnswer);
      socket.off('stream:signal:candidate', handleCandidate);
      socket.off('stream:viewer_left', handleViewerLeft);
      socket.off('stream:viewer_count', handleViewerCount);

      // Close all peer connections
      peerConnectionsRef.current.forEach(pc => pc.close());
      peerConnectionsRef.current.clear();
    };
  }, [matchId]);

  // 4. Start / Stop Broadcast Actions
  const handleStartMobileStream = async () => {
    setActionLoading(true);
    setErrorMsg('');
    try {
      if (!cameraActive) {
        await startCamera();
      }

      // Initialize or update stream on backend
      await axios.post(
        `/api/matches/${matchId}/stream`,
        { streamingMethod: 'MOBILE_CAMERA', title: `${matchData?.teamAName || 'Team A'} vs ${matchData?.teamBName || 'Team B'} - Live Camera Stream` },
        { headers: getAuthHeaders() }
      );

      // Set status to LIVE
      await axios.put(
        `/api/matches/${matchId}/stream/status`,
        { status: 'LIVE' },
        { headers: getAuthHeaders() }
      );

      setIsBroadcasting(true);
      setStreamStatus('LIVE');
      setSuccessMsg('🔴 Broadcaster is LIVE! Viewers can now watch your mobile camera feed.');
      socket.emit('stream:broadcaster_ready', { matchId });
      if (onStreamUpdated) onStreamUpdated();
      if (onStreamStatusChange) onStreamStatusChange({ status: 'LIVE', isLive: true });
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to start mobile live stream.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConnectCctv = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!cameraSourceUrl.trim()) {
      setErrorMsg('Please enter a CCTV RTSP/HLS URL or GoPro stream URL.');
      return;
    }
    setActionLoading(true);
    setErrorMsg('');
    try {
      const res = await axios.post(
        `/api/matches/${matchId}/stream/cctv`,
        {
          cameraType,
          cameraSourceUrl: cameraSourceUrl.trim(),
          youtubeStreamKey: cctvYoutubeKey.trim() || undefined,
          youtubeWatchUrl: cctvYoutubeWatchUrl.trim() || undefined
        },
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setCctvRelayActive(Boolean(res.data?.data?.relayActive));
        setStreamStatus('LIVE');
        setSuccessMsg(res.data.message || 'CCTV / External camera connected and LIVE!');
        await fetchStreamConfig();
        if (onStreamUpdated) onStreamUpdated();
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to connect CCTV / External camera.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStopCctv = async () => {
    setActionLoading(true);
    setErrorMsg('');
    try {
      await axios.post(`/api/matches/${matchId}/stream/cctv/stop`, {}, { headers: getAuthHeaders() });
      setCctvRelayActive(false);
      setStreamStatus('ENDED');
      setSuccessMsg('CCTV / External camera stream stopped.');
      await fetchStreamConfig();
      if (onStreamUpdated) onStreamUpdated();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to stop CCTV stream.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndStream = async () => {
    if (!window.confirm('Are you sure you want to end this live broadcast? Viewers will be notified.')) {
      return;
    }

    setActionLoading(true);
    setErrorMsg('');
    try {
      await axios.put(
        `/api/matches/${matchId}/stream/status`,
        { status: 'ENDED' },
        { headers: getAuthHeaders() }
      );

      stopCamera();
      setIsBroadcasting(false);
      setStreamStatus('ENDED');
      setSuccessMsg('Live stream ended.');
      if (onStreamUpdated) onStreamUpdated();
      if (onStreamStatusChange) onStreamStatusChange({ status: 'ENDED', isLive: false });
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to end stream.');
    } finally {
      setActionLoading(false);
    }
  };

  // 5. External RTMP Stream Setup
  const handleSetupExternal = async () => {
    setActionLoading(true);
    setErrorMsg('');
    try {
      await axios.post(
        `/api/matches/${matchId}/stream`,
        { streamingMethod: 'EXTERNAL_RTMP' },
        { headers: getAuthHeaders() }
      );
      await fetchStreamConfig();
      setSuccessMsg('External encoder configured! Paste the RTMP Ingest URL and Stream Key into OBS Studio.');
      if (onStreamUpdated) onStreamUpdated();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to setup external streaming.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRegenerateKey = async () => {
    if (!window.confirm('Regenerating will invalidate your current stream key in OBS. Continue?')) {
      return;
    }
    setActionLoading(true);
    try {
      const res = await axios.post(
        `/api/matches/${matchId}/stream/regenerate-key`,
        {},
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setSuccessMsg('Stream key regenerated successfully.');
        await fetchStreamConfig();
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to regenerate stream key.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleExternalBroadcast = async () => {
    const activeStreamObj = streamData?.stream || streamData;
    const currentlyLive = activeStreamObj?.status === 'LIVE' || streamStatus === 'LIVE';
    setActionLoading(true);
    setErrorMsg('');
    try {
      if (currentlyLive) {
        await axios.put(
          `/api/matches/${matchId}/stream/status`,
          { status: 'ENDED' },
          { headers: getAuthHeaders() }
        );
        socket.emit('stream:ended', { matchId });
        setStreamStatus('ENDED');
        setSuccessMsg('External RTMP broadcast ended.');
      } else {
        await axios.post(
          `/api/matches/${matchId}/stream`,
          { streamingMethod: 'EXTERNAL_RTMP' },
          { headers: getAuthHeaders() }
        );
        await axios.put(
          `/api/matches/${matchId}/stream/status`,
          { status: 'LIVE' },
          { headers: getAuthHeaders() }
        );
        socket.emit('stream:started', { matchId, streamingMethod: 'EXTERNAL_RTMP' });
        setStreamStatus('LIVE');
        setSuccessMsg('External RTMP broadcast is now LIVE!');
      }
      await fetchStreamConfig();
      if (onStreamUpdated) onStreamUpdated();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to update external broadcast status.');
    } finally {
      setActionLoading(false);
    }
  };

  // 6. YouTube Live Setup
  const handleSaveYouTube = async (e) => {
    e.preventDefault();
    if (!youtubeUrl.trim()) {
      setErrorMsg('Please enter a valid YouTube Live URL, Studio URL, or Video ID.');
      return;
    }

    const detectedId = parseYouTubeId(youtubeUrl);
    if (!detectedId) {
      if (isYouTubeStreamKeyOrRtmp(youtubeUrl)) {
        setErrorMsg('You entered a YouTube Stream Key or RTMP URL. This belongs in OBS Studio/streaming software to send video to YouTube. To connect the stream to TurfSpot for spectators, please paste your YouTube Video URL (e.g. from your browser address bar: studio.youtube.com/video/... or youtube.com/watch?v=...) or your 11-character Video ID.');
      } else {
        setErrorMsg('Invalid YouTube URL or Video ID. Supported formats: studio.youtube.com/video/ID, youtube.com/watch?v=ID, youtube.com/live/ID, youtu.be/ID, or direct 11-character Video ID.');
      }
      return;
    }

    setActionLoading(true);
    setErrorMsg('');
    try {
      const canonicalUrl = `https://www.youtube.com/watch?v=${detectedId}`;
      await axios.post(
        `/api/matches/${matchId}/stream`,
        {
          streamingMethod: 'YOUTUBE_LIVE',
          youtubeLiveUrl: canonicalUrl,
          title: youtubeTitle.trim(),
          privacyStatus: youtubePrivacy
        },
        { headers: getAuthHeaders() }
      );

      await axios.put(
        `/api/matches/${matchId}/stream/status`,
        { status: 'LIVE' },
        { headers: getAuthHeaders() }
      );

      await fetchStreamConfig();
      setSuccessMsg(`YouTube Live broadcast (ID: ${detectedId}) linked! Viewers on Turf will now watch your YouTube live stream.`);
      if (onStreamUpdated) onStreamUpdated();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to link YouTube broadcast.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnlinkYouTube = async () => {
    setActionLoading(true);
    setErrorMsg('');
    try {
      await axios.post(
        `/api/matches/${matchId}/stream/end`,
        {},
        { headers: getAuthHeaders() }
      );
      setYoutubeUrl('');
      await fetchStreamConfig();
      setSuccessMsg('YouTube stream unlinked from this match.');
      if (onStreamUpdated) onStreamUpdated();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to unlink YouTube stream.');
    } finally {
      setActionLoading(false);
    }
  };

  // 7. Save Overlay Config
  const handleSaveOverlay = useCallback(async (updates) => {
    const current = overlayConfigRef.current;
    const next = { ...current, ...updates };
    overlayConfigRef.current = next;
    setOverlayConfig(next);
    try {
      await axios.put(
        `/api/matches/${matchId}/stream/overlay`,
        next,
        { headers: getAuthHeaders() }
      );
    } catch (err) {
      console.warn('Failed to save overlay config:', err);
    }
  }, [matchId]);

  // Unified Show-on-Stream Panel Selection Handler (Modal + Fullscreen)
  const handleSelectPanel = useCallback((panel) => {
    clearPanelHideTimer();
    const now = Date.now();

    if (panel === 'none') {
      handleSaveOverlay({ activePanel: 'none', panelUpdatedAt: now });
      return;
    }

    // Set active panel explicitly ('points' or 'awards')
    handleSaveOverlay({ activePanel: panel, panelUpdatedAt: now });

    // Step 4: Countdown starts ONLY if auto-hide duration is explicitly chosen (15s, 30s, or 60s)
    const currentTimer = Number(overlayConfigRef.current?.panelTimer || 0);
    if (currentTimer > 0) {
      panelHideTimerRef.current = setTimeout(() => {
        handleSaveOverlay({ activePanel: 'none', panelUpdatedAt: Date.now() });
      }, currentTimer * 1000);
    }
  }, [clearPanelHideTimer, handleSaveOverlay]);

  // Unified Auto-Hide Selection Handler (Modal + Fullscreen)
  const handleTimerChange = useCallback((newTimer) => {
    hasUserExplicitlySetTimerRef.current = true;
    const timerSec = Number(newTimer) || 0;
    const now = Date.now();

    handleSaveOverlay({ panelTimer: timerSec, panelUpdatedAt: now });
    clearPanelHideTimer();

    // If panel is currently visible and non-zero timer was chosen, start fresh countdown from this moment
    const currentActive = overlayConfigRef.current?.activePanel;
    if (currentActive && currentActive !== 'none' && timerSec > 0) {
      panelHideTimerRef.current = setTimeout(() => {
        handleSaveOverlay({ activePanel: 'none', panelUpdatedAt: Date.now() });
      }, timerSec * 1000);
    }
  }, [clearPanelHideTimer, handleSaveOverlay]);

  // Helper to parse individual scores from live score string "8 - 5"
  const parseScoresFromLiveScore = (scoreStr) => {
    if (!scoreStr || typeof scoreStr !== 'string') return { scoreA: 0, scoreB: 0 };
    const parts = scoreStr.split('-').map(s => parseInt(s.trim(), 10));
    if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return { scoreA: parts[0], scoreB: parts[1] };
    }
    return { scoreA: 0, scoreB: 0 };
  };

  const { scoreA: parsedScoreA, scoreB: parsedScoreB } = parseScoresFromLiveScore(liveScore);

  if (isMinimized) {
    return (
      <div
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 99999,
          background: 'rgba(15, 23, 42, 0.95)',
          backdropFilter: 'blur(10px)',
          border: '1.5px solid rgba(239, 68, 68, 0.5)',
          borderRadius: '14px',
          boxShadow: '0 12px 36px rgba(0, 0, 0, 0.65)',
          padding: '0.75rem 1.15rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          color: '#ffffff'
        }}
      >
        <Radio size={18} className="animate-pulse" color="#ef4444" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#f8fafc' }}>
            {isBroadcasting ? '🔴 LIVE Camera Active' : 'Camera On'}
          </span>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            {viewerCount} Viewer{viewerCount === 1 ? '' : 's'} watching
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          style={{
            background: 'rgba(255, 255, 255, 0.12)',
            border: 'none',
            color: '#ffffff',
            borderRadius: '8px',
            padding: '0.35rem 0.75rem',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Expand Controls
        </button>
        <button
          type="button"
          onClick={async () => {
            if (isBroadcasting) {
              if (window.confirm('End the live broadcast?')) {
                await handleEndStream();
                onClose();
              }
            } else {
              stopCamera();
              onClose();
            }
          }}
          title="End broadcast"
          style={{
            background: 'transparent',
            border: 'none',
            color: '#ef4444',
            cursor: 'pointer',
            padding: '0.2rem'
          }}
        >
          <X size={18} />
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: 'rgba(0, 0, 0, 0.8)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem'
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '850px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-card, #0f172a)',
          borderRadius: '20px',
          border: '1.5px solid rgba(255, 255, 255, 0.15)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-color, rgba(255,255,255,0.1))',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '10px',
                background: isBroadcasting ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.15)',
                color: isBroadcasting ? '#ef4444' : '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Radio size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>
                Live Match Streaming
              </h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted, #475569)' }}>
                {teamAName} vs {teamBName} • Match #{matchNumber}{courtName ? ` • ${courtName}` : ''}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            {isBroadcasting && (
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                title="Minimize (Keep broadcasting in background)"
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: 'var(--text-muted, #94a3b8)',
                  cursor: 'pointer',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.75rem',
                  fontWeight: 600
                }}
              >
                <Minimize2 size={13} />
                <span>Minimize</span>
              </button>
            )}

            <button
              onClick={async () => {
                if (isBroadcasting) {
                  const endNow = window.confirm(
                    'You are currently broadcasting live.\n\n• Click OK to END the stream.\n• Click Cancel to MINIMIZE and keep streaming in the background.'
                  );
                  if (endNow) {
                    await handleEndStream();
                    onClose();
                  } else {
                    setIsMinimized(true);
                  }
                  return;
                }
                stopCamera();
                onClose();
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted, #94a3b8)',
                cursor: 'pointer',
                padding: '0.3rem'
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border-color, #e2e8f0)',
            background: 'var(--bg-secondary, #f8fafc)',
            overflowX: 'auto'
          }}
        >
          {[
            { id: 'mobile', label: '📱 Mobile Camera', icon: <Smartphone size={15} /> },
            { id: 'external', label: '🎥 External / OBS', icon: <Video size={15} /> },
            { id: 'youtube', label: '▶️ YouTube Live', icon: <Youtube size={15} /> },
            { id: 'overlay', label: '✨ Scoreboard Overlay', icon: <Sparkles size={15} /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: '1 0 auto',
                minWidth: '132px',
                padding: '0.8rem 0.85rem',
                border: 'none',
                background: activeTab === tab.id ? 'var(--bg-card, #ffffff)' : 'transparent',
                borderBottom: activeTab === tab.id ? '3px solid #10b981' : '3px solid transparent',
                color: activeTab === tab.id ? '#059669' : 'var(--text-muted, #475569)',
                fontWeight: activeTab === tab.id ? 800 : 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {/* Notification Messages */}
          {successMsg && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.75rem 1rem', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#10b981', fontSize: '0.86rem' }}>
              <CheckCircle size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.75rem 1rem', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', fontSize: '0.86rem' }}>
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* TAB 1: MOBILE CAMERA STREAMING                              */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'mobile' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h4 style={{ margin: 0, color: '#f8fafc', fontWeight: 800 }}>
                    Stream Directly from Mobile Phone / Browser Camera
                  </h4>
                  <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Broadcast match video directly to viewers with live scoreboard compositing.
                  </p>
                </div>

                {isBroadcasting && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.25rem 0.65rem', borderRadius: '20px', background: 'rgba(239, 68, 68, 0.25)', border: '1px solid #ef4444', color: '#ef4444', fontWeight: 800, fontSize: '0.75rem' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                    LIVE • {viewerCount} Viewers
                  </span>
                )}
              </div>

              {/* Camera Preview Area with Live Scoreboard Overlay */}
              <div
                ref={cameraContainerRef}
                onClick={resetIdleTimer}
                onMouseMove={resetIdleTimer}
                onTouchStart={(e) => {
                  if (e.touches.length === 2) {
                    const dx = e.touches[0].clientX - e.touches[1].clientX;
                    const dy = e.touches[0].clientY - e.touches[1].clientY;
                    touchStartDistRef.current = Math.hypot(dx, dy);
                    touchStartZoomRef.current = zoomLevel;
                  }
                  resetIdleTimer();
                }}
                onTouchMove={(e) => {
                  if (e.touches.length === 2 && touchStartDistRef.current) {
                    const dx = e.touches[0].clientX - e.touches[1].clientX;
                    const dy = e.touches[0].clientY - e.touches[1].clientY;
                    const dist = Math.hypot(dx, dy);
                    const factor = dist / touchStartDistRef.current;
                    const nextZ = Math.min(maxZoom, Math.max(1.0, +(touchStartZoomRef.current * factor).toFixed(1)));
                    applyZoom(nextZ);
                  }
                  resetIdleTimer();
                }}
                onTouchEnd={() => {
                  touchStartDistRef.current = null;
                }}
                style={
                  (isFullscreen || isPseudoFullscreen)
                    ? {
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        width: '100vw',
                        height: '100dvh',
                        zIndex: 99999,
                        borderRadius: 0,
                        margin: 0,
                        background: '#000000',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }
                    : {
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16 / 9',
                        borderRadius: '14px',
                        overflow: 'hidden',
                        background: '#090d16',
                        border: '1.5px solid rgba(255, 255, 255, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }
                }
              >
                <video
                  ref={videoPreviewRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: cameraActive ? 'block' : 'none',
                    transform: !supportsNativeZoom && zoomLevel > 1.0 ? `scale(${zoomLevel})` : 'none',
                    transformOrigin: 'center center',
                    transition: 'transform 0.1s ease-out'
                  }}
                />

                {/* ── CORNER LOGO OVERLAYS: TOP-LEFT & TOP-RIGHT ── */}
                {cameraActive && (
                  <>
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
                      customStyle={!isFullscreen && !isPseudoFullscreen ? { marginRight: '2.5rem' } : {}}
                    />
                  </>
                )}

                {/* ── ITEM 3: MATCH BREAK MODE OVERLAY (Sponsor Carousel or Clean Card) ── */}
                {breakState?.isBreak && (
                  <MatchBreakOverlay
                    breakState={breakState}
                    breakAds={breakAds}
                    tournamentName={matchData?.tournament?.name || matchData?.tournamentName}
                    currentScore={liveScore}
                    teamAName={teamAName}
                    teamBName={teamBName}
                  />
                )}

                {/* ── FEATURE 2: BROADCASTER OVERLAY PANEL (STANDINGS / AWARDS) ── */}
                {cameraActive && (
                  <StreamOverlayPanel
                    activePanel={overlayConfig?.activePanel || 'none'}
                    tournamentId={matchData?.tournamentId || matchData?.tournament_id || matchData?.tournament?.id}
                    currentPlayingTeamNames={[teamAName, teamBName]}
                    panelTimer={overlayConfig?.panelTimer || 0}
                    panelUpdatedAt={overlayConfig?.panelUpdatedAt}
                    onClose={() => handleSelectPanel('none')}
                    isBroadcaster={true}
                    isFullscreen={isFullscreen || isPseudoFullscreen}
                  />
                )}

                {/* ── FEATURE 3: BROADCASTER SCORE CELEBRATION ANIMATION ── */}
                {cameraActive && (
                  <StreamCelebrationBanner
                    celebrationEvent={celebrationEvent}
                    enabled={overlayConfig?.showCelebrations !== false}
                    onCelebrationComplete={() => setCelebrationEvent(null)}
                  />
                )}

                {/* Fullscreen / Exit Fullscreen Button */}
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  style={{
                    position: 'absolute',
                    top: (isFullscreen || isPseudoFullscreen) ? '1.25rem' : '0.65rem',
                    right: (isFullscreen || isPseudoFullscreen) ? '1.25rem' : '0.65rem',
                    zIndex: 30,
                    background: 'rgba(15, 23, 42, 0.75)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '8px',
                    color: '#ffffff',
                    padding: '0.4rem 0.65rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    opacity: (isFullscreen || isPseudoFullscreen) ? (controlsVisible ? 1 : 0) : 1,
                    pointerEvents: (isFullscreen || isPseudoFullscreen) && !controlsVisible ? 'none' : 'auto',
                    transition: 'opacity 0.25s ease'
                  }}
                  title={(isFullscreen || isPseudoFullscreen) ? 'Exit Fullscreen (Esc)' : 'Enter Fullscreen'}
                >
                  {(isFullscreen || isPseudoFullscreen) ? (
                    <>
                      <Minimize2 size={15} />
                      <span>Exit Fullscreen</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 size={15} />
                      <span>Fullscreen</span>
                    </>
                  )}
                </button>

                {/* Compact Floating Controls Bar in Fullscreen (Auto-hides on idle) */}
                {(isFullscreen || isPseudoFullscreen) && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '1.25rem',
                      left: '1.25rem',
                      zIndex: 30,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      background: 'rgba(15, 23, 42, 0.85)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '10px',
                      padding: '0.35rem 0.65rem',
                      opacity: controlsVisible ? 1 : 0,
                      pointerEvents: controlsVisible ? 'auto' : 'none',
                      transition: 'opacity 0.25s ease',
                      flexWrap: 'wrap'
                    }}
                  >
                    <button
                      type="button"
                      onClick={toggleCameraFacing}
                      disabled={!cameraActive}
                      className="btn btn-outline btn-xs"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', borderRadius: '6px', color: '#fff' }}
                    >
                      <RotateCw size={13} />
                      {facingMode === 'user' ? 'Front' : 'Rear'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleAudio}
                      disabled={!cameraActive}
                      className="btn btn-outline btn-xs"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', borderRadius: '6px', color: isAudioMuted ? '#f87171' : '#fff' }}
                    >
                      {isAudioMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                      {isAudioMuted ? 'Muted' : 'Mic'}
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleBreak}
                      disabled={breakActionLoading}
                      className="btn btn-outline btn-xs"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        borderRadius: '6px',
                        background: breakState.isBreak ? 'rgba(245, 158, 11, 0.25)' : 'transparent',
                        color: breakState.isBreak ? '#fbbf24' : '#fff',
                        borderColor: breakState.isBreak ? '#fbbf24' : 'inherit'
                      }}
                    >
                      <Coffee size={13} />
                      {breakState.isBreak ? 'Break' : 'Break'}
                    </button>
                    {/* Compact Zoom in Fullscreen */}
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', borderLeft: '1px solid rgba(255,255,255,0.2)', paddingLeft: '0.45rem' }}>
                      <button
                        type="button"
                        onClick={() => applyZoom(Math.max(1.0, +(zoomLevel - 0.2).toFixed(1)))}
                        disabled={!cameraActive || zoomLevel <= 1.0}
                        style={{ background: 'transparent', border: 'none', color: '#ffffff', cursor: 'pointer', padding: '2px', display: 'flex' }}
                        title="Zoom Out"
                      >
                        <Minus size={13} />
                      </button>
                      <input
                        type="range"
                        min="1.0"
                        max={maxZoom}
                        step="0.1"
                        value={zoomLevel}
                        onChange={(e) => applyZoom(parseFloat(e.target.value))}
                        disabled={!cameraActive}
                        style={{ width: '55px', accentColor: '#38bdf8', cursor: 'pointer' }}
                      />
                      <button
                        type="button"
                        onClick={() => applyZoom(Math.min(maxZoom, +(zoomLevel + 0.2).toFixed(1)))}
                        disabled={!cameraActive || zoomLevel >= maxZoom}
                        style={{ background: 'transparent', border: 'none', color: '#ffffff', cursor: 'pointer', padding: '2px', display: 'flex' }}
                        title="Zoom In"
                      >
                        <Plus size={13} />
                      </button>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#38bdf8', minWidth: '30px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                        {zoomLevel.toFixed(1)}x
                      </span>
                    </div>
                    {/* Live Broadcast button */}
                    {!isBroadcasting ? (
                      <button
                        type="button"
                        onClick={handleStartMobileStream}
                        disabled={actionLoading}
                        className="btn btn-xs"
                        style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff', fontWeight: 800, borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginLeft: '0.25rem' }}
                      >
                        <Radio size={13} /> Go Live
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleEndStream}
                        disabled={actionLoading}
                        className="btn btn-xs"
                        style={{ background: 'linear-gradient(135deg, #475569, #334155)', color: '#fff', fontWeight: 800, borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginLeft: '0.25rem' }}
                      >
                        <Square size={13} /> Stop
                      </button>
                    )}

                    {/* Divider */}
                    <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.2)', margin: '0 0.15rem' }} />

                    {/* ── ITEM 2: FULLSCREEN SHOW-ON-STREAM CONTROLS ── */}
                    <button
                      type="button"
                      onClick={() => handleSelectPanel('points')}
                      className="btn btn-outline btn-xs"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        borderRadius: '6px',
                        background: overlayConfig?.activePanel === 'points' ? 'rgba(16, 185, 129, 0.25)' : 'transparent',
                        borderColor: overlayConfig?.activePanel === 'points' ? '#10b981' : 'rgba(255,255,255,0.2)',
                        color: overlayConfig?.activePanel === 'points' ? '#34d399' : '#ffffff',
                        fontWeight: overlayConfig?.activePanel === 'points' ? 800 : 500
                      }}
                      title="Show Points Table on Stream"
                    >
                      <Table size={13} />
                      <span>Table</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectPanel('awards')}
                      className="btn btn-outline btn-xs"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        borderRadius: '6px',
                        background: overlayConfig?.activePanel === 'awards' ? 'rgba(245, 158, 11, 0.25)' : 'transparent',
                        borderColor: overlayConfig?.activePanel === 'awards' ? '#fbbf24' : 'rgba(255,255,255,0.2)',
                        color: overlayConfig?.activePanel === 'awards' ? '#fde047' : '#ffffff',
                        fontWeight: overlayConfig?.activePanel === 'awards' ? 800 : 500
                      }}
                      title="Show Awards & Leaders on Stream"
                    >
                      <Trophy size={13} />
                      <span>Awards</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectPanel('none')}
                      className="btn btn-outline btn-xs"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        borderRadius: '6px',
                        background: 'transparent',
                        borderColor: 'rgba(255,255,255,0.2)',
                        color: '#94a3b8',
                        fontWeight: 500
                      }}
                      title="Hide Broadcast Panel"
                    >
                      <EyeOff size={13} />
                      <span>Hide</span>
                    </button>

                    {/* More Popover Button */}
                    <div style={{ position: 'relative' }}>
                      <button
                        type="button"
                        onClick={() => setShowFsMorePopover(prev => !prev)}
                        className="btn btn-outline btn-xs"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          borderRadius: '6px',
                          background: showFsMorePopover ? 'rgba(56, 189, 248, 0.25)' : 'transparent',
                          borderColor: showFsMorePopover ? '#38bdf8' : 'rgba(255,255,255,0.2)',
                          color: showFsMorePopover ? '#38bdf8' : '#ffffff'
                        }}
                        title="Stream Settings (Celebrations & Auto-Hide)"
                      >
                        <Sliders size={13} />
                        <span>More</span>
                      </button>

                      {/* Small More Popover */}
                      {showFsMorePopover && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '120%',
                            left: 0,
                            zIndex: 40,
                            background: 'rgba(15, 23, 42, 0.95)',
                            backdropFilter: 'blur(12px)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '10px',
                            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.7)',
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            minWidth: '180px'
                          }}
                        >
                          {/* Celebrations Toggle */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                            <span style={{ fontSize: '0.72rem', color: '#e2e8f0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Sparkles size={12} color="#fbbf24" /> Celebrations:
                            </span>
                            <button
                              type="button"
                              onClick={() => handleSaveOverlay({ showCelebrations: overlayConfig?.showCelebrations === false ? true : false })}
                              style={{
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                border: 'none',
                                cursor: 'pointer',
                                background: overlayConfig?.showCelebrations !== false ? '#10b981' : '#475569',
                                color: '#ffffff'
                              }}
                            >
                              {overlayConfig?.showCelebrations !== false ? 'ON' : 'OFF'}
                            </button>
                          </div>

                          {/* Auto-Hide Dropdown */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                            <span style={{ fontSize: '0.72rem', color: '#e2e8f0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Clock size={12} color="#38bdf8" /> Auto-Hide:
                            </span>
                            <select
                              value={overlayConfig?.panelTimer || 0}
                              onChange={(e) => handleTimerChange(e.target.value)}
                              style={{
                                background: 'rgba(30, 41, 59, 0.8)',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                borderRadius: '6px',
                                color: '#ffffff',
                                fontSize: '0.68rem',
                                padding: '2px 6px',
                                cursor: 'pointer'
                              }}
                            >
                              <option value={0}>Off (Manual)</option>
                              <option value={15}>15s</option>
                              <option value={30}>30s</option>
                              <option value={60}>60s</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Active Grace Period Overlay during Live Broadcast */}
                {isGracePeriod && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'rgba(15, 23, 42, 0.92)',
                      backdropFilter: 'blur(8px)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '1.5rem',
                      textAlign: 'center',
                      zIndex: 10
                    }}
                  >
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: 'rgba(239, 68, 68, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '0.85rem',
                        border: '1.5px solid rgba(239, 68, 68, 0.4)'
                      }}
                    >
                      <AlertCircle size={26} color="#ef4444" />
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#f87171', marginBottom: '0.35rem' }}>
                      Camera Lost — Reconnecting...
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#cbd5e1', maxWidth: '340px', marginBottom: '1.1rem', lineHeight: 1.45 }}>
                      Live session maintained. Grace period: <strong style={{ color: '#38bdf8' }}>{graceTimeLeft}s</strong> remaining before stream pauses.
                    </div>
                    <button
                      onClick={() => startCamera(facingModeRef.current)}
                      className="btn btn-sm"
                      style={{
                        background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontWeight: 700,
                        padding: '0.55rem 1.25rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <RefreshCw size={15} />
                      Retry Camera Now
                    </button>
                  </div>
                )}

                {/* Offline / Acquiring / Denied / Error Preview States */}
                {!cameraActive && !isGracePeriod && (
                  <div style={{ textAlign: 'center', padding: '1.5rem', color: '#94a3b8', maxWidth: '440px' }}>
                    {cameraState === 'acquiring' ? (
                      <div>
                        <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(56, 189, 248, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem auto' }}>
                          <RotateCw size={22} color="#38bdf8" style={{ animation: 'spin 1.5s linear infinite' }} />
                        </div>
                        <h5 style={{ margin: '0 0 0.35rem 0', color: '#ffffff', fontWeight: 700 }}>Starting Camera...</h5>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: '#94a3b8' }}>
                          Requesting camera & microphone access...
                        </p>
                      </div>
                    ) : cameraState === 'denied' || cameraErrorType === 'NotAllowedError' ? (
                      <div>
                        <div style={{ width: '46px', height: '46px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem auto', border: '1.5px solid rgba(239, 68, 68, 0.3)' }}>
                          <Shield size={24} color="#ef4444" />
                        </div>
                        <h5 style={{ margin: '0 0 0.35rem 0', color: '#f87171', fontWeight: 800 }}>Camera Permission Blocked</h5>
                        <p style={{ margin: '0 0 1rem 0', fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                          Camera permission was turned off. To re-enable: click the <strong>lock/tune icon</strong> in your browser address bar, set Camera to <strong>Allow</strong>, and click Retry below.
                        </p>
                        <button
                          onClick={() => startCamera(facingModeRef.current)}
                          className="btn btn-sm"
                          style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', borderRadius: '8px', fontWeight: 700, padding: '0.55rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                        >
                          <RefreshCw size={14} />
                          Retry Camera
                        </button>
                      </div>
                    ) : cameraState === 'lost' ? (
                      <div>
                        <div style={{ width: '46px', height: '46px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem auto' }}>
                          <AlertCircle size={24} color="#f59e0b" />
                        </div>
                        <h5 style={{ margin: '0 0 0.35rem 0', color: '#fbbf24', fontWeight: 700 }}>Camera Lost</h5>
                        <p style={{ margin: '0 0 1rem 0', fontSize: '0.82rem', color: '#cbd5e1' }}>
                          Camera feed was disconnected or permission revoked.
                        </p>
                        <button
                          onClick={() => startCamera(facingModeRef.current)}
                          className="btn btn-sm"
                          style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', borderRadius: '8px', fontWeight: 700, padding: '0.55rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                        >
                          <RefreshCw size={14} />
                          Retry Camera
                        </button>
                      </div>
                    ) : cameraState === 'error' ? (
                      <div>
                        <div style={{ width: '46px', height: '46px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem auto' }}>
                          <AlertCircle size={24} color="#ef4444" />
                        </div>
                        <h5 style={{ margin: '0 0 0.35rem 0', color: '#ffffff', fontWeight: 700 }}>
                          {cameraErrorType === 'NotReadableError' ? 'Camera In Use by Another App' :
                           cameraErrorType === 'NotFoundError' ? 'No Camera Device Found' :
                           cameraErrorType === 'OverconstrainedError' ? 'Camera Constraints Error' :
                           cameraErrorType === 'AbortError' ? 'Camera Initialization Aborted' : 'Camera Error'}
                        </h5>
                        <p style={{ margin: '0 0 1rem 0', fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                          {cameraErrorDetail || 'An error occurred while accessing the camera.'}
                        </p>
                        <button
                          onClick={() => startCamera(facingModeRef.current)}
                          className="btn btn-sm"
                          style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', borderRadius: '8px', fontWeight: 700, padding: '0.55rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                        >
                          <RefreshCw size={14} />
                          Retry Camera
                        </button>
                      </div>
                    ) : (
                      <div>
                        <Camera size={42} color="#64748b" style={{ margin: '0 auto 0.75rem auto' }} />
                        <h5 style={{ margin: '0 0 0.35rem 0', color: '#ffffff' }}>Camera Preview Offline</h5>
                        <p style={{ margin: '0 0 1rem 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                          Click below to enable your camera and microphone preview.
                        </p>
                        <button
                          onClick={() => startCamera(facingModeRef.current)}
                          className="btn btn-sm"
                          style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', borderRadius: '8px', fontWeight: 700, padding: '0.55rem 1.25rem' }}
                        >
                          Enable Camera Preview
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* ── FEATURE 4: COLOURFUL SCOREBOARD LOWER-THIRD ON CAMERA ── */}
                {cameraActive && (
                  <StreamScoreboardStrip
                    leftTeam={sidesSwapped ? {
                      name: teamBName,
                      score: parsedScoreB,
                      isServing: servingTeam === 'teamB',
                      serverNum: matchData?.currentServerNum || null,
                      logo: matchData?.team_b_logo || matchData?.teamB?.logo
                    } : {
                      name: teamAName,
                      score: parsedScoreA,
                      isServing: servingTeam === 'teamA',
                      serverNum: matchData?.currentServerNum || null,
                      logo: matchData?.team_a_logo || matchData?.teamA?.logo
                    }}
                    rightTeam={sidesSwapped ? {
                      name: teamAName,
                      score: parsedScoreA,
                      isServing: servingTeam === 'teamA',
                      serverNum: matchData?.currentServerNum || null,
                      logo: matchData?.team_a_logo || matchData?.teamA?.logo
                    } : {
                      name: teamBName,
                      score: parsedScoreB,
                      isServing: servingTeam === 'teamB',
                      serverNum: matchData?.currentServerNum || null,
                      logo: matchData?.team_b_logo || matchData?.teamB?.logo
                    }}
                    gameInfo={matchData?.gameNumber ? `Game ${matchData.gameNumber}` : 'Game 1'}
                    isLive={isBroadcasting}
                    isBreak={breakState.isBreak}
                    isBroadcaster={true}
                    customStyle={{
                      bottom: (isFullscreen || isPseudoFullscreen) ? '1.5rem' : '0.75rem',
                      left: (isFullscreen || isPseudoFullscreen) ? '1.5rem' : '0.75rem',
                      right: (isFullscreen || isPseudoFullscreen) ? '1.5rem' : '0.75rem'
                    }}
                  />
                )}
              </div>

              {/* Camera & Broadcast Controls */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  {videoDevices.length > 0 && (
                    <select
                      aria-label="Select Camera (Built-in or External USB)"
                      value={selectedDeviceId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSelectedDeviceId(nextId);
                        if (cameraActive) {
                          startCamera(facingMode, false, nextId);
                        }
                      }}
                      style={{
                        maxWidth: '210px',
                        padding: '0.38rem 0.65rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color, #cbd5e1)',
                        background: 'var(--bg-card, #ffffff)',
                        color: 'var(--text-heading, #0f172a)',
                        fontSize: '0.8rem',
                        fontWeight: 600
                      }}
                    >
                      <option value="">Default ({facingMode === 'user' ? 'Front' : 'Rear'} Camera)</option>
                      {videoDevices.map((dev, idx) => (
                        <option key={dev.deviceId || idx} value={dev.deviceId}>
                          {dev.label || `Camera ${idx + 1} (External / USB)`}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    onClick={toggleCameraFacing}
                    disabled={!cameraActive}
                    className="btn btn-outline btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', borderRadius: '8px' }}
                  >
                    <RotateCw size={14} />
                    {facingMode === 'user' ? 'Front Camera' : 'Rear Camera'}
                  </button>

                  <button
                    onClick={toggleAudio}
                    disabled={!cameraActive}
                    className="btn btn-outline btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', borderRadius: '8px', color: isAudioMuted ? '#f87171' : 'inherit' }}
                  >
                    {isAudioMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    {isAudioMuted ? 'Muted' : 'Mic Active'}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleBreak}
                    disabled={breakActionLoading}
                    className="btn btn-outline btn-sm"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      borderRadius: '8px',
                      background: breakState.isBreak ? 'rgba(245, 158, 11, 0.25)' : 'transparent',
                      color: breakState.isBreak ? '#fbbf24' : 'inherit',
                      borderColor: breakState.isBreak ? '#fbbf24' : 'inherit',
                      fontWeight: 700
                    }}
                    title="Display Match Break sponsor ads & countdown to viewers"
                  >
                    <Coffee size={14} />
                    {breakState.isBreak ? '⏸️ On Break • End' : 'Break'}
                  </button>

                  {/* Zoom Controls */}
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: 'rgba(15, 23, 42, 0.65)',
                      padding: '0.25rem 0.55rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.12)'
                    }}
                    title="Camera Zoom"
                  >
                    <button
                      type="button"
                      onClick={() => applyZoom(Math.max(1.0, +(zoomLevel - 0.2).toFixed(1)))}
                      disabled={!cameraActive || zoomLevel <= 1.0}
                      style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer', padding: '2px', display: 'flex' }}
                      title="Zoom Out"
                    >
                      <Minus size={13} />
                    </button>
                    <input
                      type="range"
                      min="1.0"
                      max={maxZoom}
                      step="0.1"
                      value={zoomLevel}
                      onChange={(e) => applyZoom(parseFloat(e.target.value))}
                      disabled={!cameraActive}
                      style={{ width: '65px', accentColor: '#38bdf8', cursor: 'pointer' }}
                    />
                    <button
                      type="button"
                      onClick={() => applyZoom(Math.min(maxZoom, +(zoomLevel + 0.2).toFixed(1)))}
                      disabled={!cameraActive || zoomLevel >= maxZoom}
                      style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer', padding: '2px', display: 'flex' }}
                      title="Zoom In"
                    >
                      <Plus size={13} />
                    </button>
                    <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#38bdf8', minWidth: '34px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                      {zoomLevel.toFixed(1)}x
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {!isBroadcasting ? (
                    <button
                      onClick={handleStartMobileStream}
                      disabled={actionLoading}
                      className="btn btn-sm"
                      style={{
                        background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                        color: '#fff',
                        fontWeight: 800,
                        padding: '0.55rem 1.25rem',
                        borderRadius: '10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)'
                      }}
                    >
                      <Radio size={16} />
                      Go Live (Start Stream)
                    </button>
                  ) : (
                    <button
                      onClick={handleEndStream}
                      disabled={actionLoading}
                      className="btn btn-sm"
                      style={{
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid #ef4444',
                        color: '#ef4444',
                        fontWeight: 800,
                        padding: '0.55rem 1.25rem',
                        borderRadius: '10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem'
                      }}
                    >
                      <Square size={14} />
                      End Live Broadcast
                    </button>
                  )}
                </div>
              </div>

              {/* ── FEATURE 2 & 3: SHOW ON STREAM & BROADCAST OVERLAY CONTROLS ── */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.75)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '12px',
                  padding: '0.65rem 0.85rem',
                  marginTop: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '0.02em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    📺 Show on Stream:
                  </span>

                  <div style={{ display: 'inline-flex', borderRadius: '8px', background: 'rgba(0, 0, 0, 0.35)', padding: '2px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    {/* Points Table Button */}
                    <button
                      type="button"
                      onClick={() => handleSelectPanel('points')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        background: overlayConfig?.activePanel === 'points' ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'transparent',
                        color: overlayConfig?.activePanel === 'points' ? '#ffffff' : '#cbd5e1',
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <Table size={13} /> Points Table
                    </button>

                    {/* Awards & Leaders Button */}
                    <button
                      type="button"
                      onClick={() => handleSelectPanel('awards')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        background: overlayConfig?.activePanel === 'awards' ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : 'transparent',
                        color: overlayConfig?.activePanel === 'awards' ? '#ffffff' : '#cbd5e1',
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <Trophy size={13} /> Awards & Leaders
                    </button>

                    {/* Hide Button */}
                    <button
                      type="button"
                      onClick={() => handleSelectPanel('none')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        background: 'transparent',
                        color: '#94a3b8',
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <EyeOff size={13} /> Hide
                    </button>
                  </div>

                  {/* Auto-Hide Timer Selector */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={13} style={{ color: '#94a3b8' }} />
                    <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Auto-Hide:</span>
                    <select
                      value={overlayConfig?.panelTimer || 0}
                      onChange={(e) => handleTimerChange(e.target.value)}
                      style={{
                        background: 'rgba(0, 0, 0, 0.4)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        color: '#38bdf8',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        borderRadius: '6px',
                        padding: '2px 6px',
                        cursor: 'pointer'
                      }}
                    >
                      <option value={0}>Off (Manual)</option>
                      <option value={15}>15s</option>
                      <option value={30}>30s</option>
                      <option value={60}>60s</option>
                    </select>
                  </div>
                </div>

                {/* Celebrations Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={13} style={{ color: overlayConfig?.showCelebrations !== false ? '#facc15' : '#64748b' }} />
                  <span style={{ fontSize: '0.74rem', color: '#cbd5e1', fontWeight: 600 }}>Celebrations:</span>
                  <button
                    type="button"
                    onClick={() => handleSaveOverlay({ showCelebrations: overlayConfig?.showCelebrations === false ? true : false })}
                    style={{
                      padding: '2px 8px',
                      borderRadius: '6px',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      background: overlayConfig?.showCelebrations !== false ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                      color: overlayConfig?.showCelebrations !== false ? '#34d399' : '#94a3b8',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    {overlayConfig?.showCelebrations !== false ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* TAB 2: EXTERNAL CAMERA & OBS RTMP SETUP                     */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'external' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <h4 style={{ margin: 0, color: 'var(--text-heading, #0f172a)', fontWeight: 800 }}>
                  External Camera &amp; Professional Streaming Setup (OBS / RTMP)
                </h4>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: 'var(--text-muted, #475569)' }}>
                  Stream using OBS Studio, vMix, Wirecast, or external RTMP hardware encoders.
                </p>
              </div>

              {(() => {
                const activeStreamObj = streamData?.stream || streamData;
                const streamKey = activeStreamObj?.streamKey;
                const ingestUrl = activeStreamObj?.ingestUrl || 'rtmp://playzo.duckdns.org/live';

                if (!streamKey) {
                  return (
                    <div style={{ textAlign: 'center', padding: '1.5rem', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '12px' }}>
                      <Video size={36} color="#2563eb" style={{ margin: '0 auto 0.75rem auto' }} />
                      <h5 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-heading, #0f172a)', fontWeight: 800 }}>Initialize External Ingest Credentials</h5>
                      <p style={{ margin: '0 0 1rem 0', fontSize: '0.82rem', color: 'var(--text-muted, #475569)' }}>
                        Generate your unique RTMP ingest endpoint and stream key for this match.
                      </p>
                      <button
                        onClick={handleSetupExternal}
                        disabled={actionLoading}
                        className="btn btn-primary btn-sm"
                        style={{ borderRadius: '8px', fontWeight: 700 }}
                      >
                        Generate RTMP Stream Key
                      </button>
                    </div>
                  );
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {/* RTMP Ingest Endpoint */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)', marginBottom: '0.35rem' }}>
                        Server / Ingest URL
                      </label>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          readOnly
                          value={ingestUrl}
                          style={{
                            flex: 1,
                            minWidth: '180px',
                            padding: '0.55rem 0.85rem',
                            borderRadius: '8px',
                            background: 'var(--bg-card, #ffffff)',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            color: 'var(--text-heading, #0f172a)',
                            fontFamily: 'monospace',
                            fontSize: '0.84rem'
                          }}
                        />
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(ingestUrl);
                            setCopiedIngest(true);
                            setTimeout(() => setCopiedIngest(false), 2500);
                          }}
                          className="btn btn-outline btn-sm"
                          style={{ borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                        >
                          {copiedIngest ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                          {copiedIngest ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    {/* Masked Stream Key */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)' }}>
                          Stream Key (Keep Private)
                        </label>
                        <button
                          onClick={handleRegenerateKey}
                          disabled={actionLoading}
                          style={{ background: 'transparent', border: 'none', color: '#d97706', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                        >
                          <RefreshCw size={12} />
                          Regenerate Key
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <input
                          type={revealStreamKey ? 'text' : 'password'}
                          readOnly
                          value={streamKey}
                          style={{
                            flex: 1,
                            minWidth: '160px',
                            padding: '0.55rem 0.85rem',
                            borderRadius: '8px',
                            background: 'var(--bg-card, #ffffff)',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            color: 'var(--text-heading, #0f172a)',
                            fontFamily: 'monospace',
                            fontSize: '0.84rem'
                          }}
                        />
                        <button
                          onClick={() => setRevealStreamKey(!revealStreamKey)}
                          className="btn btn-outline btn-sm"
                          style={{ borderRadius: '8px', padding: '0.55rem 0.75rem' }}
                        >
                          {revealStreamKey ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(streamKey);
                            setCopiedKey(true);
                            setTimeout(() => setCopiedKey(false), 2500);
                          }}
                          className="btn btn-outline btn-sm"
                          style={{ borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                        >
                          {copiedKey ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                          {copiedKey ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>

                  {/* OBS Browser Source Live Scoreboard Overlay URL */}
                  <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
                      <Monitor size={16} color="#059669" />
                      <strong style={{ fontSize: '0.88rem', color: 'var(--text-heading, #0f172a)' }}>OBS Browser Source Score Overlay</strong>
                    </div>
                    <p style={{ margin: '0 0 0.65rem 0', fontSize: '0.8rem', color: 'var(--text-muted, #475569)' }}>
                      Add this URL as a Browser Source in OBS Studio (1920x1080, transparent background) for automated TV broadcast graphics:
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        readOnly
                        value={obsOverlayUrl}
                        style={{
                          flex: 1,
                          minWidth: '180px',
                          padding: '0.45rem 0.75rem',
                          borderRadius: '8px',
                          background: 'var(--bg-card, #ffffff)',
                          border: '1px solid rgba(16, 185, 129, 0.35)',
                          color: 'var(--text-heading, #0f172a)',
                          fontSize: '0.82rem',
                          fontFamily: 'monospace'
                        }}
                      />
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(obsOverlayUrl);
                          setCopiedOverlay(true);
                          setTimeout(() => setCopiedOverlay(false), 2500);
                        }}
                        className="btn btn-sm"
                        style={{ background: '#10b981', color: '#fff', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}
                      >
                        {copiedOverlay ? <Check size={14} /> : <Copy size={14} />}
                        {copiedOverlay ? 'Copied' : 'Copy Overlay URL'}
                      </button>
                    </div>
                  </div>

                  {/* External RTMP Go Live / End Broadcast Toggle */}
                  <button
                    type="button"
                    onClick={handleToggleExternalBroadcast}
                    disabled={actionLoading}
                    className="btn btn-sm"
                    style={{
                      width: '100%',
                      padding: '0.7rem 1rem',
                      borderRadius: '10px',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      background: (activeStreamObj?.status === 'LIVE' || streamStatus === 'LIVE')
                        ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                        : 'linear-gradient(135deg, #10b981, #059669)',
                      color: '#ffffff',
                      border: 'none',
                      cursor: actionLoading ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {actionLoading
                      ? 'Updating Broadcast...'
                      : (activeStreamObj?.status === 'LIVE' || streamStatus === 'LIVE')
                        ? 'End External Camera Broadcast'
                        : 'Go Live with External Camera / OBS'}
                  </button>

                  {/* CCTV (RTSP/HLS) & GoPro Direct Connect + YouTube Push */}
                  <div style={{ padding: '1rem', borderRadius: '12px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #cbd5e1)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <strong style={{ fontSize: '0.9rem', color: 'var(--text-heading, #0f172a)' }}>
                          CCTV (RTSP / IP Cam) &amp; GoPro Connect
                        </strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted, #475569)' }}>
                          Stream directly on TurfSpot and optionally push simultaneously to YouTube Live.
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        {[
                          { id: 'CCTV', label: 'CCTV / IP Cam' },
                          { id: 'GOPRO', label: 'GoPro / Action Cam' }
                        ].map((ct) => (
                          <button
                            key={ct.id}
                            type="button"
                            onClick={() => setCameraType(ct.id)}
                            className="btn btn-sm"
                            style={{
                              fontSize: '0.74rem',
                              padding: '0.3rem 0.65rem',
                              borderRadius: '999px',
                              fontWeight: 700,
                              background: cameraType === ct.id ? '#10b981' : 'var(--bg-card, #ffffff)',
                              color: cameraType === ct.id ? '#ffffff' : 'var(--text-heading, #0f172a)',
                              border: '1px solid var(--border-color, #cbd5e1)'
                            }}
                          >
                            {ct.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)', marginBottom: '0.25rem' }}>
                        {cameraType === 'CCTV' ? 'CCTV RTSP / HLS Stream URL *' : 'GoPro / External RTMP / HLS URL *'}
                      </label>
                      <input
                        type="text"
                        placeholder={cameraType === 'CCTV' ? 'rtsp://admin:pass@192.168.1.50:554/stream1 or https://.../live.m3u8' : 'rtmp://... or https://.../gopro.m3u8'}
                        value={cameraSourceUrl}
                        onChange={(e) => setCameraSourceUrl(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.55rem 0.8rem',
                          borderRadius: '8px',
                          background: 'var(--bg-card, #ffffff)',
                          border: '1px solid var(--border-color, #cbd5e1)',
                          color: 'var(--text-heading, #0f172a)',
                          fontSize: '0.82rem',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                      <div style={{ flex: '1 1 180px' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)', marginBottom: '0.25rem' }}>
                          YouTube Stream Key (Optional Push)
                        </label>
                        <input
                          type="password"
                          placeholder="xxxx-xxxx-xxxx-xxxx-xxxx"
                          value={cctvYoutubeKey}
                          onChange={(e) => setCctvYoutubeKey(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            background: 'var(--bg-card, #ffffff)',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            color: 'var(--text-heading, #0f172a)',
                            fontSize: '0.8rem',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                      <div style={{ flex: '1 1 180px' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)', marginBottom: '0.25rem' }}>
                          YouTube Watch URL (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="https://youtube.com/watch?v=..."
                          value={cctvYoutubeWatchUrl}
                          onChange={(e) => setCctvYoutubeWatchUrl(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            background: 'var(--bg-card, #ffffff)',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            color: 'var(--text-heading, #0f172a)',
                            fontSize: '0.8rem',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={handleConnectCctv}
                        disabled={actionLoading}
                        className="btn btn-sm"
                        style={{
                          flex: 1,
                          padding: '0.6rem 0.9rem',
                          borderRadius: '8px',
                          fontWeight: 700,
                          background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                          color: '#ffffff',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        {actionLoading ? 'Connecting...' : `Connect ${cameraType} & Go Live`}
                      </button>
                      {(cctvRelayActive || activeStreamObj?.status === 'LIVE') && (
                        <button
                          type="button"
                          onClick={handleStopCctv}
                          disabled={actionLoading}
                          className="btn btn-sm"
                          style={{
                            padding: '0.6rem 0.9rem',
                            borderRadius: '8px',
                            fontWeight: 700,
                            background: '#ef4444',
                            color: '#ffffff',
                            border: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          Stop {cameraType}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* TAB 3: YOUTUBE LIVE INTEGRATION                             */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'youtube' && (() => {
            const detectedYtId = parseYouTubeId(youtubeUrl);
            const isKeyOrRtmp = isYouTubeStreamKeyOrRtmp(youtubeUrl);
            const activeStreamObj = streamData?.stream || streamData;
            const currentYtId = activeStreamObj?.youtubeVideoId || parseYouTubeId(activeStreamObj?.youtubeLiveUrl || activeStreamObj?.youtubeUrl);
            const isYtActive = (activeStreamObj?.streamingMethod === 'YOUTUBE_LIVE' || activeStreamObj?.streamingMethod === 'YOUTUBE') && activeStreamObj?.status === 'LIVE';

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <h4 style={{ margin: 0, color: 'var(--text-heading, #0f172a)', fontWeight: 800 }}>
                      YouTube Live Broadcast Integration
                    </h4>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.84rem', color: 'var(--text-muted, #475569)', lineHeight: 1.45 }}>
                      Link your YouTube Live broadcast to this match so viewers on TurfSpot watch the stream live with interactive scoreboards and sponsor ads.
                    </p>
                  </div>

                  {isYtActive && currentYtId && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.3rem 0.75rem',
                        borderRadius: '20px',
                        background: 'rgba(239, 68, 68, 0.2)',
                        border: '1px solid #ef4444',
                        color: '#f87171',
                        fontWeight: 800,
                        fontSize: '0.75rem'
                      }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                        BROADCAST LIVE
                      </span>
                    </div>
                  )}
                </div>

                {/* Currently Linked Stream Card */}
                {currentYtId && isYtActive && (
                  <div style={{
                    padding: '1rem',
                    borderRadius: '10px',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <Youtube size={22} color="#ef4444" />
                        <div>
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                            Currently Streaming YouTube Broadcast
                          </span>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#ffffff' }}>
                            {activeStreamObj?.title || 'YouTube Live Match'}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <a
                          href={`https://www.youtube.com/watch?v=${currentYtId}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.35rem 0.75rem',
                            borderRadius: '6px',
                            background: 'rgba(255,255,255,0.08)',
                            color: '#60a5fa',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            textDecoration: 'none'
                          }}
                        >
                          <ExternalLink size={14} /> Open on YouTube
                        </a>

                        <button
                          type="button"
                          onClick={handleUnlinkYouTube}
                          disabled={actionLoading}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.35rem 0.75rem',
                            borderRadius: '6px',
                            background: 'rgba(239, 68, 68, 0.15)',
                            border: '1px solid rgba(239, 68, 68, 0.4)',
                            color: '#f87171',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Unlink Broadcast
                        </button>
                      </div>
                    </div>

                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                      Linked Video ID: <code style={{ color: '#facc15', background: 'rgba(0,0,0,0.4)', padding: '2px 6px', borderRadius: '4px' }}>{currentYtId}</code>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSaveYouTube} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)', marginBottom: '0.35rem' }}>
                      YouTube Live URL, Studio URL, or Video ID
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. studio.youtube.com/video/RG7ws07JlY4 or youtube.com/watch?v=... or Video ID"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '8px',
                        background: 'var(--bg-card, #ffffff)',
                        border: detectedYtId
                          ? '1.5px solid #10b981'
                          : isKeyOrRtmp
                          ? '1.5px solid #f59e0b'
                          : '1px solid var(--border-color, #cbd5e1)',
                        color: 'var(--text-heading, #0f172a)',
                        fontSize: '0.88rem',
                        boxSizing: 'border-box'
                      }}
                    />

                    {/* Feedback: Valid Video ID detected */}
                    {detectedYtId && (
                      <div style={{
                        marginTop: '0.5rem',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '8px',
                        background: 'rgba(34, 197, 94, 0.12)',
                        border: '1px solid rgba(34, 197, 94, 0.35)',
                        fontSize: '0.8rem',
                        color: '#86efac',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <CheckCircle size={16} color="#22c55e" />
                        <span>
                          Valid YouTube broadcast detected! Video ID: <strong style={{ color: '#ffffff', letterSpacing: '0.5px' }}>{detectedYtId}</strong>
                        </span>
                      </div>
                    )}

                    {/* Feedback: User pasted Stream Key or RTMP URL */}
                    {isKeyOrRtmp && (
                      <div style={{
                        marginTop: '0.6rem',
                        padding: '0.85rem 1rem',
                        borderRadius: '8px',
                        background: 'rgba(245, 158, 11, 0.12)',
                        border: '1px solid rgba(245, 158, 11, 0.45)',
                        fontSize: '0.82rem',
                        color: '#fef3c7',
                        lineHeight: 1.5
                      }}>
                        <div style={{ fontWeight: 800, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
                          <AlertCircle size={16} color="#fbbf24" />
                          YouTube Stream Key / Ingest URL Detected
                        </div>
                        <div style={{ color: '#f1f5f9' }}>
                          The text you entered (<code style={{ background: 'rgba(0,0,0,0.5)', padding: '2px 6px', borderRadius: '4px', color: '#fde68a' }}>{youtubeUrl.trim()}</code>) is a YouTube RTMP stream key. Stream keys are entered in <strong>OBS Studio / encoder software</strong> to send video to YouTube.
                        </div>
                        <div style={{ marginTop: '0.5rem', color: '#cbd5e1' }}>
                          To link this stream to TurfSpot for spectators to watch:
                          <ol style={{ margin: '0.35rem 0 0 1.2rem', padding: 0 }}>
                            <li>Look at your browser address bar in YouTube Studio (e.g. <code style={{ color: '#67e8f9' }}>https://studio.youtube.com/video/.../livestreaming</code>)</li>
                            <li>Or click the <strong>Share</strong> arrow in YouTube Studio to copy the link (<code style={{ color: '#67e8f9' }}>https://youtu.be/...</code>)</li>
                            <li>Or paste your 11-character Video ID directly (e.g. <code style={{ color: '#67e8f9' }}>RG7ws07JlY4</code>)</li>
                          </ol>
                        </div>
                      </div>
                    )}

                    {!detectedYtId && !isKeyOrRtmp && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #475569)', marginTop: '0.35rem', display: 'block' }}>
                        Supported formats: <code>studio.youtube.com/video/ID</code>, <code>youtube.com/watch?v=ID</code>, <code>youtube.com/live/ID</code>, <code>youtu.be/ID</code>, or direct 11-character Video ID
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                    <div style={{ flex: '2 1 200px', minWidth: 0 }}>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)', marginBottom: '0.35rem' }}>
                        Stream Title (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Grand Final Match Live"
                        value={youtubeTitle}
                        onChange={(e) => setYoutubeTitle(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.6rem 0.85rem',
                          borderRadius: '8px',
                          background: 'var(--bg-card, #ffffff)',
                          border: '1px solid var(--border-color, #cbd5e1)',
                          color: 'var(--text-heading, #0f172a)',
                          fontSize: '0.86rem',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div style={{ flex: '1 1 130px', minWidth: '130px' }}>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)', marginBottom: '0.35rem' }}>
                        Privacy Setting
                      </label>
                      <select
                        value={youtubePrivacy}
                        onChange={(e) => setYoutubePrivacy(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.6rem 2rem 0.6rem 0.85rem',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-card, #ffffff)',
                          border: '1px solid var(--border-color, #cbd5e1)',
                          color: 'var(--text-heading, #0f172a)',
                          fontSize: '0.86rem',
                          boxSizing: 'border-box'
                        }}
                      >
                        <option value="PUBLIC">Public</option>
                        <option value="UNLISTED">Unlisted</option>
                        <option value="PRIVATE">Private</option>
                      </select>
                    </div>
                  </div>

                  {/* YouTube Live OBS & Streaming Guide */}
                  <div style={{
                    padding: '0.9rem 1rem',
                    borderRadius: '10px',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    fontSize: '0.82rem',
                    color: '#7f1d1d',
                    lineHeight: 1.5
                  }}>
                    <strong style={{ color: '#dc2626', display: 'block', marginBottom: '0.35rem' }}>
                      📌 Streaming to YouTube with OBS &amp; Turf Scoreboard:
                    </strong>
                    1. In OBS Studio: Open <em>Settings &gt; Stream</em> &gt; Service: <strong>YouTube - RTMPS</strong>, then paste your Stream Key.<br />
                    2. In TurfSpot / PRISM Live: Switch to the <strong>Scoreboard Overlay</strong> tab &gt; copy the Overlay link &gt; add it as Browser Source / Web Widget.<br />
                    3. Paste your YouTube Video link above and click Link &amp; Activate. Spectators across web and mobile will immediately watch your match!
                  </div>

                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="btn btn-primary btn-sm"
                    style={{
                      borderRadius: '8px',
                      fontWeight: 700,
                      padding: '0.65rem 1.25rem',
                      background: 'linear-gradient(135deg, #ef4444, #b91c1c)',
                      boxShadow: '0 4px 12px rgba(239, 68, 68, 0.35)',
                      cursor: actionLoading ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {actionLoading ? 'Linking Broadcast...' : (isYtActive ? 'Update YouTube Live Link' : 'Link & Activate YouTube Live Stream')}
                  </button>
                </form>
              </div>
            );
          })()}

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* TAB 4: SCOREBOARD OVERLAY CONFIG                            */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'overlay' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <h4 style={{ margin: 0, color: 'var(--text-heading, #0f172a)', fontWeight: 800 }}>
                  Live Scoreboard Overlay Configuration
                </h4>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: 'var(--text-muted, #475569)' }}>
                  Customize the dynamic scoreboard displayed on OBS broadcasts and viewer video players.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                {/* Overlay Enable/Disable */}
                <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={overlayConfig.enabled !== false}
                      onChange={(e) => handleSaveOverlay({ enabled: e.target.checked })}
                    />
                    <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-heading, #0f172a)' }}>Enable Overlay</span>
                  </label>
                  <p style={{ margin: '0.35rem 0 0 1.5rem', fontSize: '0.78rem', color: 'var(--text-muted, #475569)' }}>
                    Show scoreboard on top of the live video broadcast.
                  </p>
                </div>

                {/* Position */}
                <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', color: '#ffffff', marginBottom: '0.35rem' }}>
                    Screen Position
                  </label>
                  <select
                    value={overlayConfig.position || 'bottom'}
                    onChange={(e) => handleSaveOverlay({ position: e.target.value })}
                    style={{ width: '100%', padding: '0.45rem 2.5rem 0.45rem 0.65rem', borderRadius: '6px', backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.2)', color: '#fff' }}
                  >
                    <option value="bottom">Lower Third (Bottom)</option>
                    <option value="top">Top Header Bar</option>
                  </select>
                </div>

                {/* Theme */}
                <div style={{ padding: '1rem', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', color: '#ffffff', marginBottom: '0.35rem' }}>
                    Graphics Theme
                  </label>
                  <select
                    value={overlayConfig.theme || 'modern_dark'}
                    onChange={(e) => handleSaveOverlay({ theme: e.target.value })}
                    style={{ width: '100%', padding: '0.45rem 2.5rem 0.45rem 0.65rem', borderRadius: '6px', backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', marginBottom: '0.6rem' }}
                  >
                    <option value="modern_dark">Modern Dark Glass</option>
                    <option value="broadcast_pro">Broadcast Pro Metallic</option>
                    <option value="vibrant">Vibrant Emerald Sports</option>
                    <option value="championship_gold">Championship Gold</option>
                    <option value="clean_light">Clean Light Glass</option>
                    <option value="crimson_live">Crimson Pro Live</option>
                  </select>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {[
                      { id: 'modern_dark', label: 'Dark Glass', color: '#0f172a' },
                      { id: 'broadcast_pro', label: 'Pro Steel', color: '#1e293b' },
                      { id: 'vibrant', label: 'Emerald', color: '#065f46' },
                      { id: 'championship_gold', label: 'Gold', color: '#b45309' },
                      { id: 'clean_light', label: 'Light Glass', color: '#f1f5f9', darkText: true },
                      { id: 'crimson_live', label: 'Crimson', color: '#991b1b' }
                    ].map((t) => {
                      const active = (overlayConfig.theme || 'modern_dark') === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleSaveOverlay({ theme: t.id })}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.3rem 0.6rem',
                            borderRadius: '999px',
                            border: active ? '1.5px solid #10b981' : '1px solid rgba(255,255,255,0.18)',
                            background: t.color,
                            color: t.darkText ? '#0f172a' : '#ffffff',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Score Pati Preview (16:9 Landscape YouTube Frame) */}
                {(() => {
                  const PREVIEW_THEMES = {
                    modern_dark: { barBg: 'rgba(15, 23, 42, 0.92)', headerBg: 'rgba(0,0,0,0.45)', border: 'rgba(255,255,255,0.2)', title: '#10b981', text: '#ffffff', badgeA: '#10b981', badgeB: '#3b82f6' },
                    broadcast_pro: { barBg: 'rgba(30, 41, 59, 0.95)', headerBg: 'rgba(2,6,23,0.65)', border: 'rgba(148,163,184,0.45)', title: '#38bdf8', text: '#f8fafc', badgeA: '#0ea5e9', badgeB: '#6366f1' },
                    vibrant: { barBg: 'rgba(6, 78, 59, 0.95)', headerBg: 'rgba(2,44,34,0.6)', border: 'rgba(52,211,153,0.45)', title: '#34d399', text: '#ffffff', badgeA: '#10b981', badgeB: '#14b8a6' },
                    championship_gold: { barBg: 'rgba(24, 24, 27, 0.95)', headerBg: 'rgba(0,0,0,0.6)', border: 'rgba(245,158,11,0.55)', title: '#fbbf24', text: '#ffffff', badgeA: '#f59e0b', badgeB: '#eab308' },
                    clean_light: { barBg: 'rgba(255, 255, 255, 0.96)', headerBg: 'rgba(241,245,249,0.95)', border: 'rgba(15,23,42,0.16)', title: '#059669', text: '#0f172a', badgeA: '#10b981', badgeB: '#2563eb' },
                    crimson_live: { barBg: 'rgba(45, 12, 22, 0.95)', headerBg: 'rgba(0,0,0,0.55)', border: 'rgba(239,68,68,0.45)', title: '#f87171', text: '#ffffff', badgeA: '#ef4444', badgeB: '#f97316' }
                  };
                  const pt = PREVIEW_THEMES[overlayConfig.theme || 'modern_dark'] || PREVIEW_THEMES.modern_dark;
                  const isTopPos = overlayConfig.position === 'top';
                  const tA = teamAName || 'Team A';
                  const tB = teamBName || 'Team B';
                  return (
                    <div style={{ padding: '0.85rem 1rem', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.5rem' }}>
                        YouTube Score Pati Preview (16:9 Landscape)
                      </div>
                      <div
                        style={{
                          width: '100%',
                          aspectRatio: '16 / 9',
                          borderRadius: '10px',
                          background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                          border: '1px solid rgba(255,255,255,0.14)',
                          padding: '0.65rem',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: isTopPos ? 'flex-start' : 'flex-end',
                          position: 'relative',
                          overflow: 'hidden'
                        }}
                      >
                        <div style={{ position: 'absolute', top: 8, left: 10, fontSize: '0.65rem', fontWeight: 700, color: 'rgba(255,255,255,0.4)' }}>
                          YOUTUBE LIVE VIDEO
                        </div>
                        <div style={{ background: pt.barBg, borderRadius: '8px', border: `1px solid ${pt.border}`, overflow: 'hidden' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.2rem 0.6rem', background: pt.headerBg, fontSize: '0.65rem', fontWeight: 800 }}>
                            <span style={{ color: pt.title }}>🏆 {matchData?.tournamentName || 'TOURNAMENT'}</span>
                            <span style={{ color: '#ef4444' }}>● LIVE</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.4rem 0.65rem', gap: '0.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: 1, minWidth: 0 }}>
                              <span style={{ width: 22, height: 22, borderRadius: 6, background: pt.badgeA, color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 900 }}>
                                {tA.slice(0, 2).toUpperCase()}
                              </span>
                              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: pt.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tA}</span>
                            </div>
                            <span style={{ fontSize: '0.95rem', fontWeight: 900, color: pt.text, fontVariantNumeric: 'tabular-nums' }}>
                              {matchData?.liveScoreSummary || '15 - 12'}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.4rem', flex: 1, minWidth: 0 }}>
                              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: pt.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tB}</span>
                              <span style={{ width: 22, height: 22, borderRadius: 6, background: pt.badgeB, color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 900 }}>
                                {tB.slice(0, 2).toUpperCase()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Break Config Modal */}
      {showBreakModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: '#0f172a',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '16px',
              padding: '1.5rem',
              maxWidth: '420px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Coffee size={18} color="#fbbf24" /> Start Match Break
              </h3>
              <button
                type="button"
                onClick={() => setShowBreakModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: '0 0 1rem 0', fontSize: '0.84rem', color: '#94a3b8', lineHeight: 1.4 }}>
              While the match is on break, live stream viewers will see your configured sponsor ad-break screen with a countdown. Video and audio stream continue uninterrupted.
            </p>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc', marginBottom: '0.35rem' }}>
                Break Reason
              </label>
              <select
                value={breakReason}
                onChange={(e) => setBreakReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '8px',
                  background: '#1e293b',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  fontSize: '0.85rem'
                }}
              >
                <option value="Timeout">Timeout</option>
                <option value="Interval">Interval / Water Break</option>
                <option value="Game break">Game / Set Break</option>
                <option value="Technical">Technical / Injury Break</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc', marginBottom: '0.35rem' }}>
                Expected Duration
              </label>
              <select
                value={breakDuration}
                onChange={(e) => setBreakDuration(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '8px',
                  background: '#1e293b',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  fontSize: '0.85rem'
                }}
              >
                <option value="1">1 Minute</option>
                <option value="2">2 Minutes (Standard Timeout)</option>
                <option value="3">3 Minutes</option>
                <option value="5">5 Minutes (Extended Interval)</option>
                <option value="">Manual (No Countdown)</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowBreakModal(false)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStartBreak}
                disabled={breakActionLoading}
                className="btn btn-primary btn-sm"
                style={{
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: '#ffffff',
                  fontWeight: 800
                }}
              >
                {breakActionLoading ? 'Starting…' : 'Start Break Mode'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

