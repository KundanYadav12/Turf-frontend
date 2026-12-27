/**
 * Shared Tournament Fixtures helper for Web (Next.js) and Mobile (React Native).
 * Single source of truth for stage normalization, fixture status, score formatting,
 * filter counts, sorting, and date grouping.
 */

const DEFAULT_STALE_LIVE_HOURS = 6;

function normalizeStageCategory(rawCategory) {
  const raw = String(rawCategory || '').trim().toUpperCase().replace(/[\s_]+/g, '-');
  if (!raw || raw === 'LEAGUE' || raw === 'GROUP' || raw === 'ROUND-ROBIN') return 'League';
  if (raw === 'KNOCKOUT' || raw === 'PLAYOFF' || raw === 'PLAYOFFS') return 'Knockout';
  if (raw === 'QUARTER-FINAL' || raw === 'QUARTERFINAL' || raw === 'QF') return 'Quarter-Final';
  if (raw === 'SEMI-FINAL' || raw === 'SEMIFINAL' || raw === 'SF') return 'Semi-Final';
  if (raw === 'FINAL' || raw === 'FINALS') return 'Final';
  return 'League';
}

function getFixtureStartTimestamp(match) {
  if (!match) return Number.MAX_SAFE_INTEGER;
  const dateStr = match.date ? String(match.date).slice(0, 10) : '';
  const timeStr = match.startTime ? String(match.startTime).slice(0, 8) : '00:00:00';
  if (dateStr) {
    const dt = new Date(`${dateStr}T${timeStr}`);
    if (!isNaN(dt.getTime())) return dt.getTime();
  }
  if (match.date) {
    const d = new Date(match.date);
    if (!isNaN(d.getTime())) return d.getTime();
  }
  return Number.MAX_SAFE_INTEGER;
}

function getLastActivityTimestamp(match) {
  const candidates = [
    match?.lastActivityAt,
    match?.last_activity_at,
    match?.updatedAt,
    match?.updated_at,
    match?.scoredAt,
    match?.scored_at
  ];
  for (const c of candidates) {
    if (c) {
      const d = new Date(c);
      if (!isNaN(d.getTime())) return d.getTime();
    }
  }
  const startTs = getFixtureStartTimestamp(match);
  return startTs === Number.MAX_SAFE_INTEGER ? null : startTs;
}

/**
 * Derive canonical fixture status from match data.
 * Priority:
 * 1. Abandoned -> ABANDONED
 * 2. Result exists (resultSummary) or status === 'COMPLETED' -> COMPLETED (always wins)
 * 3. status === 'LIVE' -> LIVE (or STALE_LIVE if inactive > staleThresholdHours)
 * 4. Otherwise -> UPCOMING
 */
function getFixtureStatus(match, options = {}) {
  const nowMs = options.now ? new Date(options.now).getTime() : Date.now();
  const staleThresholdHours = Number(options.staleThresholdHours || DEFAULT_STALE_LIVE_HOURS);
  const rawStatus = String(match?.status || 'SCHEDULED').trim().toUpperCase();
  const result = String(match?.resultSummary || match?.result_summary || '').trim();
  const lowerResult = result.toLowerCase();

  if (
    rawStatus === 'ABANDONED' ||
    rawStatus === 'CANCELLED' ||
    lowerResult.includes('abandoned') ||
    lowerResult.includes('cancelled')
  ) {
    return {
      key: 'ABANDONED',
      label: 'Abandoned',
      viewerLabel: 'Abandoned',
      isLive: false,
      isStale: false,
      isCompleted: true,
      isUpcoming: false,
      isAbandoned: true
    };
  }

  // Result always wins over LIVE flag
  if (result.length > 0 || rawStatus === 'COMPLETED' || rawStatus === 'FINISHED') {
    return {
      key: 'COMPLETED',
      label: 'Completed',
      viewerLabel: 'Completed',
      isLive: false,
      isStale: false,
      isCompleted: true,
      isUpcoming: false,
      isAbandoned: false
    };
  }

  if (rawStatus === 'LIVE' || rawStatus === 'IN_PROGRESS') {
    const lastTs = getLastActivityTimestamp(match);
    const staleMs = staleThresholdHours * 60 * 60 * 1000;
    const isStale = lastTs !== null && (nowMs - lastTs) > staleMs;
    if (isStale) {
      return {
        key: 'STALE_LIVE',
        label: 'Live (stale)',
        viewerLabel: 'Awaiting result',
        isLive: true,
        isStale: true,
        isCompleted: false,
        isUpcoming: false,
        isAbandoned: false
      };
    }
    return {
      key: 'LIVE',
      label: 'Live',
      viewerLabel: 'Live',
      isLive: true,
      isStale: false,
      isCompleted: false,
      isUpcoming: false,
      isAbandoned: false
    };
  }

  return {
    key: 'UPCOMING',
    label: 'Upcoming',
    viewerLabel: 'Upcoming',
    isLive: false,
    isStale: false,
    isCompleted: false,
    isUpcoming: true,
    isAbandoned: false
  };
}

