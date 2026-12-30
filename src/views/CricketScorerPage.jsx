'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import api from '../services/api';
import { setCredentials } from '../features/auth/authSlice';
import { socket } from '../services/socket';
import BoundaryCelebration from '../components/scorer/BoundaryCelebration';
import { PowerBallChip, PowerBallToast } from '../components/cricket/PowerBallBadge';
import { getOptimizedImageUrl } from '../utils/imageUrl';
import {
  ArrowLeft,
  RotateCcw,
  RefreshCw,
  Trophy,
  UserCheck,
  AlertCircle,
  CheckCircle,
  Sparkles,
  ChevronRight,
  Shield,
  Clock,
  Radio,
  ExternalLink,
  Zap,
  Flame,
  Volume2,
  LogIn,
  Star
} from 'lucide-react';

const CricketScorerPage = ({ matchId: propsMatchId } = {}) => {
  const routeParams = useParams();
  const matchIdFromUrl = typeof window !== 'undefined' ? window.location.pathname.match(/\/matches\/([^/]+)/)?.[1] : null;
  const id = propsMatchId || routeParams?.id || matchIdFromUrl;
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Core State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [quickLoggingIn, setQuickLoggingIn] = useState(false);
  const [scorerState, setScorerState] = useState(null);
  const [celebration, setCelebration] = useState(null); // { type: 'FOUR' | 'SIX', id: number }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  // Tabs for bottom panel: 'keypad' | 'commentary' | 'scorecard' | 'fow'
  const [activeTab, setActiveTab] = useState('keypad');
  const [selectedScorecardInnings, setSelectedScorecardInnings] = useState(null); // null = current active innings

  // Modal States
  const [showTossModal, setShowTossModal] = useState(false);
  const [showSecondInningsModal, setShowSecondInningsModal] = useState(false);
  const [showSuperOverModal, setShowSuperOverModal] = useState(false);
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [showExtraModal, setShowExtraModal] = useState(null); // 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE'
  const [noBallSubType, setNoBallSubType] = useState('BAT'); // 'BAT' | 'BYE' | 'LEG_BYE'

  // 2nd Innings Form State
  const [secondStrikerId, setSecondStrikerId] = useState('');
  const [secondNonStrikerId, setSecondNonStrikerId] = useState('');
  const [secondBowlerId, setSecondBowlerId] = useState('');

  // Super Over Form State
  const [soBattingTeamId, setSoBattingTeamId] = useState('');
  const [soStrikerId, setSoStrikerId] = useState('');
  const [soNonStrikerId, setSoNonStrikerId] = useState('');
  const [soBowlerId, setSoBowlerId] = useState('');
  const [soPowerBallEnabled, setSoPowerBallEnabled] = useState(false);

  // Toss Form State
  const [tossWinnerTeamId, setTossWinnerTeamId] = useState('');
  const [tossDecision, setTossDecision] = useState('BAT');
  const [openingStrikerId, setOpeningStrikerId] = useState('');
  const [openingNonStrikerId, setOpeningNonStrikerId] = useState('');
  const [openingBowlerId, setOpeningBowlerId] = useState('');

  // Wicket Form State
  const [dismissedBatterId, setDismissedBatterId] = useState('');
  const [dismissalType, setDismissalType] = useState('Bowled');
  const [caughtById, setCaughtById] = useState('');
  const [runOutById, setRunOutById] = useState('');
  const [newBatterId, setNewBatterId] = useState('');

  // Bowler Switch State
  const [selectedNextBowlerId, setSelectedNextBowlerId] = useState('');

  // Ads state
  const [ads, setAds] = useState({ topAd: null, bottomAd: null });

  // Last Action State for Universal Undo
  const [lastAction, setLastAction] = useState(null);
  const [powerBallToast, setPowerBallToast] = useState(null);
  const lastToastTsRef = useRef(0);

  useEffect(() => {
    if (!powerBallToast) return;
    const timer = setTimeout(() => setPowerBallToast(null), 3200);
    return () => clearTimeout(timer);
  }, [powerBallToast]);

  const isFetchingRef = useRef(false);
  const lastLocalActionAtRef = useRef(0);
  const lastSocketBallSeqRef = useRef(null);
  const deliveryQueueRef = useRef([]);
  const isDrainingQueueRef = useRef(false);

  // 1. Fetch full authoritative scorer state from backend
  const fetchScorerState = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const [res, lastActionRes] = await Promise.all([
        api.get(`/matches/${id}/scorer`),
        api.get(`/matches/${id}/last-action`).catch(() => ({ data: null }))
      ]);

      if (res.data.success) {
        setScorerState(res.data.data);
        setError(null);
        setIsUnauthorized(false);

        const pbEvt = res.data.data?.match?.sport_state?.lastPowerBallEvent;
        if (pbEvt?.timestamp && pbEvt.timestamp > lastToastTsRef.current) {
          lastToastTsRef.current = pbEvt.timestamp;
          setPowerBallToast(pbEvt);
        }

        if (lastActionRes?.data?.success) {
          setLastAction(lastActionRes.data.data);
        }

        // Auto-open toss modal if match is not yet live and has no innings
        if (
          (res.data.data.match.status === 'SCHEDULED' || res.data.data.match.status === 'READY') &&
          !res.data.data.currentInnings
        ) {
          setShowTossModal(true);
        }

        // Auto-open 2nd innings lineup modal if 1st innings just ended
        if (res.data.data.match?.status === 'INNINGS_BREAK') {
          setShowBowlerModal(false);
          setShowSecondInningsModal(true);
        } else if (res.data.data.overCompleted && res.data.data.match?.status === 'LIVE') {
          setShowBowlerModal(true);
        }
      }
    } catch (err) {
      console.error('Failed to load scorer state:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        setIsUnauthorized(true);
      }
      setError(err.response?.data?.message || 'Authentication or scorer authorization required to operate scorer.');
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [id]);

  // Quick Demo Login for instant authorization in testing
  const handleQuickLogin = async (email, password) => {
    setQuickLoggingIn(true);
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      if (res.data?.success) {
        const token = res.data.data?.token;
        if (token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
        dispatch(setCredentials(res.data.data));
        setError(null);
        setIsUnauthorized(false);
        await fetchScorerState();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Login failed.');
    } finally {
      setQuickLoggingIn(false);
    }
  };

  // Fetch Stadium Ads
  const fetchAds = useCallback(async () => {
    try {
      const res = await api.get(`/matches/${id}/ads`);
      if (res.data.success) {
        setAds(res.data.data);
      }
    } catch (e) {
      // Non-critical
    }
  }, [id]);

  useEffect(() => {
    fetchScorerState();
    fetchAds();
  }, [fetchScorerState, fetchAds]);

  // 2. Setup Socket.IO subscription
  useEffect(() => {
    setIsConnected(Boolean(socket.connected));
    if (socket.connected) {
      socket.emit('join:match', { matchId: id });
    }

    const handleConnect = () => {
      setIsConnected(true);
      socket.emit('join:match', { matchId: id });
    };
    const handleDisconnect = () => setIsConnected(false);

    const handleBallEvent = (eventData) => {
      // Trigger full-screen boundary celebration if 4 or 6
      if (eventData?.celebration) {
        const cel = String(eventData.celebration).toUpperCase();
        if (cel === 'FOUR' || cel === 'SIX') {
          setCelebration({ type: cel, id: eventData.ballId || Date.now() });
        }
      }
      if (eventData?.overCompleted) {
        setShowBowlerModal(true);
      }
      // Skip redundant re-fetch when this client just recorded the ball (prevents score blink)
      const seq = eventData?.seq || eventData?.ballId;
      if (seq && lastSocketBallSeqRef.current === seq) return;
      if (seq) lastSocketBallSeqRef.current = seq;
      if (Date.now() - lastLocalActionAtRef.current < 1500) return;
      fetchScorerState();
    };

    const handleMatchUpdated = () => {
      if (Date.now() - lastLocalActionAtRef.current < 1500) return;
      fetchScorerState();
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('match:ballEvent', handleBallEvent);
    socket.on('score:updated', handleBallEvent);
    socket.on('match:pointScored', handleBallEvent);
    socket.on('match:statusChanged', handleMatchUpdated);
    socket.on('match:completed', handleMatchUpdated);
    socket.on('match:bowlerSwitched', handleMatchUpdated);
    socket.on('match:undone', handleMatchUpdated);
    socket.on('tournament:matchUpdated', handleMatchUpdated);

    return () => {
      socket.emit('leave:match', { matchId: id });
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('match:ballEvent', handleBallEvent);
      socket.off('score:updated', handleBallEvent);
      socket.off('match:pointScored', handleBallEvent);
      socket.off('match:statusChanged', handleMatchUpdated);
      socket.off('match:completed', handleMatchUpdated);
      socket.off('match:bowlerSwitched', handleMatchUpdated);
      socket.off('match:undone', handleMatchUpdated);
      socket.off('tournament:matchUpdated', handleMatchUpdated);
    };
  }, [id, fetchScorerState]);

  // Sync default options when toss modal opens
  useEffect(() => {
    if (scorerState?.teamA && !tossWinnerTeamId) {
      setTossWinnerTeamId(scorerState.teamA.id);
    }
  }, [scorerState, tossWinnerTeamId]);

  // Helper to determine batting & bowling rosters based on toss and active innings
  const getTossBattingRoster = () => {
    if (!scorerState) return [];
    const battingTeamId = scorerState.currentInnings?.batting_team_id || scorerState.live?.battingTeamId;
    if (battingTeamId) {
      if (scorerState.teamA?.internalId === battingTeamId || scorerState.teamA?.id === battingTeamId) {
        return scorerState.teamA?.players || [];
      }
      return scorerState.teamB?.players || [];
    }
    const isTeamAWinner = tossWinnerTeamId === scorerState.teamA?.id;
    const teamABats = (isTeamAWinner && tossDecision === 'BAT') || (!isTeamAWinner && tossDecision === 'BOWL');
    return teamABats ? scorerState.teamA?.players || [] : scorerState.teamB?.players || [];
  };

  const getTossBowlingRoster = () => {
    if (!scorerState) return [];
    const bowlingTeamId = scorerState.currentInnings?.bowling_team_id || scorerState.live?.bowlingTeamId;
    if (bowlingTeamId) {
      if (scorerState.teamA?.internalId === bowlingTeamId || scorerState.teamA?.id === bowlingTeamId) {
        return scorerState.teamA?.players || [];
      }
      return scorerState.teamB?.players || [];
    }
    const isTeamAWinner = tossWinnerTeamId === scorerState.teamA?.id;
    const teamABats = (isTeamAWinner && tossDecision === 'BAT') || (!isTeamAWinner && tossDecision === 'BOWL');
    return teamABats ? scorerState.teamB?.players || [] : scorerState.teamA?.players || [];
  };

  // 3. API ACTION: Setup Toss
  const handleTossSubmit = async (e) => {
    e.preventDefault();
    if (!tossWinnerTeamId || !openingStrikerId || !openingNonStrikerId || !openingBowlerId) {
      alert('Please fill out all toss and opening lineup selections.');
      return;
    }
    if (openingStrikerId === openingNonStrikerId) {
      alert('Opening striker and non-striker must be different players.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post(`/matches/${id}/toss`, {
        tossWinnerTeamId,
        tossDecision,
        openingStrikerId,
        openingNonStrikerId,
        openingBowlerId
      });
      setShowTossModal(false);
      await fetchScorerState();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to setup toss.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. API ACTION: Record Normal Delivery (Sequential FIFO Queue + Idempotency + 429/5xx Auto-Retry)
  const postDeliveryWithRetry = async (payload, maxAttempts = 4) => {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await api.post(`/matches/${id}/deliveries`, payload);
      } catch (err) {
        const status = err.response?.status;
        const isRetryable = !err.response || status === 429 || status === 502 || status === 503 || status === 504;
        if (!isRetryable || attempt === maxAttempts - 1) {
          throw err;
        }
        const retryAfterSec = parseInt(err.response?.headers?.['retry-after'] || '0', 10);
        const delayMs = retryAfterSec > 0 ? Math.min(retryAfterSec * 1000, 5000) : Math.min(300 * Math.pow(2, attempt), 2500);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  };

  const drainDeliveryQueue = async () => {
    if (isDrainingQueueRef.current) return;
    isDrainingQueueRef.current = true;
    setIsSubmitting(true);

    try {
      while (deliveryQueueRef.current.length > 0) {
        const item = deliveryQueueRef.current[0];
        try {
          const res = await postDeliveryWithRetry(item.payload);
          deliveryQueueRef.current.shift();
          lastLocalActionAtRef.current = Date.now();
          if (res.data?.ballId) {
            lastSocketBallSeqRef.current = res.data.ballId;
          }
          setShowExtraModal(null);

          // Apply authoritative server state once caught up (or on match/innings transition)
          const statusChanged = res.data?.state?.match?.status !== 'LIVE' || res.data?.overCompleted;
          if (deliveryQueueRef.current.length === 0 || statusChanged) {
            if (res.data?.state) {
              setScorerState(res.data.state);
            } else {
              await fetchScorerState();
            }
          }
          if (res.data?.scoreSummary) {
            setLastAction((prev) => ({
              ...(prev || {}),
              canUndo: true,
              description: res.data?.commentary || res.data?.scoreSummary
            }));
          }

          if (res.data?.state?.match?.status === 'INNINGS_BREAK') {
            deliveryQueueRef.current = [];
            setShowBowlerModal(false);
            setShowSecondInningsModal(true);
            break;
          } else if (res.data?.overCompleted && res.data?.state?.match?.status === 'LIVE') {
            deliveryQueueRef.current = [];
            setShowBowlerModal(true);
            break;
          } else if (res.data?.state?.match?.status === 'COMPLETED') {
            deliveryQueueRef.current = [];
            break;
          }
        } catch (err) {
          deliveryQueueRef.current = [];
          if (item.prevScorerSnapshot) setScorerState(item.prevScorerSnapshot);
          await fetchScorerState();
          const errMsg = err.response?.data?.message || 'Failed to record delivery.';
          alert(errMsg);
          if (errMsg.toLowerCase().includes('switch bowler') || errMsg.toLowerCase().includes('over has completed')) {
            setShowBowlerModal(true);
          }
          break;
        }
      }
    } finally {
      isDrainingQueueRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleRecordBall = async (runs, extraType = null, extraRuns = 0) => {
    // Check if match is in valid state
    if (scorerState?.match?.status === 'COMPLETED') {
      alert('This match is already completed.');
      return;
    }
    if (scorerState?.match?.status === 'INNINGS_BREAK') {
      setShowSecondInningsModal(true);
      return;
    }
    if (scorerState?.match?.status && scorerState.match.status !== 'LIVE') {
      alert('Match is not live. Please start the match or innings first.');
      return;
    }

    if (scorerState?.overCompleted) {
      setShowBowlerModal(true);
      return;
    }

    const prevScorerSnapshot = scorerState;
    lastLocalActionAtRef.current = Date.now();

    // 0ms Optimistic UI Update so score, overs, batters, and bowler reflect immediately without waiting for network
    const normExtra = extraType || 'NONE';
    const isLegalOpt = normExtra !== 'WIDE' && normExtra !== 'NO_BALL' && normExtra !== 'NO_BALL_BYE' && normExtra !== 'NO_BALL_LEG_BYE';
    const batRunsOpt = (normExtra === 'NONE' || normExtra === 'NO_BALL') ? runs : 0;
    const extraAddedOpt = normExtra === 'WIDE' ? 1 + extraRuns : (normExtra === 'NO_BALL' || normExtra === 'NO_BALL_BYE' || normExtra === 'NO_BALL_LEG_BYE') ? 1 + extraRuns : (normExtra === 'BYE' || normExtra === 'LEG_BYE' ? extraRuns : 0);
    const totalBallRunsOpt = batRunsOpt + extraAddedOpt;

    if (prevScorerSnapshot?.liveScore) {
      setScorerState((prev) => {
        if (!prev || !prev.liveScore) return prev;
        const ls = prev.liveScore;
        const prevRuns = Number(ls.totalRuns || 0);
        const nextRuns = prevRuns + totalBallRunsOpt;
        const prevOversParts = String(ls.oversFormatted || '0.0').split('.');
        const prevOv = parseInt(prevOversParts[0] || '0', 10);
        const prevBall = parseInt(prevOversParts[1] || '0', 10);
        let nextOv = prevOv;
        let nextBall = prevBall + (isLegalOpt ? 1 : 0);
        if (nextBall >= 6) {
          nextOv += 1;
          nextBall = 0;
        }
        const nextOversFormatted = `${nextOv}.${nextBall}`;
        const totalLegalOpt = nextOv * 6 + nextBall;
        const nextCrr = totalLegalOpt > 0 ? parseFloat(((nextRuns / totalLegalOpt) * 6).toFixed(2)) : ls.crr;

        const nextStriker = prev.striker ? {
          ...prev.striker,
          runs: Number(prev.striker.runs || 0) + batRunsOpt,
          balls: Number(prev.striker.balls || 0) + (normExtra !== 'WIDE' ? 1 : 0),
          fours: Number(prev.striker.fours || 0) + (batRunsOpt === 4 ? 1 : 0),
          sixes: Number(prev.striker.sixes || 0) + (batRunsOpt === 6 ? 1 : 0)
        } : prev.striker;

        const swapEnds = (totalBallRunsOpt % 2 === 1) !== (isLegalOpt && nextBall === 0 && prevBall === 5);
        const nextBowlerOversParts = String(prev.currentBowler?.overs || '0.0').split('.');
        let bOv = parseInt(nextBowlerOversParts[0] || '0', 10);
        let bBall = parseInt(nextBowlerOversParts[1] || '0', 10) + (isLegalOpt ? 1 : 0);
        if (bBall >= 6) { bOv += 1; bBall = 0; }

        const nextBowler = prev.currentBowler ? {
          ...prev.currentBowler,
          runs: Number(prev.currentBowler.runs || 0) + (normExtra === 'BYE' || normExtra === 'LEG_BYE' ? 0 : totalBallRunsOpt),
          overs: `${bOv}.${bBall}`
        } : prev.currentBowler;

        const ballPill = {
          runs: batRunsOpt,
          extra_runs: extraAddedOpt,
          extra_type: normExtra,
          is_wicket: false
        };

        return {
          ...prev,
          overCompleted: isLegalOpt && nextBall === 0 && prevBall === 5,
          liveScore: {
            ...ls,
            totalRuns: nextRuns,
            oversFormatted: nextOversFormatted,
            crr: nextCrr,
            currentOverBalls: [...(ls.currentOverBalls || []), ballPill]
          },
          striker: swapEnds ? prev.nonStriker : nextStriker,
          nonStriker: swapEnds ? nextStriker : prev.nonStriker,
          currentBowler: nextBowler
        };
      });
    }

    if (runs === 4 || runs === 6) {
      if (normExtra === 'NONE' || normExtra === 'NO_BALL') {
        setCelebration({ type: runs === 4 ? 'FOUR' : 'SIX', id: `opt-${Date.now()}` });
      }
    }

    const clientEventId = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let payload = {
      runs: runs,
      batRuns: runs,
      extraType: extraType || 'NONE',
      extraRuns: extraRuns,
      isWicket: false,
      clientEventId
    };

    if (extraType === 'WIDE') {
      payload.runs = 0;
      payload.batRuns = 0;
      payload.extraRuns = extraRuns; // Backend adds the automatic +1 wide penalty
    } else if (extraType === 'NO_BALL') {
      payload.runs = runs;
      payload.batRuns = runs;
      payload.extraRuns = 0; // Backend adds the automatic +1 no-ball penalty
    } else if (extraType === 'BYE' || extraType === 'LEG_BYE') {
      payload.runs = 0;
      payload.batRuns = 0;
      payload.extraRuns = extraRuns;
    }

    setShowExtraModal(null);
    deliveryQueueRef.current.push({ payload, prevScorerSnapshot });
    drainDeliveryQueue();
  };

  // 5. API ACTION: Record Wicket
  const handleWicketSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || isDrainingQueueRef.current || deliveryQueueRef.current.length > 0) return;
    if (scorerState?.overCompleted) {
      alert('This over has completed (6 legal balls). Please switch bowler before recording next delivery.');
      setShowWicketModal(false);
      setShowBowlerModal(true);
      return;
    }
    const hasMoreBatters = eligibleBatters && eligibleBatters.length > 0;
    if (!dismissalType || (hasMoreBatters && !newBatterId)) {
      alert('Please select dismissal type and next batter.');
      return;
    }

    setIsSubmitting(true);
    lastLocalActionAtRef.current = Date.now();
    try {
      const payload = {
        batRuns: 0,
        extraType: 'NONE',
        extraRuns: 0,
        isWicket: true,
        dismissedPlayerId: dismissedBatterId || striker?.id,
        wicketType: dismissalType,
        caughtById: dismissalType === 'Caught' ? caughtById : null,
        runOutById: dismissalType === 'Run Out' ? runOutById : null,
        fielderId: (dismissalType === 'Caught' ? caughtById : dismissalType === 'Run Out' ? runOutById : null) || null,
        newBatterId: hasMoreBatters ? newBatterId : null,
        clientEventId: `wkt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      };

      const res = await postDeliveryWithRetry(payload);
      lastLocalActionAtRef.current = Date.now();
      if (res.data?.ballId) lastSocketBallSeqRef.current = res.data.ballId;
      setShowWicketModal(false);
      setNewBatterId('');
      if (res.data?.state) {
        setScorerState(res.data.state);
      } else {
        await fetchScorerState();
      }

      if (res.data?.state?.match?.status === 'INNINGS_BREAK') {
        setShowBowlerModal(false);
        setShowSecondInningsModal(true);
      } else if (res.data?.overCompleted && res.data?.state?.match?.status === 'LIVE') {
        setShowBowlerModal(true);
      }
    } catch (err) {
      console.error('Failed to record wicket:', err);
      const errMsg = err.response?.data?.message || err.message || 'Failed to record wicket.';
      alert(errMsg);
      if (errMsg.toLowerCase().includes('switch bowler') || errMsg.toLowerCase().includes('over has completed')) {
        setShowWicketModal(false);
        setShowBowlerModal(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // 6. API ACTION: Switch Bowler
  const handleSwitchBowlerSubmit = async (e) => {
    e.preventDefault();
    if (!selectedNextBowlerId) {
      alert('Please select a bowler.');
      return;
    }
    if (selectedNextBowlerId === scorerState?.currentBowler?.id) {
      alert('The same bowler cannot bowl consecutive overs in standard rules.');
      return;
    }

    setIsSubmitting(true);
    lastLocalActionAtRef.current = Date.now();
    try {
      const res = await api.post(`/matches/${id}/bowler`, {
        nextBowlerId: selectedNextBowlerId
      });
      lastLocalActionAtRef.current = Date.now();
      setShowBowlerModal(false);
      setSelectedNextBowlerId('');
      if (res.data?.state) {
        setScorerState(res.data.state);
      } else {
        await fetchScorerState();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to switch bowler.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 7. API ACTION: Undo Last Delivery
  const handleUndo = async () => {
    if (isSubmitting) return;
    const actionDesc = lastAction?.description || 'the last scoring action';
    const isCompleted = scorerState?.match?.status === 'COMPLETED';
    const confirmPrompt = isCompleted
      ? `This match has concluded. Are you sure you want to revert ${actionDesc} and resume play?`
      : `Revert ${actionDesc}?`;

    if (!window.confirm(confirmPrompt)) return;

    setIsSubmitting(true);
    lastLocalActionAtRef.current = Date.now();
    try {
      const res = await api.post(`/matches/${id}/undo`);
      lastLocalActionAtRef.current = Date.now();
      if (res.data?.state) {
        setScorerState(res.data.state);
      } else if (res.data?.success) {
        await fetchScorerState();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to undo ball.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 8. API ACTION: Start Second Innings
  const handleStartSecondInnings = () => {
    setSecondStrikerId('');
    setSecondNonStrikerId('');
    setSecondBowlerId('');
    setShowSecondInningsModal(true);
  };

  const handleConfirmSecondInnings = async (e) => {
    e.preventDefault();
    if (!secondStrikerId || !secondNonStrikerId || !secondBowlerId) {
      alert('Please select opening striker, non-striker, and bowler for 2nd innings.');
      return;
    }
    if (String(secondStrikerId) === String(secondNonStrikerId)) {
      alert('Opening striker and non-striker must be different players.');
      return;
    }
    setIsSubmitting(true);
    lastLocalActionAtRef.current = Date.now();
    try {
      const res = await api.post(`/matches/${id}/innings/second`, {
        strikerId: secondStrikerId,
        nonStrikerId: secondNonStrikerId,
        bowlerId: secondBowlerId
      });
      lastLocalActionAtRef.current = Date.now();
      setShowSecondInningsModal(false);
      if (res.data?.state) {
        setScorerState(res.data.state);
      } else {
        await fetchScorerState();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to start 2nd innings.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 8b. API ACTION: Start Optional Super Over (when match is tied)
  const handleOpenSuperOverModal = () => {
    const defaultBatId = currentInnings?.batting_team_id || match?.team_b_id || match?.team_a_id || '';
    setSoBattingTeamId(String(defaultBatId));
    setSoStrikerId('');
    setSoNonStrikerId('');
    setSoBowlerId('');
    setSoPowerBallEnabled(false);
    setShowSuperOverModal(true);
  };

  const handleConfirmSuperOver = async (e) => {
    e.preventDefault();
    if (!soBattingTeamId || !soStrikerId || !soNonStrikerId || !soBowlerId) {
      alert('Please select batting team, opening striker, non-striker, and bowler for the Super Over.');
      return;
    }
    if (String(soStrikerId) === String(soNonStrikerId)) {
      alert('Opening striker and non-striker must be different players.');
      return;
    }
    setIsSubmitting(true);
    lastLocalActionAtRef.current = Date.now();
    try {
      const res = await api.post(`/matches/${id}/super-over`, {
        battingTeamId: soBattingTeamId,
        strikerId: soStrikerId,
        nonStrikerId: soNonStrikerId,
        bowlerId: soBowlerId,
        powerBallEnabled: soPowerBallEnabled
      });
      lastLocalActionAtRef.current = Date.now();
      setShowSuperOverModal(false);
      if (res.data?.state) {
        setScorerState(res.data.state);
      } else {
        await fetchScorerState();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to start Super Over.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 9. API ACTION: Finalize Match
  const handleCompleteMatch = async () => {
    if (!window.confirm('Complete and finalize match results? This will update tournament points.')) return;
    setIsSubmitting(true);
    try {
      await api.post(`/matches/${id}/complete`);
      await fetchScorerState();
      alert('Match completed and tournament points updated!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to complete match.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading && !scorerState) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', color: 'var(--text-secondary)' }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw className="animate-spin" size={36} style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }} />
          <h3>Connecting to Match Scorer Console...</h3>
        </div>
      </div>
    );
  }

  if (error || !scorerState) {
    const isAuth = isUnauthorized || error?.toLowerCase().includes('auth') || error?.toLowerCase().includes('login');
    return (
      <div style={{ padding: '2.5rem 2rem', maxWidth: '560px', margin: '4rem auto', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-elevated)' }}>
        <AlertCircle size={48} style={{ color: isAuth ? 'var(--accent-amber)' : 'var(--accent-rose)', margin: '0 auto 1rem' }} />
        <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-heading)' }}>
          {isAuth ? 'Scorer Authentication Required' : 'Access Restricted or Match Error'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', margin: '1rem 0 1.5rem', fontSize: '0.9rem', lineHeight: 1.6 }}>
          {error || 'You must be logged in as an authorized Scorer, Venue Owner, or Admin to control this live match.'}
        </p>

        {isAuth && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <Link
              to={`/login?redirect=/matches/${id}/scorer`}
              className="btn btn-primary"
              style={{ padding: '0.85rem', fontWeight: 800, textDecoration: 'none', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              <LogIn size={18} /> Sign In to Your Account
            </Link>

            {/* Instant Demo Authorization in Testing */}
            <div style={{ background: 'var(--bg-elevated)', padding: '1.1rem', borderRadius: '14px', border: '1px dashed var(--border-color)', marginTop: '0.4rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                ⚡ Instant Quick Login (Development / Testing):
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => handleQuickLogin('owner@turf.com', 'admin123')}
                  disabled={quickLoggingIn}
                  style={{
                    flex: 1,
                    padding: '0.7rem 0.5rem',
                    borderRadius: '10px',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: 'var(--accent-primary)',
                    fontWeight: '800',
                    cursor: quickLoggingIn ? 'wait' : 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  {quickLoggingIn ? 'Logging in...' : '👤 Sign In as Owner'}
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@turf.com', 'admin123')}
                  disabled={quickLoggingIn}
                  style={{
                    flex: 1,
                    padding: '0.7rem 0.5rem',
                    borderRadius: '10px',
                    border: '1px solid rgba(59, 130, 246, 0.4)',
                    background: 'rgba(59, 130, 246, 0.15)',
                    color: '#60a5fa',
                    fontWeight: '800',
                    cursor: quickLoggingIn ? 'wait' : 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  {quickLoggingIn ? 'Logging in...' : '🛡️ Sign In as Admin'}
                </button>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => navigate(-1)}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}
        >
          ← Return Back
        </button>
      </div>
    );
  }

  const match = scorerState?.match || {};
  const live = scorerState?.live || {};

  const currentInnings = scorerState?.currentInnings || (live.innings ? {
    runs: live.totalRuns !== undefined ? live.totalRuns : 0,
    wickets: live.wickets !== undefined ? live.wickets : 0,
    balls: (Math.floor(parseFloat(live.overs || 0)) * 6) + Math.round((parseFloat(live.overs || 0) % 1) * 10),
    batting_team_name: live.battingTeamName || match.team_a_name || 'Batting Team',
    innings_number: live.innings || 1,
    overs: live.overs || '0.0'
  } : null);

  const striker = scorerState?.striker || (live.striker ? {
    ...live.striker,
    player_name: live.striker.player_name || live.striker.name || 'Striker'
  } : null);

  const nonStriker = scorerState?.nonStriker || (live.nonStriker ? {
    ...live.nonStriker,
    player_name: live.nonStriker.player_name || live.nonStriker.name || 'Non-Striker'
  } : null);

  const currentBowler = scorerState?.currentBowler || (live.bowler ? {
    ...live.bowler,
    player_name: live.bowler.player_name || live.bowler.name || 'Bowler'
  } : null);

  const currentOverBalls = scorerState?.currentOverBalls || live.currentOverBalls || [];
  const currentOverPowerBalls = live.currentOverPowerBalls || [];
  const powerBallConfig = match.powerBallConfig || null;
  const nextPowerBallInfo = live.nextPowerBallInfo || match.nextPowerBallInfo || null;
  const powerBallBonusTotal = live.powerBallBonusTotal || 0;
  const powerBallPenaltyTotal = live.powerBallPenaltyTotal || 0;
  const recentBalls = scorerState?.recentBalls || [];
  const battingRoster = scorerState?.battingRoster || (live.battersList || []).map(b => ({
    ...b,
    player_name: b.player_name || b.name,
    balls_faced: b.balls_faced !== undefined ? b.balls_faced : (b.balls || 0)
  }));
  const bowlingRoster = scorerState?.bowlingRoster || (live.bowlersList || []).map(b => ({
    ...b,
    player_name: b.player_name || b.name,
    overs_bowled: b.overs_bowled !== undefined ? b.overs_bowled : (b.overs || '0.0'),
    runs_conceded: b.runs_conceded !== undefined ? b.runs_conceded : (b.runs || 0)
  }));
  const fallOfWickets = scorerState?.fallOfWickets || live.fallOfWickets || [];
  const eligibleBatters = scorerState?.eligibleBatters || [];

  const isMatchLive = match.status === 'LIVE';
  const isInningsBreak = match.status === 'INNINGS_BREAK';
  const isMatchCompleted = match.status === 'COMPLETED';

  // Calculations for display
  const oversFormatted = currentInnings?.overs !== undefined ? currentInnings.overs : `${Math.floor((currentInnings?.balls || 0) / 6)}.${(currentInnings?.balls || 0) % 6}`;
  const totalRuns = currentInnings?.runs !== undefined ? currentInnings.runs : (live.totalRuns || 0);
  const wickets = currentInnings?.wickets !== undefined ? currentInnings.wickets : (live.wickets || 0);
  const crr = live.crr || (currentInnings?.balls > 0 ? ((totalRuns / currentInnings.balls) * 6).toFixed(2) : '0.00');
  const isSuperOver = Boolean(match.isSuperOver || match.sport_state?.isSuperOver || (currentInnings?.innings_number >= 3));
  const isChaseInnings = isSuperOver
    ? (Number(match.superOverPhase || match.sport_state?.superOverPhase || 0) === 2 || (currentInnings?.innings_number % 2 === 0))
    : currentInnings?.innings_number === 2;
  const effectiveOvers = isSuperOver ? 1 : (match.overs_per_side || match.totalOvers || 20);
  const target = match.targetRuns || live.target || (isChaseInnings && match.sport_state?.target ? match.sport_state.target : null);
  const runsRemaining = target ? Math.max(0, target - totalRuns) : null;
  const ballsRemaining = isChaseInnings ? Math.max(0, effectiveOvers * 6 - (currentInnings?.balls || 0)) : null;
  const rrr = ballsRemaining > 0 && runsRemaining !== null ? ((runsRemaining / ballsRemaining) * 6).toFixed(2) : null;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', color: 'var(--text-primary)', paddingBottom: '3rem' }}>
      {/* 1. Full-screen Boundary Motion Celebration (FOUR / SIX) */}
      {celebration && (
        <BoundaryCelebration
          key={celebration.id}
          type={celebration.type}
          onDone={() => setCelebration(null)}
        />
      )}

      {/* 2. Top Sponsor Ad Banner (if present) */}
      {ads.topAd && (
        <div
          style={{
            background: '#060a12',
            borderBottom: '1px solid var(--border-color)',
            padding: '0.25rem 0.5rem',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden'
          }}
        >
          <img
            src={getOptimizedImageUrl(ads.topAd.image_url, { width: 600, height: 32, fit: 'contain', quality: 80 })}
            alt={ads.topAd.name}
            loading="lazy"
            decoding="async"
            style={{ maxHeight: '28px', objectFit: 'contain', borderRadius: '4px' }}
          />
        </div>
      )}

      {/* 3. Header Navigation & Match Context */}
      <div
        style={{
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border-color)',
          padding: '0.45rem 0.75rem',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backdropFilter: 'blur(12px)'
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0, flex: 1 }}>
            <button
              onClick={() => navigate(-1)}
              aria-label="Go back"
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                borderRadius: '8px',
                padding: '0.35rem 0.5rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                flexShrink: 0
              }}
            >
              <ArrowLeft size={15} />
            </button>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {match.tournament_name || 'Tournament Match'} • M#{match.match_number || 1}
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--text-heading)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {match.team_a_name} vs {match.team_b_name}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
            {/* Live Socket Sync Badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.68rem',
                fontWeight: '700',
                padding: '0.2rem 0.45rem',
                borderRadius: '9999px',
                whiteSpace: 'nowrap',
                background: isConnected ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                color: isConnected ? 'var(--accent-primary)' : 'var(--accent-rose)',
                border: `1px solid ${isConnected ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
              }}
            >
              <Radio size={11} className={isConnected ? 'animate-pulse' : ''} />
              {isConnected ? 'SYNC' : 'OFFLINE'}
            </div>

            {/* Match Status Badge */}
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: '800',
                padding: '0.2rem 0.5rem',
                borderRadius: '9999px',
                whiteSpace: 'nowrap',
                background: isMatchLive ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                color: isMatchLive ? '#022c22' : 'var(--text-primary)',
                textTransform: 'uppercase'
              }}
            >
              {match.status}
            </span>

            {/* Public Display Link */}
            <Link
              to={`/matches/${match.uuid || id}`}
              target="_blank"
              title="Open Public Match Screen"
              aria-label="Open Public Match Screen"
              style={{
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-elevated)',
                flexShrink: 0
              }}
            >
              <ExternalLink size={14} />
            </Link>
          </div>
        </div>
      </div>

      <div className="scorer-shell-container">
        {/* 4. Match Lifecycle Action Banners */}
        {(!currentInnings || match.status === 'SCHEDULED' || match.status === 'READY') && (
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(6, 182, 212, 0.1) 100%)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: '16px',
              padding: '1.25rem',
              marginBottom: '1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <div>
              <h3 style={{ margin: 0, color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Trophy size={20} /> Match Toss & Setup Required
              </h3>
              <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Configure toss winner, batting decision, and opening lineups to begin ball-by-ball scoring.
              </p>
            </div>
            <button
              onClick={() => setShowTossModal(true)}
              style={{
                background: 'var(--accent-primary)',
                color: '#022c22',
                fontWeight: '800',
                padding: '0.6rem 1.4rem',
                borderRadius: '10px',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              Configure Toss & Openers <ChevronRight size={18} />
            </button>
          </div>
        )}

        {isInningsBreak && (
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(239, 68, 68, 0.1) 100%)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              borderRadius: '16px',
              padding: '1.25rem',
              marginBottom: '1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <div>
              <h3 style={{ margin: 0, color: 'var(--accent-amber)' }}>Innings Break — 1st Innings Complete</h3>
              <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Target set: <strong>{target} runs</strong> in {isSuperOver ? '1 over (Super Over)' : `${match.overs_per_side || 20} overs`}.
              </p>
            </div>
            <button
              onClick={handleStartSecondInnings}
              disabled={isSubmitting}
              style={{
                background: 'var(--accent-amber)',
                color: '#000',
                fontWeight: '800',
                padding: '0.6rem 1.4rem',
                borderRadius: '10px',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Start 2nd Innings
            </button>
          </div>
        )}

        {isMatchCompleted && (
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(59, 130, 246, 0.15) 100%)',
              border: '1px solid var(--accent-primary)',
              borderRadius: '16px',
              padding: '1.25rem',
              marginBottom: '1rem',
              textAlign: 'center'
            }}
          >
            <Trophy size={32} style={{ color: 'var(--accent-primary)', margin: '0 auto 0.5rem' }} />
            <h2 style={{ margin: '0 0 0.25rem', color: 'var(--text-heading)' }}>
              {match.result_summary || 'Match Finished'}
            </h2>
            <p style={{ color: 'var(--accent-primary)', fontWeight: '700', margin: 0 }}>
              Points table and player career statistics are permanently updated.
            </p>
            {(match.canStartSuperOver || /TIED/i.test(match.result_summary || '')) && (
              <div style={{ marginTop: '0.85rem' }}>
                <button
                  type="button"
                  onClick={handleOpenSuperOverModal}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'var(--accent-amber)',
                    color: '#000',
                    fontWeight: '800',
                    fontSize: '0.9rem',
                    cursor: 'pointer'
                  }}
                >
                  ⚡ Play Super Over (Optional)
                </button>
              </div>
            )}
          </div>
        )}

        {/* 5. Main Hero Scoreboard Panel */}
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            padding: '0.65rem 0.85rem',
            marginBottom: '0.5rem',
            boxShadow: 'var(--shadow-card)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                {currentInnings?.batting_team_name || match.team_a_name} (Batting)
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.1rem' }}>
                <span style={{ fontSize: '2.1rem', fontWeight: '900', color: 'var(--text-heading)', fontFamily: 'var(--font-heading)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                  {totalRuns}/{wickets}
                </span>
                <span style={{ fontSize: '1rem', color: 'var(--text-secondary)', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>
                  ({oversFormatted} ov)
                </span>
              </div>
            </div>

            {/* Run Rate & Match Equation Box */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', fontSize: '0.82rem', fontVariantNumeric: 'tabular-nums' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>CRR: </span>
                  <strong style={{ color: 'var(--accent-secondary)' }}>{crr}</strong>
                </div>
                {rrr && (
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>RRR: </span>
                    <strong style={{ color: 'var(--accent-amber)' }}>{rrr}</strong>
                  </div>
                )}
              </div>

              {target && currentInnings?.innings_number === 2 && (
                <div
                  style={{
                    marginTop: '0.25rem',
                    background: 'rgba(245, 158, 11, 0.1)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    padding: '0.2rem 0.5rem',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: 'var(--accent-amber)'
                  }}
                >
                  Need {runsRemaining} in {ballsRemaining}b (Target {target})
                </div>
              )}
            </div>
          </div>

          {/* Current Over Trail Pill Badges */}
          <div style={{ marginTop: '0.5rem', paddingTop: '0.45rem', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>
              This Over:
            </span>
            <PowerBallChip nextPowerBallInfo={nextPowerBallInfo} />
            {currentOverBalls && currentOverBalls.length > 0 ? (
              currentOverBalls.map((b, idx) => {
                const isObj = typeof b === 'object' && b !== null;
                const isWicket = isObj ? Boolean(b.is_wicket) : String(b) === 'W';
                const isWide = isObj ? b.extra_type === 'WIDE' : String(b).includes('Wd');
                const isNoBall = isObj ? b.extra_type === 'NO_BALL' : String(b).includes('Nb');
                const isLegBye = isObj ? b.extra_type === 'LEG_BYE' : /LB$/i.test(String(b));
                const isBye = isObj ? b.extra_type === 'BYE' : /(^|\d)B$/i.test(String(b)) && !isLegBye;
                const runsVal = isObj ? (b.runs || 0) : parseInt(String(b).replace(/\D/g, '') || '0', 10);
                const extraRunsVal = isObj ? (b.extra_runs || 0) : runsVal;

                let badgeBg = 'var(--bg-elevated)';
                let badgeColor = 'var(--text-primary)';
                let border = 'var(--border-color)';

                if (isWicket) {
                  badgeBg = 'var(--accent-rose)';
                  badgeColor = '#fff';
                  border = 'transparent';
                } else if (runsVal === 4) {
                  badgeBg = 'var(--accent-primary)';
                  badgeColor = '#022c22';
                  border = 'transparent';
                } else if (runsVal === 6) {
                  badgeBg = 'var(--accent-purple)';
                  badgeColor = '#fff';
                  border = 'transparent';
                } else if (isWide || isNoBall || isBye || isLegBye) {
                  badgeBg = 'rgba(245, 158, 11, 0.2)';
                  badgeColor = 'var(--accent-amber)';
                  border = 'rgba(245, 158, 11, 0.4)';
                } else if (runsVal === 0) {
                  badgeColor = 'var(--text-dim)';
                }

                const label = isWicket
                  ? 'W'
                  : isWide
                    ? `${extraRunsVal > 0 ? extraRunsVal : 1}Wd`
                    : isNoBall
                      ? `${runsVal + extraRunsVal}Nb`
                      : isBye
                        ? `${extraRunsVal || runsVal}B`
                        : isLegBye
                          ? `${extraRunsVal || runsVal}LB`
                          : runsVal;

                const isPbBall = Boolean((isObj && b.is_power_ball) || currentOverPowerBalls[idx]);
                return (
                  <span
                    key={idx}
                    title={isPbBall ? 'Power ball' : undefined}
                    style={{
                      position: 'relative',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: '25px',
                      height: '25px',
                      padding: '0 4px',
                      borderRadius: '50%',
                      background: badgeBg,
                      color: badgeColor,
                      border: isPbBall ? '2px solid #f59e0b' : `1px solid ${border}`,
                      fontSize: '0.75rem',
                      fontWeight: '800'
                    }}
                  >
                    {label}
                    {isPbBall && (
                      <span
                        aria-label="Power ball"
                        style={{
                          position: 'absolute',
                          top: '-6px',
                          right: '-5px',
                          width: '15px',
                          height: '15px',
                          borderRadius: '50%',
                          background: '#d97706',
                          color: '#ffffff',
                          fontSize: '9px',
                          fontWeight: 900,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        P
                      </span>
                    )}
                  </span>
                );
              })
            ) : (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Over not yet started</span>
            )}

            {scorerState?.overCompleted && (
              <span
                style={{
                  background: 'rgba(245, 158, 11, 0.2)',
                  color: 'var(--accent-amber)',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: '800'
                }}
              >
                OVER COMPLETED
              </span>
            )}
          </div>
        </div>

        {/* 6. Batters & Bowler Active Play Panels */}
        <div className="scorer-players-grid">
          {/* Batters Panel */}
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '0.55rem 0.7rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: '800', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Batters
              </span>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>R (B) • 4s • 6s • SR</span>
            </div>

            {(() => {
              const rosterOrder = Array.isArray(battingRoster) ? battingRoster : [];
              const pair = [striker, nonStriker].filter(Boolean).sort((a, b) => {
                const idxA = rosterOrder.findIndex((r) => Number(r.id) === Number(a.id));
                const idxB = rosterOrder.findIndex((r) => Number(r.id) === Number(b.id));
                if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                return Number(a.id || 0) - Number(b.id || 0);
              });
              return pair.map((batter, idx) => {
                const isOnStrike = Boolean(striker && Number(batter.id) === Number(striker.id));
                return (
                  <div
                    key={batter.id || idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.35rem 0.55rem',
                      borderRadius: '8px',
                      background: isOnStrike ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-elevated)',
                      border: isOnStrike ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid var(--border-color)',
                      marginBottom: idx === 0 ? '0.3rem' : 0,
                      transition: 'background 0.15s ease, border-color 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
                      <span style={{ width: '14px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {isOnStrike && <Star size={14} color="var(--accent-primary, #10b981)" fill="var(--accent-primary, #10b981)" />}
                      </span>
                      <div style={{ fontWeight: isOnStrike ? '700' : '600', fontSize: '0.85rem', color: isOnStrike ? 'var(--text-heading)' : 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {batter?.player_name || (isOnStrike ? 'Striker' : 'Non-Striker')}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                      <span style={{ fontWeight: '800', fontSize: '0.9rem', color: 'var(--text-heading)' }}>
                        {batter?.runs || 0}{isOnStrike ? '*' : ''} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({batter?.balls || 0})</span>
                      </span>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginLeft: '0.4rem' }}>
                        {batter?.fours || 0}×4 {batter?.sixes || 0}×6 • SR {batter?.balls > 0 ? ((batter.runs / batter.balls) * 100).toFixed(0) : '0'}
                      </span>
                    </div>
                  </div>
                );
              });
            })()}
          </div>

          {/* Bowler Panel */}
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '0.55rem 0.7rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.4rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: '800', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Bowler
                </span>
                {scorerState?.overCompleted && (
                  <span
                    style={{
                      fontSize: '0.62rem',
                      fontWeight: '800',
                      color: '#f59e0b',
                      background: 'rgba(245, 158, 11, 0.15)',
                      padding: '0.1rem 0.35rem',
                      borderRadius: '5px',
                      border: '1px solid rgba(245, 158, 11, 0.3)'
                    }}
                  >
                    OVER DONE
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  onClick={() => setShowBowlerModal(true)}
                  style={{
                    background: 'rgba(6, 182, 212, 0.1)',
                    border: '1px solid rgba(6, 182, 212, 0.3)',
                    color: 'var(--accent-secondary)',
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    padding: '0.18rem 0.45rem',
                    borderRadius: '6px'
                  }}
                >
                  Change ↻
                </button>
                <button
                  onClick={handleCompleteMatch}
                  disabled={isSubmitting}
                  style={{
                    background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    color: 'var(--accent-primary)',
                    borderRadius: '6px',
                    padding: '0.18rem 0.45rem',
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}
                >
                  <CheckCircle size={11} /> End
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.4rem 0.55rem',
                borderRadius: '8px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-color)'
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentBowler?.player_name || 'Bowler'}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  Econ{' '}
                  <strong>
                    {currentBowler?.overs > 0
                      ? ((currentBowler.runs / parseFloat(currentBowler.overs)) || 0).toFixed(2)
                      : '0.00'}
                  </strong>
                </div>
              </div>
              <div style={{ textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                <div style={{ fontWeight: '800', fontSize: '0.95rem', color: 'var(--accent-secondary)' }}>
                  {currentBowler?.wickets || 0} / {currentBowler?.runs || 0}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  {currentBowler?.overs || '0.0'} ov • {currentBowler?.maidens || 0}m
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 7. Primary Touch-Friendly Scoring Keypad */}
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            padding: '0.65rem 0.75rem',
            marginBottom: '0.5rem',
            boxShadow: 'var(--shadow-elevated)'
          }}
        >
          {/* Universal Undo & Last Action Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              marginBottom: '0.5rem',
              padding: '0.35rem 0.6rem',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', minWidth: 0, flex: 1 }}>
              <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>Last:</span>
              <span
                title={lastAction?.description || (recentBalls?.[0]?.commentary || 'No deliveries recorded yet')}
                style={{
                  fontWeight: 700,
                  color: lastAction?.canUndo ? 'var(--text-heading)' : 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {lastAction?.description || (recentBalls?.[0]?.commentary || 'No deliveries recorded yet')}
              </span>
            </div>

            <button
              onClick={handleUndo}
              disabled={isSubmitting || !lastAction?.canUndo}
              title={lastAction?.description ? `Undo ${lastAction.description}` : 'Undo Last Action'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.3rem 0.6rem',
                borderRadius: '6px',
                border: lastAction?.canUndo ? '1px solid rgba(245, 158, 11, 0.5)' : '1px solid rgba(255, 255, 255, 0.1)',
                background: lastAction?.canUndo ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                color: lastAction?.canUndo ? '#d97706' : 'var(--text-muted)',
                fontWeight: 700,
                fontSize: '0.75rem',
                flexShrink: 0,
                cursor: isSubmitting || !lastAction?.canUndo ? 'not-allowed' : 'pointer',
                opacity: isSubmitting || !lastAction?.canUndo ? 0.6 : 1
              }}
            >
              <RotateCcw size={12} /> Undo
            </button>
          </div>

          {powerBallToast && (
            <div style={{ marginBottom: '0.5rem' }}>
              <PowerBallToast event={powerBallToast} />
            </div>
          )}

          {/* Primary Runs Grid */}
          <div className="scorer-runs-grid">
            {[
              { val: 0, label: '0', sub: 'Dot' },
              { val: 1, label: '1', sub: 'Single' },
              { val: 2, label: '2', sub: 'Two' },
              { val: 3, label: '3', sub: 'Three' },
              { val: 4, label: '4', sub: 'FOUR', isBoundary: true },
              { val: 6, label: '6', sub: 'SIX', isSix: true }
            ].map((btn) => (
              <button
                key={btn.val}
                className="scorer-run-btn"
                onClick={() => handleRecordBall(btn.val)}
                disabled={isSubmitting || !isMatchLive}
                style={{
                  border: btn.isBoundary
                    ? '2px solid rgba(16, 185, 129, 0.5)'
                    : btn.isSix
                      ? '2px solid rgba(139, 92, 246, 0.5)'
                      : '1px solid var(--border-color)',
                  background: btn.isBoundary
                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.15) 100%)'
                    : btn.isSix
                      ? 'linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(99, 102, 241, 0.2) 100%)'
                      : 'var(--bg-elevated)',
                  color: btn.isBoundary
                    ? 'var(--accent-primary)'
                    : btn.isSix
                      ? 'var(--accent-purple)'
                      : 'var(--text-heading)',
                  fontSize: '1.3rem',
                  fontWeight: '900',
                  cursor: isSubmitting || !isMatchLive ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'transform 0.1s ease',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.08)'
                }}
                onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.95)')}
                onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                <span style={{ lineHeight: 1.1 }}>{btn.label}</span>
                <span style={{ fontSize: '0.58rem', fontWeight: '700', opacity: 0.8, textTransform: 'uppercase' }}>
                  {btn.sub}
                </span>
              </button>
            ))}
          </div>

          {/* Extras and Wicket Action Bar */}
          <div className="scorer-actions-bar">
            <button
              onClick={() => {
                if (scorerState?.overCompleted) {
                  setShowBowlerModal(true);
                  return;
                }
                setShowExtraModal('WIDE');
              }}
              disabled={isSubmitting || !isMatchLive}
              style={{
                borderRadius: '10px',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                background: 'rgba(245, 158, 11, 0.12)',
                color: 'var(--accent-amber)',
                fontWeight: '800',
                padding: '0.55rem 0.35rem',
                cursor: 'pointer',
                fontSize: '0.82rem'
              }}
            >
              WD
            </button>

            <button
              onClick={() => {
                if (scorerState?.overCompleted) {
                  setShowBowlerModal(true);
                  return;
                }
                setShowExtraModal('NO_BALL');
              }}
              disabled={isSubmitting || !isMatchLive}
              style={{
                borderRadius: '10px',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                background: 'rgba(245, 158, 11, 0.12)',
                color: 'var(--accent-amber)',
                fontWeight: '800',
                padding: '0.55rem 0.35rem',
                cursor: 'pointer',
                fontSize: '0.82rem'
              }}
            >
              NB
            </button>

            <button
              onClick={() => {
                if (scorerState?.overCompleted) {
                  setShowBowlerModal(true);
                  return;
                }
                setShowExtraModal('BYE');
              }}
              disabled={isSubmitting || !isMatchLive}
              style={{
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                fontWeight: '800',
                padding: '0.55rem 0.35rem',
                cursor: 'pointer',
                fontSize: '0.82rem'
              }}
            >
              BYE
            </button>

            <button
              onClick={() => {
                if (scorerState?.overCompleted) {
                  setShowBowlerModal(true);
                  return;
                }
                setShowExtraModal('LEG_BYE');
              }}
              disabled={isSubmitting || !isMatchLive}
              style={{
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                fontWeight: '800',
                padding: '0.55rem 0.35rem',
                cursor: 'pointer',
                fontSize: '0.82rem'
              }}
            >
              LB
            </button>

            {/* WICKET BUTTON */}
            <button
              onClick={() => {
                if (scorerState?.overCompleted) {
                  setShowBowlerModal(true);
                  return;
                }
                setDismissedBatterId(striker?.id || '');
                setShowWicketModal(true);
              }}
              disabled={isSubmitting || !isMatchLive}
              style={{
                borderRadius: '10px',
                border: '2px solid rgba(239, 68, 68, 0.6)',
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                color: '#ffffff',
                fontWeight: '900',
                letterSpacing: '0.5px',
                fontSize: '0.92rem',
                padding: '0.58rem 0.75rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)'
              }}
            >
              <Zap size={16} /> OUT / WICKET
            </button>
          </div>

          {scorerState?.overCompleted && (
            <div
              style={{
                marginTop: '0.5rem',
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                borderRadius: '10px',
                padding: '0.45rem 0.7rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem'
              }}
            >
              <span style={{ fontWeight: '800', color: '#d97706', fontSize: '0.78rem' }}>
                Over completed — select next bowler
              </span>
              <button
                type="button"
                onClick={() => setShowBowlerModal(true)}
                style={{
                  padding: '0.32rem 0.75rem',
                  borderRadius: '7px',
                  border: 'none',
                  background: 'var(--accent-amber)',
                  color: '#000',
                  fontWeight: '800',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                Change Bowler ↻
              </button>
            </div>
          )}
        </div>

        {/* 8. Tabs Panel: Commentary | Scorecard | Fall of Wickets */}
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            overflow: 'hidden'
          }}
        >
          {/* Tab Navigation */}
          <div
            style={{
              display: 'flex',
              borderBottom: '1px solid var(--border-color)',
              background: 'var(--bg-elevated)'
            }}
          >
            {[
              { id: 'commentary', label: 'Ball Commentary' },
              { id: 'scorecard', label: 'Full Scorecard' },
              { id: 'fow', label: 'Fall of Wickets' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1,
                  padding: '0.6rem 0.5rem',
                  border: 'none',
                  background: activeTab === tab.id ? 'var(--bg-card)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontWeight: '700',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : 'none'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ padding: '0.75rem' }}>
            {/* Commentary Tab */}
            {activeTab === 'commentary' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {recentBalls && recentBalls.length > 0 ? (
                  recentBalls.map((ball) => {
                    const displayOver = `${Math.max(0, (ball.over_number || 1) - 1)}.${ball.ball_number ?? 0}`;
                    const badgeLabel = ball.is_wicket
                      ? 'OUT'
                      : ball.is_wide
                        ? `${ball.extra_runs || 1}Wd`
                        : ball.is_no_ball
                          ? `${(ball.runs || 0) + (ball.extra_runs || 1)}Nb`
                          : ball.is_bye
                            ? `${ball.extra_runs || ball.runs || 0}B`
                            : ball.is_leg_bye
                              ? `${ball.extra_runs || ball.runs || 0}LB`
                              : ball.runs;
                    const isExtra = Boolean(ball.is_wide || ball.is_no_ball || ball.is_bye || ball.is_leg_bye);
                    return (
                      <div
                        key={ball.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.85rem',
                          padding: '0.6rem 0.8rem',
                          borderRadius: '8px',
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.85rem'
                        }}
                      >
                        <span
                          style={{
                            fontWeight: '800',
                            color: 'var(--accent-secondary)',
                            minWidth: '40px',
                            fontVariantNumeric: 'tabular-nums'
                          }}
                        >
                          {displayOver}
                        </span>
                        <span style={{ flex: 1, color: 'var(--text-primary)' }}>
                          {ball.commentary || `${ball.bowler_name} to ${ball.striker_name} — ${ball.runs} runs`}
                        </span>
                        <span
                          style={{
                            fontWeight: '800',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '6px',
                            border: ball.is_wicket || ball.runs >= 4 ? 'none' : '1px solid var(--border-color)',
                            background: ball.is_wicket
                              ? 'var(--accent-rose)'
                              : ball.runs >= 4
                                ? 'var(--accent-primary)'
                                : isExtra
                                  ? 'rgba(245, 158, 11, 0.16)'
                                  : 'var(--bg-card)',
                            color: ball.runs >= 4 && !ball.is_wicket
                              ? '#022c22'
                              : ball.is_wicket
                                ? '#fff'
                                : isExtra
                                  ? '#d97706'
                                  : 'var(--text-primary)'
                          }}
                        >
                          {badgeLabel}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '1.5rem' }}>
                    No deliveries bowled in this innings yet.
                  </div>
                )}
              </div>
            )}

            {/* Scorecard Tab */}
            {activeTab === 'scorecard' && (() => {
              const allInn = Array.isArray(scorerState?.inningsScorecards) && scorerState.inningsScorecards.length > 0
                ? scorerState.inningsScorecards
                : [{
                  inningsNumber: currentInnings?.innings_number || 1,
                  battingTeamName: currentInnings?.batting_team_name || match.team_a_name,
                  totalRuns,
                  totalWickets: wickets,
                  overs: oversFormatted,
                  battingRoster,
                  bowlingRoster,
                  extras: live.extras,
                  powerBallBonusTotal,
                  powerBallPenaltyTotal,
                  isCurrent: true
                }];
              const activeCardInn = allInn.find((inn) =>
                selectedScorecardInnings !== null
                  ? Number(inn.inningsNumber) === Number(selectedScorecardInnings)
                  : inn.isCurrent
              ) || allInn[allInn.length - 1];

              const scBattingRoster = activeCardInn?.battingRoster || battingRoster || [];
              const scBowlingRoster = activeCardInn?.bowlingRoster || bowlingRoster || [];
              const scExtras = activeCardInn?.extras || live.extras;
              const scPbBonus = activeCardInn?.powerBallBonusTotal ?? powerBallBonusTotal;
              const scPbPenalty = activeCardInn?.powerBallPenaltyTotal ?? powerBallPenaltyTotal;

              return (
                <div>
                  {/* Team-wise Innings Switcher */}
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                    {allInn.map((inn) => {
                      const isSel = Number(inn.inningsNumber) === Number(activeCardInn?.inningsNumber);
                      return (
                        <button
                          key={inn.inningsNumber}
                          type="button"
                          onClick={() => setSelectedScorecardInnings(inn.inningsNumber)}
                          style={{
                            flex: '1 1 160px',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            border: isSel ? '1.5px solid #059669' : '1px solid var(--border-color)',
                            background: isSel ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-elevated)',
                            color: isSel ? '#059669' : 'var(--text-primary)',
                            fontWeight: 800,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.4rem'
                          }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {inn.battingTeamName || `Innings ${inn.inningsNumber}`}
                          </span>
                          <span style={{ fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                            {inn.totalRuns}/{inn.totalWickets} ({inn.overs})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {powerBallToast && (
                    <div style={{ marginBottom: '0.85rem' }}>
                      <PowerBallToast event={powerBallToast} />
                    </div>
                  )}
                  <h4 style={{ margin: '0 0 0.5rem', color: 'var(--text-heading)' }}>
                    Batting — {activeCardInn?.battingTeamName || 'Team'}
                  </h4>
                  <div style={{ overflowX: 'auto', marginBottom: '1.5rem' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                          <th style={{ textAlign: 'left', padding: '0.5rem' }}>Batter</th>
                          <th style={{ textAlign: 'center', padding: '0.5rem' }}>R</th>
                          <th style={{ textAlign: 'center', padding: '0.5rem' }}>B</th>
                          <th style={{ textAlign: 'center', padding: '0.5rem' }}>4s</th>
                          <th style={{ textAlign: 'center', padding: '0.5rem' }}>6s</th>
                          <th style={{ textAlign: 'right', padding: '0.5rem' }}>SR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scBattingRoster.map((p) => {
                          const sr = p.balls_faced > 0 ? ((p.runs / p.balls_faced) * 100).toFixed(1) : '0.0';
                          return (
                            <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td style={{ padding: '0.5rem', fontWeight: '600' }}>
                                {p.player_name}{' '}
                                {activeCardInn?.isCurrent && p.id === striker?.id ? '⭐' : ''}
                              </td>
                              <td style={{ textAlign: 'center', padding: '0.5rem', fontWeight: '700' }}>{p.runs}</td>
                              <td style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--text-muted)' }}>{p.balls_faced}</td>
                              <td style={{ textAlign: 'center', padding: '0.5rem' }}>{p.fours}</td>
                              <td style={{ textAlign: 'center', padding: '0.5rem' }}>{p.sixes}</td>
                              <td style={{ textAlign: 'right', padding: '0.5rem', color: 'var(--accent-secondary)' }}>{sr}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {(scExtras || powerBallConfig?.enabled || scPbBonus > 0 || scPbPenalty > 0) && (
                      <div
                        style={{
                          marginTop: '0.75rem',
                          padding: '0.65rem 0.75rem',
                          borderRadius: '8px',
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.82rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.3rem',
                          fontVariantNumeric: 'tabular-nums'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Extras</span>
                          <span style={{ fontWeight: 700 }}>
                            {scExtras?.total || 0} (wd {scExtras?.wide || 0}, nb {scExtras?.noBall || 0}, b {scExtras?.bye || 0}, lb {scExtras?.legBye || 0})
                          </span>
                        </div>
                        {(powerBallConfig?.enabled || scPbBonus > 0 || scPbPenalty > 0) && (
                          <>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', fontWeight: 700 }}>
                              <span>Power ball bonus</span>
                              <span>+{scPbBonus}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc2626', fontWeight: 700 }}>
                              <span>Power ball penalty</span>
                              <span>−{scPbPenalty}</span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              Total = batters + extras + bonus − penalty
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <h4 style={{ margin: '0 0 0.5rem', color: 'var(--text-heading)' }}>Bowling</h4>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                          <th style={{ textAlign: 'left', padding: '0.5rem' }}>Bowler</th>
                          <th style={{ textAlign: 'center', padding: '0.5rem' }}>O</th>
                          <th style={{ textAlign: 'center', padding: '0.5rem' }}>M</th>
                          <th style={{ textAlign: 'center', padding: '0.5rem' }}>R</th>
                          <th style={{ textAlign: 'center', padding: '0.5rem' }}>W</th>
                          <th style={{ textAlign: 'right', padding: '0.5rem' }}>ECO</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scBowlingRoster.filter(b => parseFloat(b.overs_bowled) > 0 || (activeCardInn?.isCurrent && b.id === currentBowler?.id)).map((b) => {
                          const eco = parseFloat(b.overs_bowled) > 0 ? (b.runs_conceded / parseFloat(b.overs_bowled)).toFixed(2) : '0.00';
                          return (
                            <tr key={b.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td style={{ padding: '0.5rem', fontWeight: '600' }}>{b.player_name}</td>
                              <td style={{ textAlign: 'center', padding: '0.5rem' }}>{b.overs_bowled}</td>
                              <td style={{ textAlign: 'center', padding: '0.5rem' }}>{b.maidens}</td>
                              <td style={{ textAlign: 'center', padding: '0.5rem', fontWeight: '700' }}>{b.runs_conceded}</td>
                              <td style={{ textAlign: 'center', padding: '0.5rem', fontWeight: '800', color: 'var(--accent-rose)' }}>{b.wickets}</td>
                              <td style={{ textAlign: 'right', padding: '0.5rem', color: 'var(--accent-secondary)' }}>{eco}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* Fall of Wickets Tab */}
            {activeTab === 'fow' && (
              <div>
                {fallOfWickets && fallOfWickets.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {fallOfWickets.map((f, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '0.6rem 0.8rem',
                          borderRadius: '8px',
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.85rem'
                        }}
                      >
                        <div>
                          <strong style={{ color: 'var(--accent-rose)' }}>
                            {f.runs}/{f.wicket}
                          </strong>{' '}
                          — {f.player}
                        </div>
                        <span style={{ color: 'var(--text-muted)' }}>Over {f.overs}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '1.5rem' }}>
                    No wickets have fallen in this innings.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 9. Bottom Stadium Sponsor Ad (if present) */}
      {ads.bottomAd && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            background: '#060a12',
            borderTop: '1px solid var(--border-color)',
            padding: '0.35rem 1rem',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 90
          }}
        >
          <img
            src={getOptimizedImageUrl(ads.bottomAd.image_url, { width: 600, height: 36, fit: 'contain', quality: 80 })}
            alt={ads.bottomAd.name}
            loading="lazy"
            decoding="async"
            style={{ maxHeight: '32px', objectFit: 'contain', borderRadius: '4px' }}
          />
        </div>
      )}

      {/* =========================================================================
          MODALS SECTION: TOSS, WICKET, BOWLER SWITCH, EXTRAS
          ========================================================================= */}

      {/* TOSS SETUP MODAL */}
      {showTossModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--bg-overlay)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: 'var(--bg-modal)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              padding: '1.75rem',
              maxWidth: '520px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: 'var(--shadow-elevated)'
            }}
          >
            <h2 style={{ margin: '0 0 0.5rem', color: 'var(--text-heading)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Trophy style={{ color: 'var(--accent-primary)' }} /> Toss & Match Lineup
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              Select the toss winner, batting decision, and opening players to launch innings.
            </p>

            <form onSubmit={handleTossSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Toss Winner */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Toss Won By:
                </label>
                <select
                  value={tossWinnerTeamId}
                  onChange={(e) => setTossWinnerTeamId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem'
                  }}
                >
                  <option value={scorerState?.teamA?.id}>{scorerState?.teamA?.name}</option>
                  <option value={scorerState?.teamB?.id}>{scorerState?.teamB?.name}</option>
                </select>
              </div>

              {/* Toss Decision */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Elected To:
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {['BAT', 'BOWL'].map((dec) => (
                    <button
                      type="button"
                      key={dec}
                      onClick={() => setTossDecision(dec)}
                      style={{
                        flex: 1,
                        padding: '0.6rem',
                        borderRadius: '8px',
                        border: tossDecision === dec ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                        background: tossDecision === dec ? 'rgba(16, 185, 129, 0.2)' : 'var(--bg-elevated)',
                        color: tossDecision === dec ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      {dec} FIRST
                    </button>
                  ))}
                </div>
              </div>

              {/* Opening Striker */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Opening Striker:
                </label>
                <select
                  value={openingStrikerId}
                  onChange={(e) => setOpeningStrikerId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem'
                  }}
                >
                  <option value="">-- Choose Striker --</option>
                  {getTossBattingRoster().map((p) => {
                    const pid = p.id ?? p.member_id;
                    return (
                      <option key={pid} value={pid}>
                        {p.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Opening Non-Striker */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Opening Non-Striker:
                </label>
                <select
                  value={openingNonStrikerId}
                  onChange={(e) => setOpeningNonStrikerId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem'
                  }}
                >
                  <option value="">-- Choose Non-Striker --</option>
                  {getTossBattingRoster()
                    .filter((p) => String(p.id ?? p.member_id) !== String(openingStrikerId))
                    .map((p) => {
                      const pid = p.id ?? p.member_id;
                      return (
                        <option key={pid} value={pid}>
                          {p.name}
                        </option>
                      );
                    })}
                </select>
              </div>

              {/* Opening Bowler */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Opening Bowler:
                </label>
                <select
                  value={openingBowlerId}
                  onChange={(e) => setOpeningBowlerId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem'
                  }}
                >
                  <option value="">-- Choose Opening Bowler --</option>
                  {getTossBowlingRoster().map((p) => {
                    const pid = p.id ?? p.member_id;
                    return (
                      <option key={pid} value={pid}>
                        {p.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowTossModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    flex: 2,
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'var(--accent-primary)',
                    color: '#022c22',
                    fontWeight: '800',
                    cursor: 'pointer'
                  }}
                >
                  {isSubmitting ? 'Starting...' : 'Start Match & Innings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WICKET ENTRY MODAL */}
      {showWicketModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--bg-overlay)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: 'var(--bg-modal)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              padding: '1.75rem',
              maxWidth: '500px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: 'var(--shadow-elevated)'
            }}
          >
            <h2 style={{ margin: '0 0 0.5rem', color: 'var(--accent-rose)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Zap /> Record Wicket / Dismissal
            </h2>

            <form onSubmit={handleWicketSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              {/* Dismissed Batter */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Dismissed Player:
                </label>
                <select
                  value={dismissedBatterId}
                  onChange={(e) => setDismissedBatterId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem'
                  }}
                >
                  <option value={striker?.id}>{striker?.player_name} (Striker)</option>
                  <option value={nonStriker?.id}>{nonStriker?.player_name} (Non-Striker)</option>
                </select>
              </div>

              {/* Dismissal Type */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Dismissal Type:
                </label>
                <select
                  value={dismissalType}
                  onChange={(e) => setDismissalType(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem'
                  }}
                >
                  {[
                    'Bowled',
                    'Caught',
                    'LBW',
                    'Run Out',
                    'Stumped',
                    'Hit Wicket',
                    'Retired Hurt',
                    'Retired Out',
                    'Obstructing the Field'
                  ].map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Optional Caught By Fielder */}
              {dismissalType === 'Caught' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                    Caught By Fielder (Optional):
                  </label>
                  <select
                    value={caughtById}
                    onChange={(e) => setCaughtById(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.9rem'
                    }}
                  >
                    <option value="">-- Bowler or Unspecified Fielder --</option>
                    {bowlingRoster?.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.player_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Optional Run Out By Fielder */}
              {dismissalType === 'Run Out' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                    Run Out By Fielder:
                  </label>
                  <select
                    value={runOutById}
                    onChange={(e) => setRunOutById(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.9rem'
                    }}
                  >
                    <option value="">-- Unspecified Fielder --</option>
                    {bowlingRoster?.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.player_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* New Incoming Batter */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  New Batter (Next In):
                </label>
                <select
                  value={newBatterId}
                  onChange={(e) => setNewBatterId(e.target.value)}
                  required={eligibleBatters && eligibleBatters.length > 0}
                  disabled={!eligibleBatters || eligibleBatters.length === 0}
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem'
                  }}
                >
                  <option value="">
                    {eligibleBatters && eligibleBatters.length > 0 ? '-- Select Incoming Batter --' : 'No more eligible batters (All Out)'}
                  </option>
                  {eligibleBatters && eligibleBatters.length > 0 &&
                    eligibleBatters.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.player_name}
                      </option>
                    ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowWicketModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    flex: 2,
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'var(--accent-rose)',
                    color: '#fff',
                    fontWeight: '800',
                    cursor: 'pointer'
                  }}
                >
                  {isSubmitting ? 'Recording...' : 'Confirm Wicket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BOWLER SWITCH MODAL */}
      {showBowlerModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--bg-overlay)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: 'var(--bg-modal)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              padding: '1.75rem',
              maxWidth: '460px',
              width: '100%',
              boxShadow: 'var(--shadow-elevated)'
            }}
          >
            <h2 style={{ margin: '0 0 0.5rem', color: 'var(--accent-secondary)' }}>Select Next Bowler</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              Choose the bowler for the next over. The previous bowler cannot bowl consecutive overs.
            </p>

            <form onSubmit={handleSwitchBowlerSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Bowler:
                </label>
                <select
                  value={selectedNextBowlerId}
                  onChange={(e) => setSelectedNextBowlerId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem'
                  }}
                >
                  <option value="">-- Choose Bowler --</option>
                  {(() => {
                    const candidateBowlers = [];
                    const addedIds = new Set();
                    (bowlingRoster || []).forEach(b => {
                      const bId = String(b.id);
                      if (bId !== String(currentBowler?.id) && !addedIds.has(bId)) {
                        addedIds.add(bId);
                        candidateBowlers.push({
                          id: b.id,
                          name: b.player_name || b.name,
                          sub: `(${b.overs_bowled || b.overs || '0.0'} ov, ${b.wickets || 0} wkts)`
                        });
                      }
                    });
                    (getTossBowlingRoster() || []).forEach(p => {
                      const pId = String(p.user_id || p.id);
                      if (pId !== String(currentBowler?.id) && !addedIds.has(pId)) {
                        addedIds.add(pId);
                        candidateBowlers.push({
                          id: p.user_id || p.id,
                          name: p.name || p.player_name,
                          sub: '(Yet to bowl)'
                        });
                      }
                    });
                    if (candidateBowlers.length === 0 && currentBowler) {
                      candidateBowlers.push({
                        id: currentBowler.id,
                        name: currentBowler.player_name || currentBowler.name,
                        sub: '(Continue bowling)'
                      });
                    }
                    return candidateBowlers.map(b => (
                      <option key={b.id} value={b.id}>
                        {b.name} {b.sub}
                      </option>
                    ));
                  })()}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowBowlerModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    flex: 2,
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'var(--accent-secondary)',
                    color: '#022c22',
                    fontWeight: '800',
                    cursor: 'pointer'
                  }}
                >
                  Set Bowler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXTRAS ENTRY MODAL */}
      {showExtraModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--bg-overlay)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: 'var(--bg-modal)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              padding: '1.75rem',
              maxWidth: '460px',
              width: '100%',
              boxShadow: 'var(--shadow-elevated)'
            }}
          >
            <h2 style={{ margin: '0 0 0.5rem', color: 'var(--accent-amber)' }}>
              {showExtraModal === 'WIDE' && 'Wide Ball (+ Extra Runs)'}
              {showExtraModal === 'NO_BALL' && (
                noBallSubType === 'BYE' ? 'No Ball + Byes (Team Extra)' :
                  noBallSubType === 'LEG_BYE' ? 'No Ball + Leg Byes (Team Extra)' :
                    'No Ball (+ Bat Runs)'
              )}
              {showExtraModal === 'BYE' && 'Byes (+ Extra Runs)'}
              {showExtraModal === 'LEG_BYE' && 'Leg Byes (+ Extra Runs)'}
            </h2>

            {showExtraModal === 'NO_BALL' && (
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                {[
                  { key: 'BAT', label: 'Bat Runs' },
                  { key: 'BYE', label: 'Bye (Extra)' },
                  { key: 'LEG_BYE', label: 'Leg Bye (Extra)' },
                ].map((opt) => {
                  const active = noBallSubType === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setNoBallSubType(opt.key)}
                      style={{
                        flex: 1,
                        padding: '0.5rem 0.4rem',
                        borderRadius: '8px',
                        border: `1px solid ${active ? 'var(--accent-amber)' : 'var(--border-color)'}`,
                        background: active ? 'rgba(245, 158, 11, 0.2)' : 'var(--bg-elevated)',
                        color: active ? 'var(--accent-amber)' : 'var(--text-secondary)',
                        fontWeight: '700',
                        fontSize: '0.78rem',
                        cursor: 'pointer'
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              {showExtraModal === 'NO_BALL' && noBallSubType === 'BYE'
                ? 'Runs count toward team extras only (not batter score):'
                : showExtraModal === 'NO_BALL' && noBallSubType === 'LEG_BYE'
                  ? 'Runs count toward team extras only (not batter score):'
                  : 'Select additional runs completed on this delivery:'}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {showExtraModal === 'WIDE' &&
                [0, 1, 2, 3, 4].map((add) => (
                  <button
                    key={add}
                    onClick={() => handleRecordBall(0, 'WIDE', add)}
                    style={{
                      padding: '1rem 0.5rem',
                      borderRadius: '10px',
                      border: '1px solid rgba(245, 158, 11, 0.4)',
                      background: 'rgba(245, 158, 11, 0.15)',
                      color: 'var(--accent-amber)',
                      fontWeight: '800',
                      fontSize: '1.1rem',
                      cursor: 'pointer'
                    }}
                  >
                    +{add} ({1 + add} Wd)
                  </button>
                ))}

              {showExtraModal === 'NO_BALL' && noBallSubType === 'BAT' &&
                [0, 1, 2, 3, 4, 6].map((batRuns) => (
                  <button
                    key={batRuns}
                    onClick={() => { setNoBallSubType('BAT'); handleRecordBall(batRuns, 'NO_BALL', 0); }}
                    style={{
                      padding: '1rem 0.5rem',
                      borderRadius: '10px',
                      border: '1px solid rgba(245, 158, 11, 0.4)',
                      background: 'rgba(245, 158, 11, 0.15)',
                      color: 'var(--accent-amber)',
                      fontWeight: '800',
                      fontSize: '1.1rem',
                      cursor: 'pointer'
                    }}
                  >
                    NB + {batRuns}
                  </button>
                ))}

              {showExtraModal === 'NO_BALL' && (noBallSubType === 'BYE' || noBallSubType === 'LEG_BYE') &&
                [1, 2, 3, 4, 5, 6].map((extRuns) => (
                  <button
                    key={extRuns}
                    onClick={() => {
                      const type = noBallSubType === 'BYE' ? 'NO_BALL_BYE' : 'NO_BALL_LEG_BYE';
                      setNoBallSubType('BAT');
                      handleRecordBall(0, type, extRuns);
                    }}
                    style={{
                      padding: '0.85rem 0.4rem',
                      borderRadius: '10px',
                      border: '1px solid rgba(245, 158, 11, 0.4)',
                      background: 'rgba(245, 158, 11, 0.15)',
                      color: 'var(--accent-amber)',
                      fontWeight: '800',
                      fontSize: '0.95rem',
                      cursor: 'pointer'
                    }}
                  >
                    NB + {extRuns}{noBallSubType === 'BYE' ? 'B' : 'LB'}
                  </button>
                ))}

              {(showExtraModal === 'BYE' || showExtraModal === 'LEG_BYE') &&
                [1, 2, 3, 4].map((runs) => (
                  <button
                    key={runs}
                    onClick={() => handleRecordBall(0, showExtraModal, runs)}
                    style={{
                      padding: '1rem 0.5rem',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      fontWeight: '800',
                      fontSize: '1.1rem',
                      cursor: 'pointer'
                    }}
                  >
                    +{runs}
                  </button>
                ))}
            </div>

            <button
              onClick={() => { setShowExtraModal(null); setNoBallSubType('BAT'); }}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* START 2ND INNINGS MODAL */}
      {showSecondInningsModal && (() => {
        const currentBatId = Number(scorerState?.currentInnings?.batting_team_id || scorerState?.match?.battingTeamId || scorerState?.match?.sport_state?.battingTeamId);
        const teamAIntId = Number(scorerState?.teamA?.internalId ?? scorerState?.match?.team_a_id);
        const teamBIntId = Number(scorerState?.teamB?.internalId ?? scorerState?.match?.team_b_id);
        const isTeamABattedFirst = currentBatId
          ? (currentBatId === teamAIntId || (currentBatId !== teamBIntId && String(scorerState?.currentInnings?.batting_team_name || '').toLowerCase() === String(scorerState?.teamA?.name || '').toLowerCase()))
          : false;
        const nextBatTeam = isTeamABattedFirst ? scorerState?.teamB : scorerState?.teamA;
        const nextBowlTeam = isTeamABattedFirst ? scorerState?.teamA : scorerState?.teamB;
        const nextBatPlayers = nextBatTeam?.players || [];
        const nextBowlPlayers = nextBowlTeam?.players || [];

        return (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'var(--bg-overlay)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10000,
              padding: '1rem'
            }}
          >
            <div
              style={{
                background: 'var(--bg-modal)',
                border: '1px solid var(--border-color)',
                borderRadius: '20px',
                padding: '1.5rem',
                maxWidth: '480px',
                width: '100%',
                maxHeight: '90vh',
                overflowY: 'auto',
                boxShadow: 'var(--shadow-elevated)'
              }}
            >
              <h2 style={{ margin: '0 0 0.35rem', color: 'var(--text-heading)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.2rem' }}>
                <Trophy style={{ color: 'var(--accent-amber)' }} size={20} /> Start 2nd Innings
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                <strong>{nextBatTeam?.name || 'Chasing Team'}</strong> need <strong>{target} runs</strong> to win. Select opening batters and bowler.
              </p>

              <form onSubmit={handleConfirmSecondInnings} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                    Opening Striker ({nextBatTeam?.name}):
                  </label>
                  <select
                    value={secondStrikerId}
                    onChange={(e) => setSecondStrikerId(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.9rem' }}
                  >
                    <option value="">-- Choose Striker --</option>
                    {nextBatPlayers.map((p) => {
                      const pid = p.id ?? p.member_id;
                      return <option key={pid} value={pid}>{p.name}</option>;
                    })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                    Opening Non-Striker ({nextBatTeam?.name}):
                  </label>
                  <select
                    value={secondNonStrikerId}
                    onChange={(e) => setSecondNonStrikerId(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.9rem' }}
                  >
                    <option value="">-- Choose Non-Striker --</option>
                    {nextBatPlayers
                      .filter((p) => String(p.id ?? p.member_id) !== String(secondStrikerId))
                      .map((p) => {
                        const pid = p.id ?? p.member_id;
                        return <option key={pid} value={pid}>{p.name}</option>;
                      })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                    Opening Bowler ({nextBowlTeam?.name}):
                  </label>
                  <select
                    value={secondBowlerId}
                    onChange={(e) => setSecondBowlerId(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.9rem' }}
                  >
                    <option value="">-- Choose Bowler --</option>
                    {nextBowlPlayers.map((p) => {
                      const pid = p.id ?? p.member_id;
                      return <option key={pid} value={pid}>{p.name}</option>;
                    })}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowSecondInningsModal(false)}
                    style={{ flex: 1, padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{ flex: 2, padding: '0.75rem', borderRadius: '10px', border: 'none', background: 'var(--accent-amber)', color: '#000', fontWeight: '800', cursor: 'pointer' }}
                  >
                    {isSubmitting ? 'Starting...' : 'Start 2nd Innings'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL 6: SUPER OVER SETUP (OPTIONAL ON TIE) */}
      {showSuperOverModal && (() => {
        const teamAIdStr = String(match.team_a_id || '');
        const teamBIdStr = String(match.team_b_id || '');
        const isTeamABat = String(soBattingTeamId) === teamAIdStr;
        const soBatPlayers = isTeamABat ? (match.teamA?.players || []) : (match.teamB?.players || []);
        const soBowlPlayers = isTeamABat ? (match.teamB?.players || []) : (match.teamA?.players || []);
        const soBatTeamName = isTeamABat ? match.team_a_name : match.team_b_name;
        const soBowlTeamName = isTeamABat ? match.team_b_name : match.team_a_name;

        return (
          <div style={{ position: 'fixed', inset: 0, background: 'var(--bg-overlay)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '1rem' }}>
            <div style={{ background: 'var(--bg-modal)', border: '1px solid var(--border-color)', borderRadius: '20px', padding: '1.75rem', maxWidth: '480px', width: '100%', boxShadow: 'var(--shadow-elevated)' }}>
              <h2 style={{ margin: '0 0 0.35rem', color: 'var(--accent-amber)' }}>⚡ Start Super Over</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                1 over (6 balls, max 2 wickets). Choose batting team, Power Ball option, and opening players.
              </p>

              <form onSubmit={handleConfirmSuperOver} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
                    Batting First in Super Over
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {[
                      { id: teamAIdStr, name: match.team_a_name },
                      { id: teamBIdStr, name: match.team_b_name }
                    ].map((t) => {
                      const active = String(soBattingTeamId) === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setSoBattingTeamId(t.id);
                            setSoStrikerId('');
                            setSoNonStrikerId('');
                            setSoBowlerId('');
                          }}
                          style={{
                            flex: 1,
                            padding: '0.6rem 0.5rem',
                            borderRadius: '10px',
                            border: `1px solid ${active ? 'var(--accent-amber)' : 'var(--border-color)'}`,
                            background: active ? 'rgba(245, 158, 11, 0.2)' : 'var(--bg-elevated)',
                            color: active ? 'var(--accent-amber)' : 'var(--text-primary)',
                            fontWeight: '700',
                            fontSize: '0.82rem',
                            cursor: 'pointer'
                          }}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Power Ball Toggle for Super Over */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.75rem 0.9rem',
                    borderRadius: '12px',
                    border: `1px solid ${soPowerBallEnabled ? 'var(--accent-amber)' : 'var(--border-color)'}`,
                    background: soPowerBallEnabled ? 'rgba(245, 158, 11, 0.12)' : 'var(--bg-elevated)',
                    cursor: 'pointer'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.86rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                      Power Ball in Super Over (Optional)
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                      {soPowerBallEnabled ? 'Enabled for this Super Over' : 'Disabled (standard Super Over)'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={soPowerBallEnabled}
                    onChange={(e) => setSoPowerBallEnabled(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#f59e0b', cursor: 'pointer' }}
                  />
                </label>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                    Opening Striker ({soBatTeamName}):
                  </label>
                  <select
                    value={soStrikerId}
                    onChange={(e) => setSoStrikerId(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
                  >
                    <option value="">-- Choose Striker --</option>
                    {soBatPlayers.map((p) => {
                      const pid = p.id ?? p.member_id;
                      return <option key={pid} value={pid}>{p.name}</option>;
                    })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                    Opening Non-Striker ({soBatTeamName}):
                  </label>
                  <select
                    value={soNonStrikerId}
                    onChange={(e) => setSoNonStrikerId(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
                  >
                    <option value="">-- Choose Non-Striker --</option>
                    {soBatPlayers
                      .filter((p) => String(p.id ?? p.member_id) !== String(soStrikerId))
                      .map((p) => {
                        const pid = p.id ?? p.member_id;
                        return <option key={pid} value={pid}>{p.name}</option>;
                      })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                    Opening Bowler ({soBowlTeamName}):
                  </label>
                  <select
                    value={soBowlerId}
                    onChange={(e) => setSoBowlerId(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
                  >
                    <option value="">-- Choose Bowler --</option>
                    {soBowlPlayers.map((p) => {
                      const pid = p.id ?? p.member_id;
                      return <option key={pid} value={pid}>{p.name}</option>;
                    })}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowSuperOverModal(false)}
                    style={{ flex: 1, padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{ flex: 2, padding: '0.75rem', borderRadius: '10px', border: 'none', background: 'var(--accent-amber)', color: '#000', fontWeight: '800', cursor: 'pointer' }}
                  >
                    {isSubmitting ? 'Starting...' : 'Start Super Over'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default CricketScorerPage;
