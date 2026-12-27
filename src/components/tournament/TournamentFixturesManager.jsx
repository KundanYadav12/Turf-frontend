'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import axios from 'axios';
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Plus,
  RefreshCw,
  Zap,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Filter,
  Layers,
  GitBranch,
  List,
  Check,
  X,
  Shield,
  ChevronRight,
  Eye,
  Info,
  Radio,
  Play,
  Share2,
  MoreVertical,
  SlidersHorizontal,
  Tv,
  Search
} from 'lucide-react';
import { shareMatchFixture } from '../../utils/shareUtils';
import {
  normalizeStageCategory,
  getFixtureStatus,
  formatScoreSide,
  getWinnerSide,
  computeFixtureCounts,
  sortFixtures,
  groupFixturesByDate,
  formatTimeRange
} from '../../utils/tournamentFixtures';

const CATEGORY_STYLES = {
  League: {
    bg: 'rgba(56, 189, 248, 0.12)',
    text: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.3)'
  },
  Knockout: {
    bg: 'rgba(168, 85, 247, 0.12)',
    text: '#c084fc',
    border: 'rgba(168, 85, 247, 0.3)'
  },
  'Quarter-Final': {
    bg: 'rgba(245, 158, 11, 0.12)',
    text: '#fbbf24',
    border: 'rgba(245, 158, 11, 0.3)'
  },
  'Semi-Final': {
    bg: 'rgba(244, 63, 94, 0.12)',
    text: '#fb7185',
    border: 'rgba(244, 63, 94, 0.3)'
  },
  Final: {
    bg: 'linear-gradient(135deg, rgba(234, 179, 8, 0.2), rgba(16, 185, 129, 0.2))',
    text: '#eab308',
    border: 'rgba(234, 179, 8, 0.4)'
  }
};

const STATUS_STYLES = {
  SCHEDULED: {
    bg: 'rgba(56, 189, 248, 0.12)',
    text: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.35)',
    label: 'Scheduled'
  },
  LIVE: {
    bg: 'rgba(239, 68, 68, 0.18)',
    text: '#ef4444',
    border: 'rgba(239, 68, 68, 0.5)',
    label: 'Live Now'
  },
  COMPLETED: {
    bg: 'rgba(16, 185, 129, 0.15)',
    text: '#34d399',
    border: 'rgba(16, 185, 129, 0.35)',
    label: 'Completed'
  },
  ABANDONED: {
    bg: 'rgba(245, 158, 11, 0.15)',
    text: '#d97706',
    border: 'rgba(245, 158, 11, 0.35)',
    label: 'Abandoned (0-0)'
  },
  CANCELLED: {
    bg: 'rgba(245, 158, 11, 0.15)',
    text: '#d97706',
    border: 'rgba(245, 158, 11, 0.35)',
    label: 'Cancelled'
  }
};

const formatDateForInput = (raw) => {
  if (!raw) return '';
  if (typeof raw === 'string') {
    if (raw.includes('T')) return raw.split('T')[0];
    if (raw.length === 10 && raw.includes('-')) return raw;
  }
  try {
    const d = new Date(raw);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  } catch {
    return '';
  }
};

const formatFriendlyDate = (raw) => {
  if (!raw) return '';
  try {
    const dateStr = typeof raw === 'string' && raw.includes('T') ? raw.split('T')[0] : raw;
    const parts = String(dateStr).split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
  } catch { }
  return String(raw).slice(0, 10);
};

const formatFriendlyTime = (raw) => {
  if (!raw) return '';
  const timeStr = String(raw).trim();
  if (timeStr.includes(':')) {
    const parts = timeStr.split(':');
    const hour = parseInt(parts[0], 10);
    const min = parts[1];
    if (!isNaN(hour)) {
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const formattedHour = hour % 12 === 0 ? 12 : hour % 12;
      return `${formattedHour}:${min} ${ampm}`;
    }
  }
  return timeStr;
};

const getAuthToken = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

const getAuthHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function TournamentFixturesManager({
  tournament,
  canManage,
  scorerAccess,
  fixtures = [],
  teams = [],
  onRefresh,
  currentUser = null
}) {
  const tournamentId = tournament?.uuid || tournament?.id;
  const isPickleball = tournament?.sport?.slug === 'pickleball' || tournament?.name?.toLowerCase().includes('pickleball');

  // Check if current user is authorized to score a specific fixture
  const canUserScoreFixture = (fixture) => {
    if (canManage) return true;
    if (!currentUser) return false;
    const userRole = (currentUser.role || '').toUpperCase();
    if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') return true;
    if (scorerAccess?.canScoreAny) return true;
    const matchId = Number(fixture?.id || fixture?.match_id);
    const matchUuid = fixture?.uuid;
    if (scorerAccess?.assignedMatchIds) {
      if (scorerAccess.assignedMatchIds.map(Number).includes(matchId)) return true;
      if (matchUuid && scorerAccess.assignedMatchIds.includes(matchUuid)) return true;
    }
    return false;
  };

  // View state: 'list' | 'bracket'
  const [viewMode, setViewMode] = useState('list');
  const [categoryFilter, setCategoryFilter] = useState('ALL'); // 'ALL' | 'League' | 'Knockout' | 'Quarter-Final' | 'Semi-Final' | 'Final'
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'LIVE' | 'UPCOMING' | 'COMPLETED'
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [courtFilter, setCourtFilter] = useState('ALL');
  const [teamSearch, setTeamSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [overflowFixture, setOverflowFixture] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'end' | 'abandon' | 'delete', fixture }
  const [visibleLimit, setVisibleLimit] = useState(20);
  const [notification, setNotification] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Bracket state
  const [bracketData, setBracketData] = useState(null);
  const [loadingBracket, setLoadingBracket] = useState(false);

  // Action loading state (e.g. while toggling LIVE status)
  const [actionLoadingMatchId, setActionLoadingMatchId] = useState(null);
  const [copiedMatchId, setCopiedMatchId] = useState(null);

  const handleShareClick = async (fixture) => {
    await shareMatchFixture({
      match: fixture,
      tournament,
      onFeedback: ({ message }) => {
        const id = fixture.id || fixture.uuid;
        setCopiedMatchId(id);
        setNotification(message);
        setTimeout(() => {
          setCopiedMatchId(null);
          setNotification('');
        }, 3000);
      }
    });
  };

  // Available courts
  const [courts, setCourts] = useState([]);

  // Internal Teams (with auto-fallback fetch if prop is empty)
  const [internalTeams, setInternalTeams] = useState(teams || []);

  useEffect(() => {
    if (teams && teams.length > 0) {
      setInternalTeams(teams);
    } else if (tournamentId) {
      axios.get(`/api/tournaments/${tournamentId}/teams`).then(res => {
        if (res.data?.success) {
          setInternalTeams(res.data.data?.items || res.data.data || []);
        }
      }).catch(() => { });
    }
  }, [teams, tournamentId]);

  // Modal States
  const [showFixtureModal, setShowFixtureModal] = useState(false);
  const [editingFixture, setEditingFixture] = useState(null);
  const [fixtureForm, setFixtureForm] = useState({
    category: 'League',
    status: 'SCHEDULED',
    matchNumber: '',
    roundNumber: 1,
    teamAId: '',
    teamBId: '',
    groupName: 'Group 1',
    matchDate: '',
    startTime: '09:00:00',
    endTime: '10:00:00',
    courtId: '',
    courtName: '',
    scorerId: '',
    countsInStandings: true,
    startingServingTeam: 'teamA',
    rotationRule: 'OFFICIAL',
    allowConflictOverride: false
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [conflictWarning, setConflictWarning] = useState(null);

  const getInitialTournamentDate = (t) => {
    const raw = t?.dates?.start || t?.startDate || t?.start_date;
    if (raw) {
      const formatted = formatDateForInput(raw);
      if (formatted) return formatted;
    }
    return new Date().toISOString().slice(0, 10);
  };

  // Auto-League Modal
  const [showAutoLeagueModal, setShowAutoLeagueModal] = useState(false);
  const [autoLeagueForm, setAutoLeagueForm] = useState({
    groupName: 'ALL',
    startDate: getInitialTournamentDate(tournament),
    dailyStartTime: '09:00:00',
    matchDurationMinutes: 60
  });
  const [autoLeagueSubmitting, setAutoLeagueSubmitting] = useState(false);

  // Auto-Knockout Modal
  const [showAutoKnockoutModal, setShowAutoKnockoutModal] = useState(false);
  const [autoKnockoutForm, setAutoKnockoutForm] = useState({
    seedFromStandings: true,
    startDate: getInitialTournamentDate(tournament)
  });
  const [autoKnockoutSubmitting, setAutoKnockoutSubmitting] = useState(false);

  // Delete Confirm
  const [deletingFixture, setDeletingFixture] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // Load venue courts
  useEffect(() => {
    if (tournament?.venueId || tournament?.venue_id) {
      const vId = tournament.venueId || tournament.venue_id;
      axios.get(`/api/venues/${vId}/courts`).then(res => {
        if (res.data?.success) {
          setCourts(res.data.data || []);
        }
      }).catch(() => { });
    }
  }, [tournament]);

  const selectedTeamAName = useMemo(() => {
    const t = internalTeams.find(item => String(item.internalId || item.team_id || item.id || item.uuid) === String(fixtureForm.teamAId));
    return t ? (t.name || t.teamName) : '';
  }, [internalTeams, fixtureForm.teamAId]);

  const selectedTeamBName = useMemo(() => {
    const t = internalTeams.find(item => String(item.internalId || item.team_id || item.id || item.uuid) === String(fixtureForm.teamBId));
    return t ? (t.name || t.teamName) : '';
  }, [internalTeams, fixtureForm.teamBId]);

  // Load Bracket Data
  const fetchBracket = useCallback(async () => {
    setLoadingBracket(true);
    try {
      const res = await axios.get(`/api/tournaments/${tournamentId}/fixtures/bracket`);
      if (res.data?.success) {
        setBracketData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load bracket tree:', err);
    } finally {
      setLoadingBracket(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    if (viewMode === 'bracket') {
      fetchBracket();
    }
  }, [viewMode, fetchBracket]);

  // Category & status counts via shared helper
  const fixtureStats = useMemo(() => computeFixtureCounts(fixtures), [fixtures]);
  const categoryCounts = fixtureStats.byStage;

  // Filtered & sorted fixtures
  const filteredFixtures = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    const filtered = fixtures.filter((f) => {
      if (categoryFilter !== 'ALL' && normalizeStageCategory(f.category) !== categoryFilter) return false;
      const st = getFixtureStatus(f);
      if (statusFilter === 'LIVE' && !st.isLive) return false;
      if (statusFilter === 'UPCOMING' && !st.isUpcoming) return false;
      if (statusFilter === 'COMPLETED' && !st.isCompleted) return false;
      if (groupFilter !== 'ALL' && String(f.groupName || '') !== groupFilter) return false;
      if (courtFilter !== 'ALL' && String(f.courtName || '') !== courtFilter) return false;
      if (dateFrom && f.date && String(f.date).slice(0, 10) < dateFrom) return false;
      if (dateTo && f.date && String(f.date).slice(0, 10) > dateTo) return false;
      if (q) {
        const a = String(f.teamA?.name || f.teamAName || '').toLowerCase();
        const b = String(f.teamB?.name || f.teamBName || '').toLowerCase();
        if (!a.includes(q) && !b.includes(q) && !String(f.matchNumber || '').includes(q)) return false;
      }
      return true;
    });
    return sortFixtures(filtered, sortBy);
  }, [fixtures, categoryFilter, statusFilter, groupFilter, courtFilter, dateFrom, dateTo, teamSearch, sortBy]);

  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (categoryFilter !== 'ALL') c++;
    if (groupFilter !== 'ALL') c++;
    if (courtFilter !== 'ALL') c++;
    if (dateFrom || dateTo) c++;
    if (teamSearch.trim()) c++;
    if (sortBy !== 'default') c++;
    return c;
  }, [categoryFilter, groupFilter, courtFilter, dateFrom, dateTo, teamSearch, sortBy]);

  const clearAllFilters = () => {
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
    setGroupFilter('ALL');
    setCourtFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setTeamSearch('');
    setSortBy('default');
  };

  const paginatedMobileFixtures = useMemo(() => {
    if (filteredFixtures.length <= 50) return filteredFixtures;
    return filteredFixtures.slice(0, visibleLimit);
  }, [filteredFixtures, visibleLimit]);

  const groupedMobileFixtures = useMemo(() => groupFixturesByDate(paginatedMobileFixtures), [paginatedMobileFixtures]);
  const hasTodayFixtures = useMemo(() => groupedMobileFixtures.some((g) => g.isToday), [groupedMobileFixtures]);

  const handleAbandonMatch = async (fixture) => {
    const matchId = fixture.id || fixture.uuid || fixture.internalId;
    if (!window.confirm(`Abandon Match #${fixture.matchNumber} at 0 - 0? Use this when advancing teams are already decided and this match is not needed.`)) {
      return;
    }
    setActionLoadingMatchId(matchId);
    setErrorMsg('');
    try {
      const res = await axios.post(
        `/api/matches/${matchId}/abandon`,
        { reason: 'Match Abandoned (0 - 0)' },
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setNotification(`Match #${fixture.matchNumber} marked as ABANDONED (0 - 0).`);
        if (onRefresh) onRefresh();
        if (viewMode === 'bracket') fetchBracket();
        setTimeout(() => setNotification(''), 4500);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || `Failed to abandon match #${fixture.matchNumber}.`);
    } finally {
      setActionLoadingMatchId(null);
    }
  };

  // Quick 1-click Set Match Status (SCHEDULED / LIVE / COMPLETED)
  const handleQuickSetStatus = async (fixture, newStatus) => {
    const matchId = fixture.id || fixture.uuid || fixture.internalId;
    setActionLoadingMatchId(matchId);
    setErrorMsg('');
    try {
      const res = await axios.put(
        `/api/tournaments/${tournamentId}/fixtures/${matchId}/status`,
        { status: newStatus },
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        if (newStatus === 'LIVE') {
          setNotification(`🔥 Match #${fixture.matchNumber} is now LIVE on TV & Displays!`);
        } else if (newStatus === 'COMPLETED') {
          setNotification(`✅ Match #${fixture.matchNumber} marked as COMPLETED.`);
        } else {
          setNotification(`Match #${fixture.matchNumber} updated to ${newStatus}.`);
        }
        if (onRefresh) onRefresh();
        if (viewMode === 'bracket') fetchBracket();
        setTimeout(() => setNotification(''), 4500);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || `Failed to set match #${fixture.matchNumber} to ${newStatus}.`);
    } finally {
      setActionLoadingMatchId(null);
    }
  };

  // Open Create Fixture Modal
  const handleOpenCreateFixture = () => {
    setEditingFixture(null);
    setConflictWarning(null);
    setFixtureForm({
      category: categoryFilter !== 'ALL' ? categoryFilter : 'League',
      status: 'SCHEDULED',
      matchNumber: '',
      roundNumber: 1,
      teamAId: '',
      teamBId: '',
      groupName: 'Group 1',
      matchDate: formatDateForInput(tournament?.startDate) || new Date().toISOString().slice(0, 10),
      startTime: '09:00:00',
      endTime: '10:00:00',
      courtId: courts[0]?.id || '',
      courtName: courts[0]?.name || '',
      scorerId: '',
      countsInStandings: (categoryFilter !== 'ALL' ? categoryFilter : 'League') === 'League',
      startingServingTeam: 'teamA',
      rotationRule: tournament?.sport_config?.rotationRule || 'OFFICIAL',
      allowConflictOverride: false
    });
    setShowFixtureModal(true);
  };

  // Open Edit Fixture Modal
  const handleOpenEditFixture = (fixture) => {
    setEditingFixture(fixture);
    setConflictWarning(null);
    setFixtureForm({
      category: fixture.category || 'League',
      status: fixture.status || 'SCHEDULED',
      matchNumber: fixture.matchNumber || '',
      roundNumber: fixture.roundNumber || 1,
      teamAId: fixture.teamA?.internalId || fixture.team_a_id || fixture.teamAId || fixture.teamA?.id || '',
      teamBId: fixture.teamB?.internalId || fixture.team_b_id || fixture.teamBId || fixture.teamB?.id || '',
      groupName: fixture.groupName || fixture.group_name || 'Group 1',
      matchDate: formatDateForInput(fixture.date || fixture.match_date || fixture.matchDate),
      startTime: fixture.startTime || fixture.start_time || '09:00:00',
      endTime: fixture.endTime || fixture.end_time || '10:00:00',
      courtId: fixture.courtId || fixture.court_id || '',
      courtName: fixture.courtName || fixture.court_name || '',
      scorerId: fixture.scorerId || fixture.scorer_id || '',
      countsInStandings: fixture.countsInStandings !== undefined ? fixture.countsInStandings : (fixture.category === 'League'),
      startingServingTeam: fixture.sport_state?.startingServingTeam || fixture.sport_state?.servingTeam || 'teamA',
      rotationRule: fixture.sport_state?.rotationRule || fixture.sport_config?.rotationRule || tournament?.sport_config?.rotationRule || 'OFFICIAL',
      allowConflictOverride: false
    });
    setShowFixtureModal(true);
  };

  const resolveFormTeamId = (val) => {
    if (!val) return null;
    if (typeof val === 'number') return val;
    const str = String(val).trim();
    if (!str || str === 'null' || str === 'undefined') return null;
    if (/^\d+$/.test(str)) return parseInt(str, 10);
    return str; // Return UUID string directly for backend resolution
  };

  // Submit Fixture Form (Create or Edit)
  const handleFixtureFormSubmit = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    setErrorMsg('');
    try {
      const payload = {
        category: fixtureForm.category,
        status: fixtureForm.status,
        matchNumber: fixtureForm.matchNumber ? parseInt(fixtureForm.matchNumber, 10) : undefined,
        roundNumber: fixtureForm.roundNumber ? parseInt(fixtureForm.roundNumber, 10) : 1,
        teamAId: resolveFormTeamId(fixtureForm.teamAId),
        teamBId: resolveFormTeamId(fixtureForm.teamBId),
        groupName: fixtureForm.groupName,
        matchDate: fixtureForm.matchDate,
        startTime: fixtureForm.startTime,
        endTime: fixtureForm.endTime,
        courtId: fixtureForm.courtId ? parseInt(fixtureForm.courtId, 10) : null,
        courtName: fixtureForm.courtName,
        scorerId: fixtureForm.scorerId ? parseInt(fixtureForm.scorerId, 10) : null,
        countsInStandings: fixtureForm.countsInStandings,
        startingServingTeam: fixtureForm.startingServingTeam || 'teamA',
        rotationRule: fixtureForm.rotationRule || 'OFFICIAL',
        allowConflictOverride: fixtureForm.allowConflictOverride
      };

      let res;
      if (editingFixture) {
        res = await axios.put(
          `/api/tournaments/${tournamentId}/fixtures/${editingFixture.id || editingFixture.internalId || editingFixture.uuid}`,
          payload,
          { headers: getAuthHeaders() }
        );
      } else {
        res = await axios.post(
          `/api/tournaments/${tournamentId}/fixtures`,
          payload,
          { headers: getAuthHeaders() }
        );
      }

      if (res.data?.requiresConfirmation) {
        setConflictWarning(res.data);
        return;
      }

      if (res.data?.success) {
        setNotification(res.data.message || 'Fixture saved successfully!');
        setShowFixtureModal(false);
        setEditingFixture(null);
        setConflictWarning(null);
        if (onRefresh) onRefresh();
        if (viewMode === 'bracket') fetchBracket();
        setTimeout(() => setNotification(''), 4000);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save fixture.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Handle Delete Fixture Submit
  const handleDeleteFixtureSubmit = async () => {
    if (!deletingFixture) return;
    setDeleteSubmitting(true);
    try {
      const res = await axios.delete(
        `/api/tournaments/${tournamentId}/fixtures/${deletingFixture.id || deletingFixture.internalId}?force=true`,
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setNotification(`Match #${deletingFixture.matchNumber} deleted.`);
        setDeletingFixture(null);
        if (onRefresh) onRefresh();
        if (viewMode === 'bracket') fetchBracket();
        setTimeout(() => setNotification(''), 4000);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to delete fixture.');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // Auto-League Submit
  const handleAutoLeagueSubmit = async (e) => {
    e.preventDefault();
    setAutoLeagueSubmitting(true);
    setErrorMsg('');
    try {
      const payload = {
        ...autoLeagueForm,
        startDate: autoLeagueForm.startDate || getInitialTournamentDate(tournament),
        dailyStartTime: autoLeagueForm.dailyStartTime || '09:00:00'
      };
      const res = await axios.post(
        `/api/tournaments/${tournamentId}/fixtures/auto-league`,
        payload,
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setNotification(res.data.message);
        setShowAutoLeagueModal(false);
        if (onRefresh) onRefresh();
        setTimeout(() => setNotification(''), 4000);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to generate league fixtures.');
    } finally {
      setAutoLeagueSubmitting(false);
    }
  };

  // Auto-Knockout Submit
  const handleAutoKnockoutSubmit = async (e) => {
    e.preventDefault();
    setAutoKnockoutSubmitting(true);
    setErrorMsg('');
    try {
      const payload = {
        ...autoKnockoutForm,
        startDate: autoKnockoutForm.startDate || getInitialTournamentDate(tournament)
      };
      const res = await axios.post(
        `/api/tournaments/${tournamentId}/fixtures/auto-knockout`,
        payload,
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setNotification(res.data.message);
        setShowAutoKnockoutModal(false);
        setViewMode('bracket');
        fetchBracket();
        if (onRefresh) onRefresh();
        setTimeout(() => setNotification(''), 4000);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to generate knockout bracket.');
    } finally {
      setAutoKnockoutSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Toast Feedback */}
      {notification && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399', padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.88rem', fontWeight: 600 }}>
          <CheckCircle size={18} />
          <span>{notification}</span>
        </div>
      )}
      {errorMsg && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.88rem', fontWeight: 600 }}>
          <AlertTriangle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Mobile Sticky Fixtures Toolbar (<=767px only) */}
      <div className="fixtures-mobile-toolbar">
        {/* Row 1 (44px): Count, Segmented Control, Search, Filter, + Add */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', height: '44px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0 }}>
            <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-main, #0f172a)', whiteSpace: 'nowrap' }}>
              Fixtures ({fixtures.length})
            </span>
            <span title="Official tournament matches across League and Knockout playoff stages." style={{ display: 'inline-flex', color: 'var(--text-muted, #64748b)' }}>
              <Info size={14} />
            </span>
          </div>

          {/* High-contrast List | Bracket segmented control */}
          <div style={{ display: 'inline-flex', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', overflow: 'hidden', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              style={{
                height: '32px',
                padding: '0 10px',
                border: 'none',
                background: viewMode === 'list' ? '#059669' : '#ffffff',
                color: viewMode === 'list' ? '#ffffff' : '#0f172a',
                fontWeight: 800,
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bracket')}
              style={{
                height: '32px',
                padding: '0 10px',
                border: 'none',
                background: viewMode === 'bracket' ? '#059669' : '#ffffff',
                color: viewMode === 'bracket' ? '#ffffff' : '#0f172a',
                fontWeight: 800,
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              Bracket
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
            <button
              type="button"
              aria-label="Search teams"
              onClick={() => setShowMobileSearch((v) => !v)}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                border: 'none',
                background: showMobileSearch ? 'rgba(5, 150, 105, 0.12)' : 'transparent',
                color: showMobileSearch ? '#059669' : 'var(--text-main, #0f172a)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <Search size={18} />
            </button>
            <button
              type="button"
              aria-label="Filter fixtures"
              onClick={() => setShowFilterSheet(true)}
              style={{
                position: 'relative',
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                border: 'none',
                background: activeFilterCount > 0 ? 'rgba(5, 150, 105, 0.12)' : 'transparent',
                color: activeFilterCount > 0 ? '#059669' : 'var(--text-main, #0f172a)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <SlidersHorizontal size={18} />
              {activeFilterCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  minWidth: '16px',
                  height: '16px',
                  borderRadius: '9999px',
                  background: '#059669',
                  color: '#ffffff',
                  fontSize: '10px',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px'
                }}>
                  {activeFilterCount}
                </span>
              )}
            </button>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowAddSheet(true)}
                style={{
                  height: '36px',
                  padding: '0 10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#059669',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer'
                }}
              >
                <Plus size={14} /> Add
              </button>
            )}
          </div>
        </div>

        {/* Optional inline search input */}
        {showMobileSearch && (
          <input
            type="text"
            value={teamSearch}
            onChange={(e) => setTeamSearch(e.target.value)}
            placeholder="Search team or match #..."
            style={{
              width: '100%',
              height: '38px',
              padding: '0 10px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '13px'
            }}
          />
        )}

        {/* Row 2 (40px): Status chips */}
        {viewMode === 'list' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', height: '40px', scrollbarWidth: 'none' }}>
            {[
              { key: 'ALL', label: `All ${fixtureStats.all}` },
              { key: 'LIVE', label: `Live ${fixtureStats.live}` },
              { key: 'UPCOMING', label: `Upcoming ${fixtureStats.upcoming}` },
              { key: 'COMPLETED', label: `Completed ${fixtureStats.completed}` }
            ].map((c) => {
              const selected = statusFilter === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setStatusFilter(c.key)}
                  style={{
                    height: '32px',
                    padding: '0 12px',
                    borderRadius: '9999px',
                    border: selected ? 'none' : '1px solid var(--border-color, #cbd5e1)',
                    background: selected ? '#059669' : 'var(--bg-card-solid, #ffffff)',
                    color: selected ? '#ffffff' : 'var(--text-main, #0f172a)',
                    fontWeight: 700,
                    fontSize: '12px',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer'
                  }}
                >
                  {c.label}
                </button>
              );
            })}
            {hasTodayFixtures && (
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('fixtures-today-group');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                style={{
                  height: '32px',
                  padding: '0 10px',
                  borderRadius: '9999px',
                  border: '1px solid #0284c7',
                  background: 'rgba(2, 132, 199, 0.1)',
                  color: '#0284c7',
                  fontWeight: 800,
                  fontSize: '12px',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer'
                }}
              >
                Today
              </button>
            )}
          </div>
        )}
      </div>

      {/* Header and Control Bar (Desktop/Tablet) */}
      <div className="fixtures-desktop-header" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        background: 'var(--bg-card, rgba(30, 41, 59, 0.7))',
        backdropFilter: 'blur(10px)',
        padding: '1.25rem 1.5rem',
        borderRadius: '16px',
        border: '1px solid var(--border-color, rgba(255, 255, 255, 0.08))'
      }}>
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.25rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-heading, #fff)' }}>
            <Calendar size={22} style={{ color: '#38bdf8' }} /> Fixtures & Schedule ({fixtures.length} Total)
          </h3>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted, #94a3b8)' }}>
            Official tournament matches across League and Knockout playoff stages.
          </p>
        </div>

        {/* View Toggle + Organizer Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* View Toggle Switch */}
          <div style={{
            display: 'flex',
            background: 'rgba(15, 23, 42, 0.6)',
            padding: '3px',
            borderRadius: '10px',
            border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
          }}>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.4rem 0.85rem',
                borderRadius: '8px',
                border: 'none',
                background: viewMode === 'list' ? 'var(--accent-primary, #10b981)' : 'transparent',
                color: viewMode === 'list' ? '#fff' : 'var(--text-muted, #94a3b8)',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer'
              }}
            >
              <List size={14} /> List View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bracket')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.4rem 0.85rem',
                borderRadius: '8px',
                border: 'none',
                background: viewMode === 'bracket' ? 'var(--accent-primary, #10b981)' : 'transparent',
                color: viewMode === 'bracket' ? '#fff' : 'var(--text-muted, #94a3b8)',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer'
              }}
            >
              <GitBranch size={14} /> Knockout Bracket
            </button>
          </div>

          {canManage && (
            <>
              <button
                type="button"
                onClick={() => setShowAutoLeagueModal(true)}
                className="btn btn-outline btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}
                title="Auto-generate round-robin league matches"
              >
                <Layers size={14} /> Auto League
              </button>
              <button
                type="button"
                onClick={() => setShowAutoKnockoutModal(true)}
                className="btn btn-outline btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}
                title="Generate Quarter-Finals to Final knockout bracket"
              >
                <Trophy size={14} /> Generate Bracket
              </button>
              <button
                type="button"
                onClick={handleOpenCreateFixture}
                className="btn btn-primary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: '#10b981', border: 'none', fontWeight: 700 }}
              >
                <Plus size={15} /> Create Fixture
              </button>
            </>
          )}
        </div>
      </div>

      {/* Category Filter Pills (in List View, Desktop/Tablet) */}
      {viewMode === 'list' && (
        <div className="fixtures-desktop-pills" style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
          {['ALL', 'League', 'Knockout', 'Quarter-Final', 'Semi-Final', 'Final'].map((cat) => {
            const isSelected = categoryFilter === cat;
            const style = CATEGORY_STYLES[cat] || { bg: 'rgba(255,255,255,0.06)', text: '#cbd5e1', border: 'rgba(255,255,255,0.1)' };
            const count = categoryCounts[cat] || 0;

            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '20px',
                  background: isSelected ? style.bg : 'var(--bg-card, rgba(30, 41, 59, 0.4))',
                  border: isSelected ? `2px solid ${style.text}` : '1px solid var(--border-color, rgba(255, 255, 255, 0.08))',
                  color: isSelected ? style.text : 'var(--text-muted, #94a3b8)',
                  fontWeight: isSelected ? 800 : 500,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{cat === 'ALL' ? 'All Fixtures' : cat}</span>
                <span style={{
                  fontSize: '0.72rem',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '10px',
                  background: isSelected ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.06)',
                  fontWeight: 700
                }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ── 1. KNOCKOUT BRACKET VIEW ── */}
      {viewMode === 'bracket' && (
        <div style={{
          background: 'var(--bg-card, rgba(30, 41, 59, 0.7))',
          borderRadius: '16px',
          border: '1px solid var(--border-color, rgba(255, 255, 255, 0.08))',
          padding: '1.5rem',
          overflowX: 'auto'
        }}>
          {loadingBracket ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted, #94a3b8)' }}>
              <RefreshCw size={32} className="animate-spin" style={{ margin: '0 auto 1rem', color: '#10b981' }} />
              <div>Loading tournament playoff bracket...</div>
            </div>
          ) : !bracketData || (bracketData.quarters.length === 0 && bracketData.semis.length === 0 && !bracketData.final) ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
              <Trophy size={48} style={{ color: 'var(--text-muted, #64748b)', margin: '0 auto 1rem' }} />
              <h4 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--text-heading, #fff)' }}>
                No Knockout Bracket Generated Yet
              </h4>
              <p style={{ maxWidth: '480px', margin: '0 auto 1.5rem', fontSize: '0.88rem', color: 'var(--text-muted, #94a3b8)', lineHeight: 1.5 }}>
                Generate a single-elimination playoff bracket seeded from current Points Table standings or approved tournament teams.
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setShowAutoKnockoutModal(true)}
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#10b981', border: 'none' }}
                >
                  <Trophy size={16} /> Generate Knockout Bracket
                </button>
              )}
            </div>
          ) : (
            <div>
              {/* Bracket Header with Round Titles */}
              <div style={{ display: 'grid', gridTemplateColumns: bracketData.quarters.length > 0 ? 'repeat(3, minmax(280px, 1fr))' : 'repeat(2, minmax(300px, 1fr))', gap: '2rem', marginBottom: '1.5rem', textAlign: 'center' }}>
                {bracketData.quarters.length > 0 && (
                  <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.12)', color: '#fbbf24', fontWeight: 800, fontSize: '0.9rem' }}>
                    QUARTER-FINALS
                  </div>
                )}
                <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(244, 63, 94, 0.12)', color: '#fb7185', fontWeight: 800, fontSize: '0.9rem' }}>
                  SEMI-FINALS
                </div>
                <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.2), rgba(16, 185, 129, 0.2))', color: '#eab308', fontWeight: 800, fontSize: '0.9rem' }}>
                  CHAMPIONSHIP FINAL
                </div>
              </div>

              {/* Bracket Tree Columns */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: bracketData.quarters.length > 0 ? 'repeat(3, minmax(280px, 1fr))' : 'repeat(2, minmax(300px, 1fr))',
                gap: '2rem',
                alignItems: 'center'
              }}>
                {/* 1. Quarter-Finals Column */}
                {bracketData.quarters.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {bracketData.quarters.map((m) => (
                      <BracketMatchCard key={m.id || m.uuid} match={m} isPickleball={isPickleball} canScore={canUserScoreFixture(m)} />
                    ))}
                  </div>
                )}

                {/* 2. Semi-Finals Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3.5rem' }}>
                  {bracketData.semis.map((m) => (
                    <BracketMatchCard key={m.id || m.uuid} match={m} isPickleball={isPickleball} canScore={canUserScoreFixture(m)} />
                  ))}
                </div>

                {/* 3. Final Column */}
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  {bracketData.final && (
                    <BracketMatchCard match={bracketData.final} isFinal isPickleball={isPickleball} canScore={canUserScoreFixture(bracketData.final)} />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── 2. LIST VIEW ── */}
      {viewMode === 'list' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {filteredFixtures.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '3.5rem 1.5rem',
              background: 'var(--bg-card, rgba(30, 41, 59, 0.5))',
              borderRadius: '16px',
              border: '1px dashed var(--border-color, rgba(255, 255, 255, 0.12))'
            }}>
              <Calendar size={40} style={{ color: 'var(--text-muted, #64748b)', margin: '0 auto 0.75rem' }} />
              <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 0.4rem 0', color: 'var(--text-heading, #fff)' }}>
                No Fixtures Found in {categoryFilter === 'ALL' ? 'Tournament' : categoryFilter}
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #94a3b8)', margin: '0 0 1.25rem 0' }}>
                Use &quot;Create Fixture&quot; to add a match or &quot;Auto League&quot; to schedule all group pairings.
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={handleOpenCreateFixture}
                  className="btn btn-primary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: '#10b981', border: 'none' }}
                >
                  <Plus size={15} /> Create Match Fixture
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Compact Match List (<=767px only) */}
              <div className="fixtures-mobile-list">
                {groupedMobileFixtures.map((group) => (
                  <div key={group.dateKey} id={group.isToday ? 'fixtures-today-group' : undefined} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className="fixtures-mobile-date-header">
                      <span>{group.dateLabel} • {group.count} {group.count === 1 ? 'match' : 'matches'}</span>
                    </div>
                    {group.fixtures.map((f) => {
                      const st = getFixtureStatus(f);
                      const stageLabel = normalizeStageCategory(f.category);
                      const winner = getWinnerSide(f);
                      const scoreA = formatScoreSide(f, 'A');
                      const scoreB = formatScoreSide(f, 'B');
                      const teamAName = f.teamA?.name || f.teamAName || 'TBD';
                      const teamBName = f.teamB?.name || f.teamBName || 'TBD';
                      const stripeColor = st.isLive ? '#ef4444' : st.isAbandoned ? '#d97706' : st.isCompleted ? '#059669' : '#0284c7';
                      const statusLabel = canManage || canUserScoreFixture(f) ? st.label : st.viewerLabel;
                      const timeStr = formatTimeRange(f.startTime || f.start_time, f.endTime || f.end_time);
                      const hasStream = Boolean(f.streamUrl || f.youtubeUrl);

                      return (
                        <div
                          key={`m-${f.id || f.uuid || f.internalId}`}
                          style={{
                            position: 'relative',
                            minHeight: st.isLive ? '116px' : '96px',
                            padding: '8px 12px',
                            borderRadius: '12px',
                            background: 'var(--bg-card-solid, #ffffff)',
                            border: '1px solid var(--border-color, #e2e8f0)',
                            borderLeft: `4px solid ${stripeColor}`,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '4px'
                          }}
                        >
                          {/* Line 1: status chip + stage/match/group + overflow */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', minHeight: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flex: 1 }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '1px 7px',
                                borderRadius: '9999px',
                                fontSize: '11px',
                                fontWeight: 800,
                                background: st.isLive ? 'rgba(239, 68, 68, 0.14)' : st.isAbandoned ? 'rgba(217, 119, 6, 0.14)' : st.isCompleted ? 'rgba(5, 150, 105, 0.14)' : 'rgba(2, 132, 199, 0.12)',
                                color: stripeColor,
                                flexShrink: 0
                              }}>
                                {st.isLive && <span className="live-dot-pulse" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444' }} />}
                                {statusLabel}
                              </span>
                              <span style={{
                                fontSize: '12px',
                                color: 'var(--text-muted, #475569)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}>
                                {stageLabel} • Match #{f.matchNumber}{f.groupName && f.groupName !== 'null' ? ` • ${f.groupName}` : ''}
                              </span>
                              <span title={f.countsInStandings ? 'Standings: Included' : 'Standings: Excluded'} style={{ display: 'inline-flex', color: f.countsInStandings ? '#059669' : '#94a3b8', flexShrink: 0 }}>
                                <Info size={12} />
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`More actions for Match ${f.matchNumber}`}
                              onClick={(e) => { e.stopPropagation(); setOverflowFixture(f); }}
                              style={{
                                width: '36px',
                                height: '32px',
                                margin: '-6px -8px -6px 0',
                                border: 'none',
                                background: 'transparent',
                                color: 'var(--text-muted, #475569)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                flexShrink: 0
                              }}
                            >
                              <MoreVertical size={16} />
                            </button>
                          </div>

                          {/* Lines 2 & 3 + trailing Score/Watch CTA */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Link
                              href={`/matches/${f.uuid || f.id}`}
                              aria-label={`Match ${f.matchNumber}, ${stageLabel}${f.groupName ? `, ${f.groupName}` : ''}: ${teamAName} versus ${teamBName}, ${statusLabel}${f.resultSummary ? `, ${f.resultSummary}` : ''}`}
                              style={{ flex: 1, minWidth: 0, textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: '2px' }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minHeight: '22px' }}>
                                <span style={{
                                  fontSize: '15px',
                                  fontWeight: winner === 'A' ? 800 : 500,
                                  color: 'var(--text-main, #0f172a)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  {teamAName}
                                  {winner === 'A' && <Check size={13} color="#059669" />}
                                </span>
                                <span style={{ fontSize: '15px', fontWeight: winner === 'A' ? 800 : 600, fontVariantNumeric: 'tabular-nums', color: 'var(--text-main, #0f172a)', flexShrink: 0 }}>
                                  {scoreA}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minHeight: '22px' }}>
                                <span style={{
                                  fontSize: '15px',
                                  fontWeight: winner === 'B' ? 800 : 500,
                                  color: 'var(--text-main, #0f172a)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  {teamBName}
                                  {winner === 'B' && <Check size={13} color="#059669" />}
                                </span>
                                <span style={{ fontSize: '15px', fontWeight: winner === 'B' ? 800 : 600, fontVariantNumeric: 'tabular-nums', color: 'var(--text-main, #0f172a)', flexShrink: 0 }}>
                                  {scoreB}
                                </span>
                              </div>
                            </Link>

                            {st.key === 'STALE_LIVE' && canManage ? (
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: 'end', fixture: f })}
                                style={{
                                  height: '40px',
                                  padding: '0 10px',
                                  borderRadius: '8px',
                                  border: '1px solid #d97706',
                                  background: 'rgba(217, 119, 6, 0.12)',
                                  color: '#b45309',
                                  fontWeight: 800,
                                  fontSize: '12px',
                                  flexShrink: 0,
                                  cursor: 'pointer'
                                }}
                              >
                                End
                              </button>
                            ) : canUserScoreFixture(f) && !st.isCompleted ? (
                              <Link
                                href={isPickleball ? `/matches/${f.id || f.uuid}/pickleball-scorer` : `/matches/${f.id || f.uuid}/scorer`}
                                style={{
                                  height: '40px',
                                  padding: '0 12px',
                                  borderRadius: '8px',
                                  background: '#059669',
                                  color: '#ffffff',
                                  fontWeight: 800,
                                  fontSize: '12px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  textDecoration: 'none',
                                  flexShrink: 0
                                }}
                              >
                                <Zap size={13} /> Score
                              </Link>
                            ) : hasStream ? (
                              <Link
                                href={`/matches/${f.uuid || f.id}`}
                                style={{
                                  height: '40px',
                                  padding: '0 10px',
                                  borderRadius: '8px',
                                  border: '1px solid #0284c7',
                                  color: '#0284c7',
                                  fontWeight: 800,
                                  fontSize: '12px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  textDecoration: 'none',
                                  flexShrink: 0
                                }}
                              >
                                <Tv size={13} /> Watch
                              </Link>
                            ) : null}
                          </div>

                          {/* Line 4: time + court + solid inline result */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '12px', color: 'var(--text-muted, #475569)', minHeight: '18px' }}>
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {timeStr}{f.courtName ? ` • ${f.courtName}` : ''}
                            </span>
                            {f.resultSummary && (
                              <span style={{ fontWeight: 700, color: st.isAbandoned ? '#b45309' : '#047857', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {f.resultSummary}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
                {filteredFixtures.length > paginatedMobileFixtures.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((v) => v + 20)}
                    style={{
                      height: '44px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color, #cbd5e1)',
                      background: 'var(--bg-card-solid, #ffffff)',
                      color: 'var(--text-main, #0f172a)',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    Load more ({filteredFixtures.length - paginatedMobileFixtures.length} remaining)
                  </button>
                )}
              </div>

              {filteredFixtures.map((f) => {
                const cat = normalizeStageCategory(f.category);
                const catStyle = CATEGORY_STYLES[cat] || CATEGORY_STYLES.League;
                const st = getFixtureStatus(f);
                const isLive = st.isLive;
                const isCompleted = st.isCompleted;
                const isActionLoading = actionLoadingMatchId === (f.id || f.uuid || f.internalId);

                return (
                  <div
                    key={f.id || f.uuid || f.internalId}
                    className="fixtures-desktop-card"
                    style={{
                      background: isLive
                        ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, var(--bg-card, rgba(30, 41, 59, 0.75)) 100%)'
                        : 'var(--bg-card, rgba(30, 41, 59, 0.7))',
                      borderRadius: '16px',
                      border: isLive
                        ? '1px solid rgba(239, 68, 68, 0.45)'
                        : '1px solid var(--border-color, rgba(255, 255, 255, 0.08))',
                      borderLeft: isLive
                        ? '5px solid #ef4444'
                        : isCompleted
                          ? '5px solid #10b981'
                          : '5px solid #38bdf8',
                      padding: '1.25rem 1.5rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '1.25rem',
                      boxShadow: isLive ? '0 8px 24px -4px rgba(239, 68, 68, 0.2)' : 'none',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {/* Left: Metadata & Teams */}
                    <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                      {/* Badges Bar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                        {/* Category Badge */}
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 10px',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          background: catStyle.bg,
                          color: catStyle.text,
                          border: `1px solid ${catStyle.border}`
                        }}>
                          {cat}
                        </span>

                        {/* Match Number */}
                        <span style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: '6px',
                          background: 'rgba(255,255,255,0.06)',
                          color: 'var(--text-muted, #94a3b8)'
                        }}>
                          Match #{f.matchNumber}
                        </span>

                        {/* Status */}
                        {isLive ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            padding: '3px 10px',
                            borderRadius: '20px',
                            background: 'rgba(239, 68, 68, 0.2)',
                            color: '#ef4444',
                            border: '1px solid rgba(239, 68, 68, 0.55)',
                            boxShadow: '0 0 12px rgba(239, 68, 68, 0.25)'
                          }}>
                            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 6px #ef4444' }} />
                            LIVE NOW
                          </span>
                        ) : isCompleted ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            padding: '3px 10px',
                            borderRadius: '20px',
                            background: 'rgba(16, 185, 129, 0.15)',
                            color: '#34d399',
                            border: '1px solid rgba(16, 185, 129, 0.35)'
                          }}>
                            <CheckCircle size={12} /> COMPLETED
                          </span>
                        ) : (
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            padding: '3px 10px',
                            borderRadius: '20px',
                            background: 'rgba(56, 189, 248, 0.12)',
                            color: '#38bdf8',
                            border: '1px solid rgba(56, 189, 248, 0.3)'
                          }}>
                            SCHEDULED
                          </span>
                        )}

                        {/* Standings inclusion indicator */}
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          color: f.countsInStandings ? '#10b981' : 'var(--text-muted, #64748b)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}>
                          {f.countsInStandings ? '• Standings: Included' : '• Standings: Excluded'}
                        </span>
                      </div>

                      {/* Team Matchup Title */}
                      <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text-heading, #fff)', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <span style={{ color: 'var(--text-heading, #fff)' }}>{f.teamA?.name || f.teamAName || 'TBD (Seed / Winner)'}</span>
                        <span style={{
                          color: '#10b981',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '6px',
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          fontSize: '0.75rem',
                          fontWeight: 800
                        }}>
                          VS
                        </span>
                        <span style={{ color: 'var(--text-heading, #fff)' }}>{f.teamB?.name || f.teamBName || 'TBD (Seed / Winner)'}</span>
                      </div>

                      {/* Schedule & Location */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--text-muted, #94a3b8)' }}>
                        {(f.date || f.match_date) && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <Calendar size={14} style={{ color: '#38bdf8' }} /> {formatFriendlyDate(f.date || f.match_date)}
                          </span>
                        )}
                        {(f.startTime || f.start_time) && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <Clock size={14} style={{ color: '#fbbf24' }} /> {formatFriendlyTime(f.startTime || f.start_time)} {(f.endTime || f.end_time) ? `- ${formatFriendlyTime(f.endTime || f.end_time)}` : ''}
                          </span>
                        )}
                        {(f.courtName || f.venueName) && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <MapPin size={14} style={{ color: '#34d399' }} /> {f.courtName || f.venueName}
                          </span>
                        )}
                        {f.groupName && f.groupName !== 'null' && (
                          <span style={{ padding: '2px 8px', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.06)', fontWeight: 600 }}>
                            {f.groupName}
                          </span>
                        )}
                      </div>

                      {/* Result or Live Summary */}
                      {(f.resultSummary || (f.liveScoreSummary && f.liveScoreSummary !== 'Yet to Start')) && (
                        <div style={{
                          marginTop: '0.5rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          padding: '0.3rem 0.75rem',
                          borderRadius: '8px',
                          background: isLive ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                          border: isLive ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                          fontSize: '0.88rem',
                          color: isLive ? '#f87171' : '#34d399',
                          fontWeight: 800
                        }}>
                          {f.resultSummary ? `🏆 Result: ${f.resultSummary}` : `⚡ Live Score: ${f.liveScoreSummary}`}
                        </div>
                      )}
                    </div>

                    {/* Right: Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                      {/* Quick 1-click GO LIVE button when not LIVE */}
                      {canManage && !isLive && (
                        <button
                          type="button"
                          disabled={isActionLoading}
                          onClick={() => handleQuickSetStatus(f, 'LIVE')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            padding: '0.52rem 1.05rem',
                            borderRadius: '10px',
                            border: 'none',
                            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                            color: '#ffffff',
                            fontWeight: 800,
                            fontSize: '0.84rem',
                            cursor: 'pointer',
                            boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
                            transition: 'all 0.15s ease'
                          }}
                          title="Set match to LIVE on displays and scoring immediately"
                        >
                          {isActionLoading ? (
                            <>
                              <RefreshCw size={14} className="animate-spin" /> Starting...
                            </>
                          ) : (
                            <>
                              <Radio size={14} /> 🔴 Go Live
                            </>
                          )}
                        </button>
                      )}

                      {/* Quick action to Mark Completed when LIVE */}
                      {canManage && isLive && (
                        <button
                          type="button"
                          disabled={isActionLoading}
                          onClick={() => handleQuickSetStatus(f, 'COMPLETED')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            padding: '0.52rem 0.95rem',
                            borderRadius: '10px',
                            border: '1px solid rgba(16, 185, 129, 0.5)',
                            background: 'rgba(16, 185, 129, 0.18)',
                            color: '#34d399',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            cursor: 'pointer'
                          }}
                          title="Conclude match and mark as Completed"
                        >
                          {isActionLoading ? (
                            <RefreshCw size={14} className="animate-spin" />
                          ) : (
                            <>
                              <Check size={14} /> End Match
                            </>
                          )}
                        </button>
                      )}

                      {/* Abandon Match at 0-0 (Tournament Creator / Superadmin only) */}
                      {canManage && f.status !== 'COMPLETED' && f.status !== 'ABANDONED' && f.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          disabled={isActionLoading}
                          onClick={() => handleAbandonMatch(f)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.52rem 0.9rem',
                            borderRadius: '10px',
                            border: '1px solid rgba(245, 158, 11, 0.45)',
                            background: 'rgba(245, 158, 11, 0.14)',
                            color: '#d97706',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            cursor: 'pointer'
                          }}
                          title="Abandon match at 0 - 0 when no longer needed"
                        >
                          Abandon (0-0)
                        </button>
                      )}

                      {/* Score View Button */}
                      <Link
                        href={`/matches/${f.uuid || f.id}`}
                        className="btn btn-outline btn-sm"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          padding: '0.52rem 0.9rem',
                          borderRadius: '10px',
                          border: '1px solid rgba(56, 189, 248, 0.45)',
                          background: 'rgba(56, 189, 248, 0.14)',
                          color: '#0284c7',
                          fontWeight: 800,
                          textDecoration: 'none',
                          fontSize: '0.82rem'
                        }}
                        title="Open public live score view"
                      >
                        <Eye size={14} /> Score View
                      </Link>

                      {/* Live Scorer Button (Visible ONLY to authorized Scorer, Creator, or Admin) */}
                      {canUserScoreFixture(f) && (
                        <Link
                          href={isPickleball ? `/matches/${f.id || f.uuid}/pickleball-scorer` : `/matches/${f.id || f.uuid}/scorer`}
                          className="btn btn-primary btn-sm"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            background: isLive ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'rgba(16, 185, 129, 0.18)',
                            color: isLive ? '#ffffff' : '#34d399',
                            border: isLive ? 'none' : '1px solid rgba(16, 185, 129, 0.4)',
                            fontWeight: 800,
                            padding: '0.52rem 1rem',
                            borderRadius: '10px',
                            boxShadow: isLive ? '0 4px 14px rgba(16, 185, 129, 0.35)' : 'none',
                            textDecoration: 'none',
                            fontSize: '0.82rem'
                          }}
                        >
                          <Zap size={14} /> Live Scorer
                        </Link>
                      )}

                      {/* Feature 1: Share Match Fixture Button */}
                      <button
                        type="button"
                        onClick={() => handleShareClick(f)}
                        className="btn btn-outline btn-sm"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          padding: '0.52rem 0.85rem',
                          borderRadius: '10px',
                          border: copiedMatchId === (f.id || f.uuid) ? '1px solid #10b981' : '1px solid rgba(255, 255, 255, 0.16)',
                          background: copiedMatchId === (f.id || f.uuid) ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                          color: copiedMatchId === (f.id || f.uuid) ? '#34d399' : 'var(--text-secondary, #cbd5e1)',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          transition: 'all 0.18s ease'
                        }}
                        title="Share public match score link"
                      >
                        {copiedMatchId === (f.id || f.uuid) ? (
                          <>
                            <Check size={14} style={{ color: '#34d399' }} />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Share2 size={14} />
                            <span>Share</span>
                          </>
                        )}
                      </button>

                      {/* Organizer Actions */}
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEditFixture(f)}
                            className="btn btn-outline btn-sm"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              padding: '0.5rem 0.8rem',
                              borderRadius: '10px',
                              fontWeight: 700,
                              fontSize: '0.82rem'
                            }}
                            title="Edit / Reschedule Fixture"
                          >
                            <Edit2 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingFixture(f)}
                            className="btn btn-outline btn-sm"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              color: '#f87171',
                              borderColor: 'rgba(239, 68, 68, 0.35)',
                              padding: '0.5rem 0.7rem',
                              borderRadius: '10px',
                              fontSize: '0.82rem'
                            }}
                            title="Delete Fixture"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* ── CREATE / EDIT FIXTURE MODAL ── */}
      {showFixtureModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          zIndex: 9999
        }}>
          <div style={{
            background: 'var(--bg-modal, var(--bg-card, #1e293b))',
            border: '1px solid var(--border-color, rgba(255, 255, 255, 0.12))',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '560px',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: 'var(--shadow-elevated, 0 20px 45px rgba(0,0,0,0.5))',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Calendar size={22} style={{ color: '#10b981' }} />
                <h4 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: 'var(--text-heading, #ffffff)' }}>
                  {editingFixture ? `Edit Match #${editingFixture.matchNumber}` : 'Create Tournament Fixture'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowFixtureModal(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted, #94a3b8)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleFixtureFormSubmit} spellCheck={false} style={{ padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              {/* Conflict Warning Alert */}
              {conflictWarning && (
                <div style={{
                  padding: '1rem',
                  borderRadius: '12px',
                  background: 'rgba(245, 158, 11, 0.12)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: '#fbbf24',
                  fontSize: '0.85rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                    <AlertTriangle size={18} />
                    <span>Scheduling Conflict Detected!</span>
                  </div>
                  <ul style={{ margin: '0 0 0.75rem 0', paddingLeft: '1.2rem', lineHeight: 1.5 }}>
                    {conflictWarning.conflicts.map((c, idx) => (
                      <li key={idx}>{c.message}</li>
                    ))}
                  </ul>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={fixtureForm.allowConflictOverride}
                      onChange={(e) => setFixtureForm(prev => ({ ...prev, allowConflictOverride: e.target.checked }))}
                    />
                    <span>Override warning and schedule anyway</span>
                  </label>
                </div>
              )}

              {/* 1. Category Selector */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.45rem', color: 'var(--text-heading, #ffffff)' }}>
                  Fixture Category *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: '0.5rem' }}>
                  {['League', 'Knockout', 'Quarter-Final', 'Semi-Final', 'Final'].map((cat) => {
                    const isSelected = fixtureForm.category === cat;
                    const style = CATEGORY_STYLES[cat];
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setFixtureForm(prev => ({
                            ...prev,
                            category: cat,
                            countsInStandings: cat === 'League'
                          }));
                        }}
                        style={{
                          padding: '0.55rem 0.35rem',
                          borderRadius: '8px',
                          border: isSelected ? `2px solid ${style.text}` : '1px solid var(--border-color, rgba(255, 255, 255, 0.1))',
                          background: isSelected ? style.bg : 'var(--bg-elevated, rgba(255, 255, 255, 0.05))',
                          color: isSelected ? style.text : 'var(--text-muted, #94a3b8)',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1b. Match Status Selector (SCHEDULED / LIVE / COMPLETED) */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.45rem', color: 'var(--text-heading, #ffffff)' }}>
                  Match Status *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
                  {[
                    { key: 'SCHEDULED', label: '📅 Scheduled', bg: 'rgba(56, 189, 248, 0.15)', text: '#38bdf8', border: '#38bdf8' },
                    { key: 'LIVE', label: '🔴 Live Now', bg: 'rgba(239, 68, 68, 0.2)', text: '#ef4444', border: '#ef4444' },
                    { key: 'COMPLETED', label: '✅ Completed', bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981', border: '#10b981' }
                  ].map((st) => {
                    const isSelected = fixtureForm.status === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setFixtureForm(prev => ({ ...prev, status: st.key }))}
                        style={{
                          padding: '0.65rem 0.5rem',
                          borderRadius: '10px',
                          border: isSelected ? `2px solid ${st.border}` : '1px solid var(--border-color, rgba(255, 255, 255, 0.12))',
                          background: isSelected ? st.bg : 'var(--bg-elevated, rgba(255, 255, 255, 0.04))',
                          color: isSelected ? st.text : 'var(--text-muted, #94a3b8)',
                          fontWeight: isSelected ? 800 : 600,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          boxShadow: isSelected ? `0 0 12px ${st.border}33` : 'none',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem'
                        }}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
                {fixtureForm.status === 'LIVE' && (
                  <div style={{ marginTop: '0.45rem', fontSize: '0.78rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Info size={13} /> Setting to LIVE activates Smart TV broadcast mode and scoring displays.
                  </div>
                )}
              </div>

              {/* 2. Team A vs Team B */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-heading, #ffffff)' }}>
                    Team A
                  </label>
                  <select
                    value={fixtureForm.teamAId}
                    onChange={(e) => setFixtureForm(prev => ({ ...prev, teamAId: e.target.value }))}
                    className="form-control"
                    spellCheck={false}
                    style={{
                      width: '100%',
                      backgroundColor: 'var(--bg-input, rgba(15, 23, 42, 0.8))',
                      border: '1px solid var(--border-color, rgba(255, 255, 255, 0.15))',
                      color: 'var(--text-heading, #ffffff)',
                      borderRadius: '8px',
                      padding: '0.65rem 2.5rem 0.65rem 0.75rem',
                      fontSize: '0.86rem',
                      fontFamily: 'inherit'
                    }}
                  >
                    <option value="">-- Select Team A / TBD --</option>
                    {internalTeams.map(t => {
                      const teamVal = t.internalId || t.team_id || t.id;
                      return (
                        <option key={t.internalId || t.team_id || t.id || t.uuid} value={teamVal}>
                          {t.name || t.teamName}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-heading, #ffffff)' }}>
                    Team B
                  </label>
                  <select
                    value={fixtureForm.teamBId}
                    onChange={(e) => setFixtureForm(prev => ({ ...prev, teamBId: e.target.value }))}
                    className="form-control"
                    spellCheck={false}
                    style={{
                      width: '100%',
                      backgroundColor: 'var(--bg-input, rgba(15, 23, 42, 0.8))',
                      border: '1px solid var(--border-color, rgba(255, 255, 255, 0.15))',
                      color: 'var(--text-heading, #ffffff)',
                      borderRadius: '8px',
                      padding: '0.65rem 2.5rem 0.65rem 0.75rem',
                      fontSize: '0.86rem',
                      fontFamily: 'inherit'
                    }}
                  >
                    <option value="">-- Select Team B / TBD --</option>
                    {internalTeams.map(t => {
                      const teamVal = t.internalId || t.team_id || t.id;
                      return (
                        <option key={t.internalId || t.team_id || t.id || t.uuid} value={teamVal}>
                          {t.name || t.teamName}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* First Serve Selection (Court Sides & Preview - Pickleball/Racket only) */}
              {isPickleball && (
              <div style={{
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: 'var(--bg-elevated, rgba(255, 255, 255, 0.04))',
                border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem'
              }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-heading, #ffffff)' }}>
                  First Serve (Required) *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    background: fixtureForm.startingServingTeam === 'teamA' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                    border: fixtureForm.startingServingTeam === 'teamA' ? '1.5px solid #10b981' : '1px solid rgba(255, 255, 255, 0.1)',
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: fixtureForm.startingServingTeam === 'teamA' ? '#10b981' : '#cbd5e1'
                  }}>
                    <input
                      type="radio"
                      name="startingServingTeam"
                      value="teamA"
                      checked={fixtureForm.startingServingTeam !== 'teamB'}
                      onChange={() => setFixtureForm(prev => ({ ...prev, startingServingTeam: 'teamA' }))}
                      style={{ accentColor: '#10b981' }}
                    />
                    <span>Left side: {selectedTeamAName || 'Team A'}</span>
                  </label>

                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    background: fixtureForm.startingServingTeam === 'teamB' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                    border: fixtureForm.startingServingTeam === 'teamB' ? '1.5px solid #3b82f6' : '1px solid rgba(255, 255, 255, 0.1)',
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: fixtureForm.startingServingTeam === 'teamB' ? '#3b82f6' : '#cbd5e1'
                  }}>
                    <input
                      type="radio"
                      name="startingServingTeam"
                      value="teamB"
                      checked={fixtureForm.startingServingTeam === 'teamB'}
                      onChange={() => setFixtureForm(prev => ({ ...prev, startingServingTeam: 'teamB' }))}
                      style={{ accentColor: '#3b82f6' }}
                    />
                    <span>Right side: {selectedTeamBName || 'Team B'}</span>
                  </label>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #94a3b8)', fontWeight: 600 }}>
                  👉 First server: <strong>{fixtureForm.startingServingTeam === 'teamB' ? (selectedTeamBName || 'Right side') : (selectedTeamAName || 'Left side')}</strong> from the right court ({fixtureForm.startingServingTeam === 'teamB' ? 'top-right' : 'bottom-left'})
                </div>
              </div>
              )}

              {/* Pickleball Playing / Rotation Rule */}
              {isPickleball && (
                <div style={{
                  padding: '0.9rem',
                  background: 'rgba(255, 255, 255, 0.02)',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-heading, #ffffff)' }}>
                      Pickleball Playing / Rotation Rule
                    </label>
                    <span style={{
                      fontSize: '0.72rem',
                      color: fixtureForm.rotationRule === 'BADMINTON' ? '#38bdf8' : '#10b981',
                      background: fixtureForm.rotationRule === 'BADMINTON' ? 'rgba(56, 189, 248, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: 700
                    }}>
                      {fixtureForm.rotationRule === 'BADMINTON' ? '🏸 Badminton Style' : '🏆 Official Pickleball (Default)'}
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                    <label style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '8px',
                      background: (fixtureForm.rotationRule !== 'BADMINTON') ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                      border: (fixtureForm.rotationRule !== 'BADMINTON') ? '1.5px solid #10b981' : '1px solid rgba(255, 255, 255, 0.1)',
                      cursor: 'pointer',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: (fixtureForm.rotationRule !== 'BADMINTON') ? '#10b981' : '#cbd5e1'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="radio"
                          name="fixtureRotationRule"
                          value="OFFICIAL"
                          checked={fixtureForm.rotationRule !== 'BADMINTON'}
                          onChange={() => setFixtureForm(prev => ({ ...prev, rotationRule: 'OFFICIAL' }))}
                          style={{ accentColor: '#10b981' }}
                        />
                        <span>🏆 Official USA Pickleball (Default)</span>
                      </div>
                      <span style={{ fontSize: '0.72rem', fontWeight: 400, color: '#94a3b8', paddingLeft: '1.4rem' }}>
                        Side-Out with Server 1 &amp; Server 2 (0-0-2 start). Partners swap only on point won while serving.
                      </span>
                    </label>

                    <label style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '8px',
                      background: fixtureForm.rotationRule === 'BADMINTON' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                      border: fixtureForm.rotationRule === 'BADMINTON' ? '1.5px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.1)',
                      cursor: 'pointer',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: fixtureForm.rotationRule === 'BADMINTON' ? '#38bdf8' : '#cbd5e1'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="radio"
                          name="fixtureRotationRule"
                          value="BADMINTON"
                          checked={fixtureForm.rotationRule === 'BADMINTON'}
                          onChange={() => setFixtureForm(prev => ({ ...prev, rotationRule: 'BADMINTON' }))}
                          style={{ accentColor: '#38bdf8' }}
                        />
                        <span>🏸 Badminton Style (BWF Doubles)</span>
                      </div>
                      <span style={{ fontSize: '0.72rem', fontWeight: 400, color: '#94a3b8', paddingLeft: '1.4rem' }}>
                        Rally scoring. On turnover: NO player swap. Server determined by score parity (Even=Right, Odd=Left).
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* 3. Date & Times */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-heading, #ffffff)' }}>
                    Match Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={fixtureForm.matchDate}
                    onChange={(e) => setFixtureForm(prev => ({ ...prev, matchDate: e.target.value }))}
                    className="form-control"
                    style={{
                      width: '100%',
                      background: 'var(--bg-input, rgba(15, 23, 42, 0.8))',
                      border: '1px solid var(--border-color, rgba(255, 255, 255, 0.15))',
                      color: 'var(--text-heading, #ffffff)',
                      borderRadius: '8px',
                      padding: '0.6rem 0.75rem',
                      fontSize: '0.86rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-heading, #ffffff)' }}>
                    Start Time *
                  </label>
                  <input
                    type="time"
                    step="1"
                    required
                    value={fixtureForm.startTime}
                    onChange={(e) => setFixtureForm(prev => ({ ...prev, startTime: e.target.value }))}
                    className="form-control"
                    style={{
                      width: '100%',
                      background: 'var(--bg-input, rgba(15, 23, 42, 0.8))',
                      border: '1px solid var(--border-color, rgba(255, 255, 255, 0.15))',
                      color: 'var(--text-heading, #ffffff)',
                      borderRadius: '8px',
                      padding: '0.6rem 0.75rem',
                      fontSize: '0.86rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-heading, #ffffff)' }}>
                    End Time *
                  </label>
                  <input
                    type="time"
                    step="1"
                    required
                    value={fixtureForm.endTime}
                    onChange={(e) => setFixtureForm(prev => ({ ...prev, endTime: e.target.value }))}
                    className="form-control"
                    style={{
                      width: '100%',
                      background: 'var(--bg-input, rgba(15, 23, 42, 0.8))',
                      border: '1px solid var(--border-color, rgba(255, 255, 255, 0.15))',
                      color: 'var(--text-heading, #ffffff)',
                      borderRadius: '8px',
                      padding: '0.6rem 0.75rem',
                      fontSize: '0.86rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>
              </div>

              {/* 4. Court / Venue */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-heading, #ffffff)' }}>
                  Court / Turf
                </label>
                <select
                  value={fixtureForm.courtId}
                  onChange={(e) => {
                    const cId = e.target.value;
                    const found = courts.find(c => String(c.id) === String(cId));
                    setFixtureForm(prev => ({ ...prev, courtId: cId, courtName: found ? found.name : '' }));
                  }}
                  className="form-control"
                  spellCheck={false}
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--bg-input, rgba(15, 23, 42, 0.8))',
                    border: '1px solid var(--border-color, rgba(255, 255, 255, 0.15))',
                    color: 'var(--text-heading, #ffffff)',
                    borderRadius: '8px',
                    padding: '0.65rem 2.5rem 0.65rem 0.75rem',
                    fontSize: '0.86rem',
                    fontFamily: 'inherit'
                  }}
                >
                  <option value="">-- Default / Center Court --</option>
                  {courts.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* 5. Counts in Standings Checkbox */}
              <div style={{
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: 'var(--bg-elevated, rgba(255, 255, 255, 0.04))',
                border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem'
              }}>
                <input
                  type="checkbox"
                  id="countsInStandingsCheck"
                  checked={fixtureForm.countsInStandings}
                  onChange={(e) => setFixtureForm(prev => ({ ...prev, countsInStandings: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#10b981', cursor: 'pointer' }}
                />
                <label htmlFor="countsInStandingsCheck" style={{ fontSize: '0.85rem', color: 'var(--text-heading, #ffffff)', cursor: 'pointer' }}>
                  <strong>Count match toward League Standings Table</strong> (Standard for League fixtures; excluded for Knockouts)
                </label>
              </div>

              {/* Modal Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowFixtureModal(false)}
                  className="btn btn-outline"
                  style={{ padding: '0.6rem 1.35rem', borderRadius: '10px', fontWeight: 600 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="btn btn-primary"
                  style={{ padding: '0.6rem 1.6rem', background: '#10b981', border: 'none', fontWeight: 800, borderRadius: '10px', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)' }}
                >
                  {formSubmitting ? 'Saving...' : editingFixture ? 'Update Fixture' : 'Create Fixture'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── AUTO-LEAGUE MODAL ── */}
      {showAutoLeagueModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          zIndex: 9999
        }}>
          <div style={{
            background: 'var(--bg-modal, var(--bg-card))',
            border: '1px solid var(--border-color)',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '480px',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-elevated)'
          }}>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: 'var(--text-heading)' }}>
              Auto-Generate League Fixtures
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Generates round-robin pairings for all approved tournament teams across groups. All matches will be categorized as &quot;League&quot; and counted toward the standings table.
            </p>

            <form onSubmit={handleAutoLeagueSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  value={autoLeagueForm.startDate}
                  onChange={(e) => setAutoLeagueForm(prev => ({ ...prev, startDate: e.target.value }))}
                  className="form-control"
                  style={{ width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', borderRadius: '8px', padding: '0.55rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Daily Start Time
                </label>
                <input
                  type="time"
                  step="1"
                  required
                  value={autoLeagueForm.dailyStartTime}
                  onChange={(e) => setAutoLeagueForm(prev => ({ ...prev, dailyStartTime: e.target.value }))}
                  className="form-control"
                  style={{ width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', borderRadius: '8px', padding: '0.55rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowAutoLeagueModal(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={autoLeagueSubmitting} className="btn btn-primary" style={{ background: '#10b981', border: 'none', fontWeight: 700 }}>
                  {autoLeagueSubmitting ? 'Generating...' : 'Generate League Fixtures'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── AUTO-KNOCKOUT MODAL ── */}
      {showAutoKnockoutModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          zIndex: 9999
        }}>
          <div style={{
            background: 'var(--bg-modal, var(--bg-card))',
            border: '1px solid var(--border-color)',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '480px',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-elevated)'
          }}>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: 'var(--text-heading)' }}>
              Generate Knockout Bracket
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Creates Quarter-Finals, Semi-Finals, and Final matches with automated bracket advancement (winners of Quarter-Finals advance to Semi-Finals; winners of Semi-Finals advance to Final).
            </p>

            <form onSubmit={handleAutoKnockoutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem'
              }}>
                <input
                  type="checkbox"
                  id="seedStandingsCheck"
                  checked={autoKnockoutForm.seedFromStandings}
                  onChange={(e) => setAutoKnockoutForm(prev => ({ ...prev, seedFromStandings: e.target.checked }))}
                />
                <label htmlFor="seedStandingsCheck" style={{ fontSize: '0.85rem', color: 'var(--text-main)', cursor: 'pointer' }}>
                  <strong>Seed from Points Table standings</strong> (Rank 1 vs 8, 2 vs 7, etc.)
                </label>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                  Playoff Start Date
                </label>
                <input
                  type="date"
                  required
                  value={autoKnockoutForm.startDate}
                  onChange={(e) => setAutoKnockoutForm(prev => ({ ...prev, startDate: e.target.value }))}
                  className="form-control"
                  style={{ width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', borderRadius: '8px', padding: '0.55rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowAutoKnockoutModal(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={autoKnockoutSubmitting} className="btn btn-primary" style={{ background: '#10b981', border: 'none', fontWeight: 700 }}>
                  {autoKnockoutSubmitting ? 'Generating...' : 'Create Knockout Bracket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRM MODAL ── */}
      {deletingFixture && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          zIndex: 9999
        }}>
          <div style={{
            background: 'var(--bg-modal, var(--bg-card))',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '440px',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-elevated)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#ef4444', marginBottom: '0.75rem' }}>
              <Trash2 size={24} />
              <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Delete Match #{deletingFixture.matchNumber}?</h4>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
              Are you sure you want to delete this fixture ({deletingFixture.teamA?.name || 'Team A'} vs {deletingFixture.teamB?.name || 'Team B'})? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" onClick={() => setDeletingFixture(null)} className="btn btn-outline">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteFixtureSubmit}
                disabled={deleteSubmitting}
                className="btn btn-danger"
                style={{ background: '#ef4444', borderColor: '#ef4444', fontWeight: 700 }}
              >
                {deleteSubmitting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Filter Bottom Sheet */}
      {showFilterSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter fixtures"
          onClick={() => setShowFilterSheet(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(2, 6, 23, 0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '520px', maxHeight: '85vh', overflowY: 'auto', background: 'var(--bg-card-solid, #ffffff)', borderTopLeftRadius: '18px', borderTopRightRadius: '18px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: '16px', color: 'var(--text-main, #0f172a)' }}>Filter &amp; Sort Fixtures</span>
              <button type="button" aria-label="Close filters" onClick={() => setShowFilterSheet(false)} style={{ width: '40px', height: '40px', border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '6px' }}>Stage</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {['ALL', 'League', 'Knockout', 'Quarter-Final', 'Semi-Final', 'Final'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setCategoryFilter(st)}
                    style={{
                      height: '36px',
                      padding: '0 12px',
                      borderRadius: '9999px',
                      border: categoryFilter === st ? 'none' : '1px solid var(--border-color, #cbd5e1)',
                      background: categoryFilter === st ? '#059669' : 'transparent',
                      color: categoryFilter === st ? '#ffffff' : 'var(--text-main, #0f172a)',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    {st === 'ALL' ? `All (${categoryCounts.ALL})` : `${st} (${categoryCounts[st] || 0})`}
                  </button>
                ))}
              </div>
            </div>

            {fixtureStats.groups.length > 0 && (
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '4px' }}>Group</div>
                <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} style={{ width: '100%', height: '42px', borderRadius: '8px', border: '1px solid #cbd5e1', padding: '0 10px', background: '#ffffff', color: '#0f172a' }}>
                  <option value="ALL">All Groups</option>
                  {fixtureStats.groups.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            )}

            {fixtureStats.courts.length > 0 && (
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '4px' }}>Court</div>
                <select value={courtFilter} onChange={(e) => setCourtFilter(e.target.value)} style={{ width: '100%', height: '42px', borderRadius: '8px', border: '1px solid #cbd5e1', padding: '0 10px', background: '#ffffff', color: '#0f172a' }}>
                  <option value="ALL">All Courts</option>
                  {fixtureStats.courts.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '4px' }}>From Date</div>
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} style={{ width: '100%', height: '42px', borderRadius: '8px', border: '1px solid #cbd5e1', padding: '0 8px', background: '#ffffff', color: '#0f172a' }} />
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '4px' }}>To Date</div>
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} style={{ width: '100%', height: '42px', borderRadius: '8px', border: '1px solid #cbd5e1', padding: '0 8px', background: '#ffffff', color: '#0f172a' }} />
              </div>
            </div>

            <div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '4px' }}>Sort By</div>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ width: '100%', height: '42px', borderRadius: '8px', border: '1px solid #cbd5e1', padding: '0 10px', background: '#ffffff', color: '#0f172a' }}>
                <option value="default">Default (Live → Upcoming → Completed)</option>
                <option value="earliest">Earliest First</option>
                <option value="latest">Latest First</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => { clearAllFilters(); setShowFilterSheet(false); }}
                style={{ flex: 1, height: '44px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: 700, cursor: 'pointer' }}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                style={{ flex: 2, height: '44px', borderRadius: '10px', border: 'none', background: '#059669', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}
              >
                Apply ({filteredFixtures.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile "+ Add" Bottom Sheet */}
      {showAddSheet && canManage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add fixtures"
          onClick={() => setShowAddSheet(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(2, 6, 23, 0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '520px', background: 'var(--bg-card-solid, #ffffff)', borderTopLeftRadius: '18px', borderTopRightRadius: '18px', padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-main, #0f172a)' }}>Schedule Fixtures</span>
              <button type="button" onClick={() => setShowAddSheet(false)} style={{ width: '40px', height: '40px', border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <button type="button" onClick={() => { setShowAddSheet(false); handleOpenCreateFixture(); }} style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: 'none', background: '#059669', color: '#ffffff', fontWeight: 800, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <Plus size={16} /> Create Fixture
            </button>
            <button type="button" onClick={() => { setShowAddSheet(false); setShowAutoLeagueModal(true); }} style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'transparent', color: 'var(--text-main, #0f172a)', fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <Layers size={16} /> Auto League
            </button>
            <button type="button" onClick={() => { setShowAddSheet(false); setShowAutoKnockoutModal(true); }} style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'transparent', color: 'var(--text-main, #0f172a)', fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <Trophy size={16} /> Generate Bracket
            </button>
          </div>
        </div>
      )}

      {/* Mobile Match Overflow ("⋯") Bottom Sheet */}
      {overflowFixture && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Match actions"
          onClick={() => setOverflowFixture(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(2, 6, 23, 0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '520px', background: 'var(--bg-card-solid, #ffffff)', borderTopLeftRadius: '18px', borderTopRightRadius: '18px', padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-main, #0f172a)' }}>Match #{overflowFixture.matchNumber} Actions</span>
              <button type="button" onClick={() => setOverflowFixture(null)} style={{ width: '40px', height: '40px', border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <button type="button" onClick={() => { const f = overflowFixture; setOverflowFixture(null); handleShareClick(f); }} style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'transparent', color: 'var(--text-main, #0f172a)', fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <Share2 size={16} /> Share Match Link
            </button>
            {canManage && (
              <>
                <button type="button" onClick={() => { const f = overflowFixture; setOverflowFixture(null); handleOpenEditFixture(f); }} style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border-color, #cbd5e1)', background: 'transparent', color: 'var(--text-main, #0f172a)', fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <Edit2 size={16} /> Edit / Reschedule
                </button>
                {getFixtureStatus(overflowFixture).isLive && (
                  <button type="button" onClick={() => { const f = overflowFixture; setOverflowFixture(null); setConfirmAction({ type: 'end', fixture: f }); }} style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid #059669', background: 'rgba(5, 150, 105, 0.1)', color: '#059669', fontWeight: 800, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <CheckCircle size={16} /> End Match
                  </button>
                )}
                {!getFixtureStatus(overflowFixture).isCompleted && (
                  <button type="button" onClick={() => { const f = overflowFixture; setOverflowFixture(null); setConfirmAction({ type: 'abandon', fixture: f }); }} style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d97706', background: 'rgba(217, 119, 6, 0.1)', color: '#b45309', fontWeight: 800, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <AlertTriangle size={16} /> Abandon (0-0)
                  </button>
                )}
                <button type="button" onClick={() => { const f = overflowFixture; setOverflowFixture(null); setDeletingFixture(f); }} style={{ minHeight: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid rgba(239, 68, 68, 0.4)', background: 'rgba(239, 68, 68, 0.08)', color: '#dc2626', fontWeight: 800, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <Trash2 size={16} /> Delete Fixture
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Sheet for End / Abandon */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmAction(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 1350, background: 'rgba(2, 6, 23, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '400px', background: 'var(--bg-card-solid, #ffffff)', borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
              {confirmAction.type === 'end' ? `End Match #${confirmAction.fixture.matchNumber}?` : `Abandon Match #${confirmAction.fixture.matchNumber} (0-0)?`}
            </h4>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted, #475569)' }}>
              {confirmAction.type === 'end'
                ? 'This will mark the match as Completed and finalize its result.'
                : 'This will mark the match as Abandoned at 0 - 0.'}
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setConfirmAction(null)} style={{ height: '40px', padding: '0 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: 700, cursor: 'pointer' }}>
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmAction;
                  setConfirmAction(null);
                  if (target.type === 'end') {
                    await handleSetMatchStatus(target.fixture, 'COMPLETED');
                  } else {
                    await handleAbandonMatch(target.fixture);
                  }
                }}
                style={{ height: '40px', padding: '0 14px', borderRadius: '8px', border: 'none', background: confirmAction.type === 'end' ? '#059669' : '#d97706', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Visualizer Card for Bracket View
 */
function BracketMatchCard({ match, isFinal = false, isPickleball = false, canScore = false }) {
  const cat = match.category || 'Knockout';
  const catStyle = CATEGORY_STYLES[cat] || CATEGORY_STYLES.Knockout;
  const isLive = match.status === 'LIVE';
  const isCompleted = match.status === 'COMPLETED';

  return (
    <div style={{
      background: isFinal ? 'linear-gradient(135deg, rgba(234, 179, 8, 0.12), rgba(16, 185, 129, 0.12))' : 'var(--bg-card)',
      border: isFinal ? '2px solid rgba(234, 179, 8, 0.4)' : isLive ? '1px solid #ef4444' : '1px solid var(--border-color)',
      borderRadius: '12px',
      padding: '0.9rem 1rem',
      boxShadow: isFinal ? '0 10px 25px -5px rgba(234, 179, 8, 0.2)' : 'none',
      position: 'relative'
    }}>
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', fontSize: '0.72rem' }}>
        <span style={{ fontWeight: 800, color: catStyle.text }}>
          {cat} • M#{match.match_number || match.matchNumber}
        </span>
        <span style={{
          fontWeight: 800,
          color: isLive ? '#ef4444' : isCompleted ? '#34d399' : '#94a3b8'
        }}>
          {match.status}
        </span>
      </div>

      {/* Team A Slot */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.35rem 0.5rem',
        borderRadius: '6px',
        background: match.winner_team_id && match.winner_team_id === match.team_a_id ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.03)',
        marginBottom: '0.3rem'
      }}>
        <span style={{
          fontWeight: match.winner_team_id && match.winner_team_id === match.team_a_id ? 800 : 600,
          color: match.winner_team_id && match.winner_team_id === match.team_a_id ? '#34d399' : '#fff',
          fontSize: '0.85rem'
        }}>
          {match.team_a_name || 'TBD (Winner)'}
        </span>
        {match.winner_team_id && match.winner_team_id === match.team_a_id && (
          <span style={{ fontSize: '0.65rem', padding: '1px 5px', borderRadius: '4px', background: '#10b981', color: '#fff', fontWeight: 800 }}>WINNER</span>
        )}
      </div>

      {/* Team B Slot */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.35rem 0.5rem',
        borderRadius: '6px',
        background: match.winner_team_id && match.winner_team_id === match.team_b_id ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.03)'
      }}>
        <span style={{
          fontWeight: match.winner_team_id && match.winner_team_id === match.team_b_id ? 800 : 600,
          color: match.winner_team_id && match.winner_team_id === match.team_b_id ? '#34d399' : '#fff',
          fontSize: '0.85rem'
        }}>
          {match.team_b_name || 'TBD (Winner)'}
        </span>
        {match.winner_team_id && match.winner_team_id === match.team_b_id && (
          <span style={{ fontSize: '0.65rem', padding: '1px 5px', borderRadius: '4px', background: '#10b981', color: '#fff', fontWeight: 800 }}>WINNER</span>
        )}
      </div>

      {/* Footer Scorer / Match Link */}
      <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
          {match.match_date ? `${match.match_date} ${match.start_time || ''}` : 'Scheduled'}
        </span>
        {canScore ? (
          <Link
            href={isPickleball ? `/matches/${match.uuid || match.id}/pickleball-scorer` : `/matches/${match.uuid || match.id}/scorer`}
            style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 700, textDecoration: 'none' }}
          >
            Open Scorer &rarr;
          </Link>
        ) : (
          <Link
            href={`/matches/${match.uuid || match.id}/live`}
            style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 700, textDecoration: 'none' }}
          >
            View Match &rarr;
          </Link>
        )}
      </div>
    </div>
  );
}