function formatScoreSide(match, side) {
  const statusInfo = getFixtureStatus(match);
  if (statusInfo.isUpcoming) return '–';

  const isA = side === 'A';
  const sport = String(match?.sportSlug || match?.sport_slug || '').toLowerCase();

  if (sport === 'cricket') {
    const runs = isA
      ? (match?.teamAScore ?? match?.team_a_score)
      : (match?.teamBScore ?? match?.team_b_score);
    const wickets = isA
      ? (match?.teamAWickets ?? match?.team_a_wickets)
      : (match?.teamBWickets ?? match?.team_b_wickets);
    const overs = isA
      ? (match?.teamAOvers ?? match?.team_a_overs)
      : (match?.teamBOvers ?? match?.team_b_overs);

    if (runs === null || runs === undefined) return '–';
    if (wickets !== null && wickets !== undefined && overs !== null && overs !== undefined) {
      return `${runs}/${wickets} (${overs})`;
    }
    if (wickets !== null && wickets !== undefined) {
      return `${runs}/${wickets}`;
    }
    return String(runs);
  }

  const score = isA
    ? (match?.teamAScore ?? match?.team_a_score)
    : (match?.teamBScore ?? match?.team_b_score);
  if (score === null || score === undefined) return '–';
  return String(score);
}

function getWinnerSide(match) {
  const statusInfo = getFixtureStatus(match);
  if (!statusInfo.isCompleted || statusInfo.isAbandoned) return null;

  const result = String(match?.resultSummary || match?.result_summary || '').trim().toLowerCase();
  if (result.includes('tied') || result.includes('draw') || result.includes('no result')) return null;

  const nameA = String(match?.teamA?.name || match?.team_a_name || '').trim().toLowerCase();
  const nameB = String(match?.teamB?.name || match?.team_b_name || '').trim().toLowerCase();
  if (nameA && result.includes(nameA)) return 'A';
  if (nameB && result.includes(nameB)) return 'B';

  const scoreA = Number(match?.teamAScore ?? match?.team_a_score);
  const scoreB = Number(match?.teamBScore ?? match?.team_b_score);
  if (!isNaN(scoreA) && !isNaN(scoreB) && scoreA !== scoreB) {
    return scoreA > scoreB ? 'A' : 'B';
  }
  return null;
}

function computeFixtureCounts(fixtures = [], options = {}) {
  const counts = {
    all: fixtures.length,
    live: 0,
    staleLive: 0,
    upcoming: 0,
    completed: 0,
    abandoned: 0,
    byStage: {
      ALL: fixtures.length,
      League: 0,
      Knockout: 0,
      'Quarter-Final': 0,
      'Semi-Final': 0,
      Final: 0
    },
    groups: [],
    courts: []
  };

  const groupSet = new Set();
  const courtSet = new Set();

  for (const f of fixtures) {
    const st = getFixtureStatus(f, options);
    if (st.key === 'LIVE') counts.live++;
    else if (st.key === 'STALE_LIVE') {
      counts.live++;
      counts.staleLive++;
    } else if (st.key === 'UPCOMING') counts.upcoming++;
    else if (st.key === 'ABANDONED') {
      counts.completed++;
      counts.abandoned++;
    } else counts.completed++;

    const stage = normalizeStageCategory(f.category);
    if (counts.byStage[stage] !== undefined) counts.byStage[stage]++;
    if (stage === 'Quarter-Final' || stage === 'Semi-Final' || stage === 'Final') {
      // Also allow Knockout chip to reflect knockout rounds if needed? Keep exact stage count,
      // and include Knockout as sum if category is Knockout.
    }

    if (f.groupName) groupSet.add(String(f.groupName));
    if (f.courtName) courtSet.add(String(f.courtName));
  }

  counts.groups = Array.from(groupSet).sort();
  counts.courts = Array.from(courtSet).sort();
  return counts;
}

function sortFixtures(fixtures = [], sortBy = 'default', options = {}) {
  const list = [...fixtures];
  if (sortBy === 'earliest') {
    return list.sort((a, b) => getFixtureStartTimestamp(a) - getFixtureStartTimestamp(b) || (Number(a.matchNumber) - Number(b.matchNumber)));
  }
  if (sortBy === 'latest') {
    return list.sort((a, b) => getFixtureStartTimestamp(b) - getFixtureStartTimestamp(a) || (Number(b.matchNumber) - Number(a.matchNumber)));
  }

  // Default: Live first (0), Upcoming earliest first (1), Completed/Abandoned latest first (2)
  const rank = (m) => {
    const st = getFixtureStatus(m, options);
    if (st.isLive) return 0;
    if (st.isUpcoming) return 1;
    return 2;
  };

  return list.sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    const ta = getFixtureStartTimestamp(a);
    const tb = getFixtureStartTimestamp(b);
    if (ra === 1) {
      return ta - tb || (Number(a.matchNumber) - Number(b.matchNumber));
    }
    if (ra === 2) {
      return tb - ta || (Number(b.matchNumber) - Number(a.matchNumber));
    }
    return (Number(a.matchNumber) - Number(b.matchNumber));
  });
}

function formatDateKey(dateVal) {
  if (!dateVal) return 'TBD';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return 'TBD';
  return d.toISOString().slice(0, 10);
}

function formatDateHeaderLabel(dateKey) {
  if (!dateKey || dateKey === 'TBD') return 'Date TBD';
  const d = new Date(`${dateKey}T12:00:00Z`);
  if (isNaN(d.getTime())) return dateKey;
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  });
}

function groupFixturesByDate(fixtures = [], options = {}) {
  const todayKey = options.todayKey || new Date().toISOString().slice(0, 10);
  const map = new Map();

  for (const f of fixtures) {
    const key = formatDateKey(f.date);
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key).push(f);
  }

  return Array.from(map.entries()).map(([dateKey, items]) => ({
    dateKey,
    dateLabel: formatDateHeaderLabel(dateKey),
    isToday: dateKey === todayKey,
    count: items.length,
    fixtures: items
  }));
}

function formatTimeRange(startTime, endTime) {
  const fmt = (t) => {
    if (!t) return '';
    const parts = String(t).split(':');
    const h = parseInt(parts[0], 10);
    const m = parts[1] || '00';
    if (isNaN(h)) return String(t).slice(0, 5);
    return `${String(h).padStart(2, '0')}:${m}`;
  };
  const s = fmt(startTime);
  const e = fmt(endTime);
  if (s && e) return `${s}–${e}`;
  return s || 'Time TBD';
}

module.exports = {
  DEFAULT_STALE_LIVE_HOURS,
  normalizeStageCategory,
  getFixtureStatus,
  formatScoreSide,
  getWinnerSide,
  computeFixtureCounts,
  sortFixtures,
  groupFixturesByDate,
  formatTimeRange,
  formatDateKey,
  formatDateHeaderLabel
};

