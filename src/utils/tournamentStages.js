/**
 * Shared Tournament Stages, Validation, Progress & Standings Helper
 * Used across Backend, Web (Next.js), and Mobile (React Native / Expo).
 */

const STAGE_LABELS = {
  league: 'League',
  group: 'Group stage',
  round_of_16: 'Round of 16',
  quarter_final: 'Quarter final',
  semi_final: 'Semi final',
  third_place: 'Third place',
  final: 'Final'
};

const KNOCKOUT_STAGE_TYPES = new Set([
  'round_of_16',
  'quarter_final',
  'semi_final',
  'third_place',
  'final'
]);

const STAGE_TEMPLATES = {
  league_sf_final: {
    id: 'league_sf_final',
    label: 'League + Semi final + Final',
    build: (maxTeams = 8) => {
      const n = Math.max(4, Number(maxTeams) || 8);
      return [
        { type: 'league', teamsEntering: n, teamsAdvancing: 4, matchFormat: 1, seeding: 'rank' },
        { type: 'semi_final', teamsEntering: 4, teamsAdvancing: 2, matchFormat: 1, seeding: 'cross' },
        { type: 'final', teamsEntering: 2, teamsAdvancing: 1, matchFormat: 1, seeding: 'winners' }
      ];
    }
  },
  groups_qf_sf_final: {
    id: 'groups_qf_sf_final',
    label: 'Groups + Quarter final + Semi final + Final',
    build: (maxTeams = 16) => {
      const n = Math.max(8, Number(maxTeams) || 16);
      return [
        { type: 'group', teamsEntering: n, teamsAdvancing: 8, matchFormat: 1, seeding: 'snake' },
        { type: 'quarter_final', teamsEntering: 8, teamsAdvancing: 4, matchFormat: 1, seeding: 'cross' },
        { type: 'semi_final', teamsEntering: 4, teamsAdvancing: 2, matchFormat: 1, seeding: 'cross' },
        { type: 'final', teamsEntering: 2, teamsAdvancing: 1, matchFormat: 1, seeding: 'winners' }
      ];
    }
  },
  straight_knockout: {
    id: 'straight_knockout',
    label: 'Straight knockout',
    build: (maxTeams = 8) => {
      const n = Math.max(2, Number(maxTeams) || 8);
      const stages = [];
      if (n > 8) {
        stages.push({ type: 'round_of_16', teamsEntering: Math.min(n, 16), teamsAdvancing: 8, matchFormat: 1, seeding: 'bracket' });
      }
      if (n > 4) {
        stages.push({ type: 'quarter_final', teamsEntering: Math.min(n, 8), teamsAdvancing: 4, matchFormat: 1, seeding: 'bracket' });
      }
      if (n > 2) {
        stages.push({ type: 'semi_final', teamsEntering: Math.min(n, 4), teamsAdvancing: 2, matchFormat: 1, seeding: 'bracket' });
      }
      stages.push({ type: 'final', teamsEntering: 2, teamsAdvancing: 1, matchFormat: 1, seeding: 'winners' });
      return stages;
    }
  }
};

function getStageLabel(type) {
  return STAGE_LABELS[type] || String(type || 'Stage');
}

function isPowerOfTwo(n) {
  return Number.isInteger(n) && n >= 2 && (n & (n - 1)) === 0;
}

function nextPowerOfTwo(n) {
  let p = 2;
  while (p < n) p *= 2;
  return p;
}

/**
 * Backward-compatible default stage mapping for existing tournaments without saved stages.
 */
function getDefaultStagesForFormat(format, maxTeams = 16, numGroups = 2) {
  const fmt = String(format || 'LEAGUE').toUpperCase();
  const n = Math.max(2, Number(maxTeams) || 16);
  if (fmt === 'KNOCKOUT') {
    return STAGE_TEMPLATES.straight_knockout.build(n);
  }
  if (fmt === 'GROUP_KNOCKOUT' || fmt === 'LEAGUE_KNOCKOUT') {
    const advancing = n >= 8 ? 8 : Math.min(4, Math.max(2, numGroups * 2));
    const list = [{ type: 'group', teamsEntering: n, teamsAdvancing: advancing, matchFormat: 1, seeding: 'snake' }];
    if (advancing >= 8) {
      list.push({ type: 'quarter_final', teamsEntering: 8, teamsAdvancing: 4, matchFormat: 1, seeding: 'cross' });
    }
    if (advancing >= 4) {
      list.push({ type: 'semi_final', teamsEntering: 4, teamsAdvancing: 2, matchFormat: 1, seeding: 'cross' });
    }
    list.push({ type: 'final', teamsEntering: 2, teamsAdvancing: 1, matchFormat: 1, seeding: 'winners' });
    return list;
  }
  // LEAGUE
  if (n >= 4) {
    return STAGE_TEMPLATES.league_sf_final.build(n);
  }
  return [{ type: 'league', teamsEntering: n, teamsAdvancing: 1, matchFormat: 1, seeding: 'rank' }];
}

function formatStageSummary(stages = [], maxTeams = null) {
  if (!Array.isArray(stages) || stages.length === 0) return '';
  const lead = maxTeams ? `${maxTeams} teams → ` : '';
  return (
    lead +
    stages
      .map((s) => `${getStageLabel(s.type)} (${s.teamsEntering})`)
      .join(' → ')
  );
}

/**
 * Validates an ordered stage list against tournament capacity and group count.
 */
function validateStages(stages = [], { maxTeams = 16, numGroups = 2 } = {}) {
  const errors = [];
  if (!Array.isArray(stages) || stages.length === 0) {
    errors.push('Add at least one stage.');
    return { valid: false, errors };
  }

  const cap = Number(maxTeams) || 16;
  if (Number(stages[0].teamsEntering) > cap) {
    errors.push(
      `First stage (${getStageLabel(stages[0].type)}) cannot have more teams (${stages[0].teamsEntering}) than Maximum teams (${cap}).`
    );
  }

  for (let i = 0; i < stages.length; i++) {
    const st = stages[i];
    const label = getStageLabel(st.type);
    const entering = Number(st.teamsEntering);
    const advancing = Number(st.teamsAdvancing);

    if (st.type === 'final') {
      if (entering !== 2) {
        errors.push('Final stage must have exactly 2 teams.');
      }
      continue;
    }

    if (st.type === 'third_place') {
      if (entering !== 2) {
        errors.push('Third place match must have 2 teams.');
      }
      continue;
    }

    if (KNOCKOUT_STAGE_TYPES.has(st.type)) {
      if (!isPowerOfTwo(entering) || entering > 16) {
        const targetPow = nextPowerOfTwo(Math.max(2, entering));
        const byes = targetPow - entering;
        errors.push(
          `${label} requires 2, 4, 8 or 16 teams (got ${entering}; ${byes} bye${byes === 1 ? '' : 's'} would be needed).`
        );
      }
    }

    if (advancing >= entering) {
      errors.push(`${label}: advancing teams (${advancing}) must be fewer than entering teams (${entering}).`);
    }

    // Find next non-third_place stage to verify entering count continuity
    const nextMain = stages.slice(i + 1).find((n) => n.type !== 'third_place');
    if (nextMain && advancing !== Number(nextMain.teamsEntering)) {
      errors.push(
        `${label} advances ${advancing} teams, which must equal ${getStageLabel(nextMain.type)} entering count (${nextMain.teamsEntering}).`
      );
    }

    if (st.type === 'group' && Number(numGroups) > 1 && nextMain) {
      if (advancing % Number(numGroups) !== 0) {
        errors.push(
          `Group stage: advancing teams (${advancing}) must divide evenly across ${numGroups} groups.`
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

function matchCategoryToStageType(match) {
  const cat = String(match?.category || match?.roundName || match?.stage || '').toLowerCase();
  if (cat.includes('third') || cat.includes('bronze') || cat.includes('3rd')) return 'third_place';
  if (cat.includes('final') && !cat.includes('semi') && !cat.includes('quarter')) return 'final';
  if (cat.includes('semi')) return 'semi_final';
  if (cat.includes('quarter')) return 'quarter_final';
  if (cat.includes('16') || cat.includes('r16')) return 'round_of_16';
  if (cat.includes('group')) return 'group';
  return 'league';
}

function extractMatchScores(match) {
  let rawA = match?.teamAScore ?? match?.team_a_score ?? match?.scoreA ?? match?.runsA ?? match?.score?.teamA;
  let rawB = match?.teamBScore ?? match?.team_b_score ?? match?.scoreB ?? match?.runsB ?? match?.score?.teamB;
  if ((rawA === undefined || rawA === null) && (rawB === undefined || rawB === null) && match?.liveScoreSummary) {
    const pair = String(match.liveScoreSummary).match(/(\d+)\s*[-:]\s*(\d+)/);
    if (pair) {
      rawA = parseInt(pair[1], 10);
      rawB = parseInt(pair[2], 10);
    }
  }
  return {
    sA: Number(rawA ?? 0),
    sB: Number(rawB ?? 0)
  };
}

function resolveTeamKey(obj) {
  if (!obj) return '';
  if (typeof obj === 'number' || typeof obj === 'string') return String(obj).trim();
  const numId = obj.internalId ?? obj.internalTeamId ?? obj.teamId;
  if (numId !== undefined && numId !== null && numId !== '') return String(numId);
  if (obj.id !== undefined && obj.id !== null && obj.id !== '') return String(obj.id);
  return String(obj.teamName || obj.name || '').trim().toLowerCase();
}

function resolveMatchWinnerAndLoser(match) {
  const status = String(match?.status || '').toUpperCase();
  const tA = match?.teamA || { id: match?.teamAId || match?.team_a_id, internalId: match?.teamAInternalId, name: match?.teamAName || 'Team A' };
  const tB = match?.teamB || { id: match?.teamBId || match?.team_b_id, internalId: match?.teamBInternalId, name: match?.teamBName || 'Team B' };

  if (status !== 'COMPLETED' && status !== 'FINISHED') {
    return { finished: false, isDraw: false, winner: null, loser: null };
  }

  const winId = match?.winnerId || match?.winner_id || match?.winner?.id;
  if (winId) {
    if (tA && (String(winId) === String(tA.id) || (tA.internalId && String(winId) === String(tA.internalId)))) {
      return { finished: true, isDraw: false, winner: tA, loser: tB };
    }
    if (tB && (String(winId) === String(tB.id) || (tB.internalId && String(winId) === String(tB.internalId)))) {
      return { finished: true, isDraw: false, winner: tB, loser: tA };
    }
  }

  const { sA, sB } = extractMatchScores(match);
  if (sA > sB) return { finished: true, isDraw: false, winner: tA, loser: tB };
  if (sB > sA) return { finished: true, isDraw: false, winner: tB, loser: tA };
  return { finished: true, isDraw: true, winner: null, loser: null };
}

/**
 * Groups knockout matches by team pairing (handles Best-of-N / multi-match ties)
 * and resolves the overall winner and loser for each tie.
 */
function resolveStageTies(matches = [], options = {}) {
  const { forceComplete = false } = options;
  const ties = new Map();
  for (const m of matches) {
    const status = String(m?.status || '').toUpperCase();
    if (status === 'CANCELLED' || status === 'ABANDONED') continue;
    const tA = m?.teamA || { id: m?.teamAId || m?.team_a_id, internalId: m?.teamAInternalId, name: m?.teamAName || 'Team A' };
    const tB = m?.teamB || { id: m?.teamBId || m?.team_b_id, internalId: m?.teamBInternalId, name: m?.teamBName || 'Team B' };
    const kA = resolveTeamKey(tA);
    const kB = resolveTeamKey(tB);
    if (!kA || !kB) continue;
    const pairKey = kA < kB ? `${kA}::${kB}` : `${kB}::${kA}`;
    if (!ties.has(pairKey)) {
      ties.set(pairKey, {
        teams: new Map([
          [kA, { team: tA, wins: 0, pts: 0 }],
          [kB, { team: tB, wins: 0, pts: 0 }]
        ]),
        finishedCount: 0,
        pendingCount: 0,
        totalCount: 0
      });
    }
    const tie = ties.get(pairKey);
    tie.totalCount += 1;
    if (status === 'COMPLETED' || status === 'FINISHED') {
      tie.finishedCount += 1;
      const { sA, sB } = extractMatchScores(m);
      if (tie.teams.has(kA)) tie.teams.get(kA).pts += sA;
      if (tie.teams.has(kB)) tie.teams.get(kB).pts += sB;
      const res = resolveMatchWinnerAndLoser(m);
      if (res.winner) {
        const wKey = resolveTeamKey(res.winner);
        if (tie.teams.has(wKey)) tie.teams.get(wKey).wins += 1;
      }
    } else {
      tie.pendingCount += 1;
    }
  }

  const results = [];
  for (const tie of ties.values()) {
    const arr = Array.from(tie.teams.values()).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.pts - a.pts;
    });
    const clinched = arr[0].wins > tie.totalCount / 2;
    const finished = tie.finishedCount > 0 && (tie.pendingCount === 0 || clinched || forceComplete);
    const isDraw = finished && arr[0].wins === arr[1].wins && arr[0].pts === arr[1].pts;
    results.push({
      finished,
      isDraw,
      winner: finished && !isDraw ? arr[0].team : null,
      loser: finished && !isDraw ? arr[1].team : null
    });
  }
  return results;
}

/**
 * Computes full tournament progress, stage statuses, podium, final standings,
 * team badges, and per-team journeys from real tournament/stage/fixture data.
 */
function computeTournamentProgress({ tournament = {}, stages = null, teams = [], fixtures = [], standings = [] } = {}) {
  const effectiveStages =
    Array.isArray(stages) && stages.length > 0
      ? stages
      : Array.isArray(tournament?.stages) && tournament.stages.length > 0
      ? tournament.stages
      : getDefaultStagesForFormat(
          tournament?.format,
          tournament?.maxTeams || teams.length || 16,
          tournament?.numGroups || 2
        );

  // Flatten standings if grouped
  let flatStandings = [];
  if (Array.isArray(standings)) {
    flatStandings = standings;
  } else if (standings && (standings.groups || standings.standings)) {
    const map = standings.groups || standings.standings || {};
    flatStandings = Object.keys(map)
      .sort()
      .flatMap((g) => (Array.isArray(map[g]) ? map[g].map((r) => ({ ...r, groupName: g })) : []));
  }

  // Ensure any knockout stage present in fixtures is included even if tournament format was LEAGUE
  const STAGE_ORDER = ['league', 'group', 'round_of_16', 'quarter_final', 'semi_final', 'third_place', 'final'];
  const stageBuckets = new Map();
  for (const st of effectiveStages) {
    stageBuckets.set(st.type, []);
  }
  const extraStages = [];
  for (const m of fixtures) {
    let type = matchCategoryToStageType(m);
    if (!stageBuckets.has(type)) {
      if (type === 'group' && stageBuckets.has('league')) type = 'league';
      else if (type === 'league' && stageBuckets.has('group')) type = 'group';
      else if (KNOCKOUT_STAGE_TYPES.has(type)) {
        stageBuckets.set(type, []);
        extraStages.push({ type, teamsEntering: 0, teamsAdvancing: 0, matchFormat: 'bo1', seeding: 'standard' });
      } else if (stageBuckets.size > 0) {
        type = effectiveStages[0].type;
      }
    }
    if (stageBuckets.has(type)) {
      stageBuckets.get(type).push(m);
    }
  }
  const allStages = [...effectiveStages, ...extraStages].sort(
    (a, b) => STAGE_ORDER.indexOf(a.type) - STAGE_ORDER.indexOf(b.type)
  );

  const stageProgress = allStages.map((st, idx) => {
    const list = stageBuckets.get(st.type) || [];
    const total = list.length;
    const completed = list.filter((m) => ['COMPLETED', 'FINISHED'].includes(String(m.status || '').toUpperCase())).length;
    const live = list.filter((m) => String(m.status || '').toUpperCase() === 'LIVE').length;
    let state = 'upcoming';
    if (total > 0 && completed === total) {
      state = 'completed';
    } else if (live > 0 || completed > 0) {
      state = 'in_progress';
    }
    return {
      ...st,
      index: idx,
      label: getStageLabel(st.type),
      matches: list,
      totalMatches: total,
      completedMatches: completed,
      liveMatches: live,
      state
    };
  });

  const tournamentDone = String(tournament?.status || '').toUpperCase() === 'COMPLETED' ||
    (stageProgress.length > 0 && stageProgress[stageProgress.length - 1].state === 'completed');

  const activeStage =
    stageProgress.find((s) => s.state === 'in_progress') ||
    stageProgress.find((s) => s.state === 'upcoming') ||
    stageProgress[stageProgress.length - 1];

  let bannerText = 'Not started';
  let overallStatus = 'NOT_STARTED';
  if (tournamentDone) {
    bannerText = 'Completed';
    overallStatus = 'COMPLETED';
  } else if (fixtures.some((m) => ['LIVE', 'COMPLETED', 'FINISHED'].includes(String(m.status || '').toUpperCase()))) {
    overallStatus = 'IN_PROGRESS';
    bannerText = activeStage ? `${activeStage.label} in progress` : 'In progress';
  }

  // Derive podium from Final & Third-place / Semi-final ties (supports multi-match ties)
  let champion = tournament?.winner || null;
  let runnerUp = tournament?.runnerUp || null;
  let thirdPlace = [];

  const finalStage = stageProgress.find((s) => s.type === 'final');
  if (finalStage && finalStage.matches.length > 0) {
    const finalTies = resolveStageTies(finalStage.matches);
    const res = finalTies[0];
    if (res && res.finished && !res.isDraw) {
      champion = champion || res.winner;
      runnerUp = runnerUp || res.loser;
    }
  }

  const champKey = champion ? resolveTeamKey(champion) : '';
  const runnerKey = runnerUp ? resolveTeamKey(runnerUp) : '';

  const thirdStage = stageProgress.find((s) => s.type === 'third_place');
  if (thirdStage && thirdStage.matches.length > 0) {
    const thirdTies = resolveStageTies(thirdStage.matches);
    const res = thirdTies[0];
    if (res && res.finished && res.winner) thirdPlace = [res.winner];
  } else {
    const sfStage = stageProgress.find((s) => s.type === 'semi_final');
    if (sfStage) {
      const seenThird = new Set();
      thirdPlace = resolveStageTies(sfStage.matches)
        .map((t) => t.loser)
        .filter((loser) => {
          if (!loser) return false;
          const k = resolveTeamKey(loser);
          if (!k || k === champKey || k === runnerKey || seenThird.has(k)) return false;
          seenThird.add(k);
          return true;
        });
    }
  }

  // Build team status & eliminated stage map keyed consistently by internalId / id
  const teamStatusMap = new Map();
  const teamJourneyMap = new Map();
  const getStageRankTier = (badge, stageReached) => {
    const b = String(badge || '').toLowerCase();
    const s = String(stageReached || '').toLowerCase();
    if (b === 'champion') return 0;
    if (b === 'runner-up') return 1;
    if (b === 'third place' || b === 'semi-finalist' || s.includes('semi')) return 2;
    if (b === 'quarter-finalist' || s.includes('quarter')) return 3;
    if (b.includes('16') || s.includes('16')) return 4;
    if (b === 'qualified') return 5;
    return 6;
  };
  const setTeamStatus = (teamObj, info) => {
    const k = resolveTeamKey(teamObj);
    if (k) teamStatusMap.set(k, info);
    if (teamObj?.id && String(teamObj.id) !== k) teamStatusMap.set(String(teamObj.id), info);
    if (teamObj?.internalId && String(teamObj.internalId) !== k) teamStatusMap.set(String(teamObj.internalId), info);
    if (teamObj?.internalTeamId && String(teamObj.internalTeamId) !== k) teamStatusMap.set(String(teamObj.internalTeamId), info);
  };
  const getTeamStatus = (teamObj) => {
    if (!teamObj) return null;
    const keys = [
      resolveTeamKey(teamObj),
      teamObj.internalId != null ? String(teamObj.internalId) : null,
      teamObj.internalTeamId != null ? String(teamObj.internalTeamId) : null,
      teamObj.teamId != null ? String(teamObj.teamId) : null,
      teamObj.id != null ? String(teamObj.id) : null
    ].filter(Boolean);
    for (const k of keys) {
      if (teamStatusMap.has(k)) return teamStatusMap.get(k);
    }
    return null;
  };
  const pushTeamJourney = (teamObj, entry) => {
    const k = resolveTeamKey(teamObj);
    if (!k) return;
    if (!teamJourneyMap.has(k)) teamJourneyMap.set(k, []);
    teamJourneyMap.get(k).push(entry);
    if (teamObj?.id && String(teamObj.id) !== k) teamJourneyMap.set(String(teamObj.id), teamJourneyMap.get(k));
  };

  for (const t of teams) {
    const k = resolveTeamKey(t);
    if (String(t.status || '').toUpperCase() === 'WITHDRAWN') {
      setTeamStatus(t, { badge: 'Withdrawn', tone: 'muted', stageReached: 'Withdrawn' });
    } else {
      setTeamStatus(t, { badge: 'Awaiting match', tone: 'neutral', stageReached: 'League / Group stage' });
    }
    if (k && !teamJourneyMap.has(k)) teamJourneyMap.set(k, []);
    if (t.id && !teamJourneyMap.has(String(t.id))) teamJourneyMap.set(String(t.id), teamJourneyMap.get(k) || []);
  }

  // Mark qualified teams from standings before overlaying knockout stages
  for (const row of flatStandings) {
    if (row.isQualified) {
      const cur = getTeamStatus(row);
      if (cur?.badge !== 'Withdrawn') {
        setTeamStatus(row, { badge: 'Qualified', tone: 'qualified', stageReached: 'Qualified for Playoffs' });
      }
    }
  }

  for (const st of stageProgress) {
    for (const m of st.matches) {
      const tAObj = m.teamA || { id: m.teamAId || m.team_a_id, internalId: m.teamAInternalId, name: m.teamAName || 'Team A' };
      const tBObj = m.teamB || { id: m.teamBId || m.team_b_id, internalId: m.teamBInternalId, name: m.teamBName || 'Team B' };
      const aKey = resolveTeamKey(tAObj);
      const bKey = resolveTeamKey(tBObj);
      const mStatus = String(m.status || '').toUpperCase();
      const res = resolveMatchWinnerAndLoser(m);

      // Tag knockout stage participation even before the match finishes
      if (KNOCKOUT_STAGE_TYPES.has(st.type) && mStatus !== 'ABANDONED' && mStatus !== 'CANCELLED') {
        const stageTag =
          st.type === 'final'
            ? { badge: 'Finalist', tone: 'gold', stageReached: 'Final' }
            : st.type === 'semi_final'
            ? { badge: 'Semi-finalist', tone: 'bronze', stageReached: 'Semi final' }
            : st.type === 'quarter_final'
            ? { badge: 'Quarter-finalist', tone: 'blue', stageReached: 'Quarter final' }
            : { badge: st.label, tone: 'neutral', stageReached: st.label };
        if (aKey && getTeamStatus(tAObj)?.badge !== 'Withdrawn') setTeamStatus(tAObj, stageTag);
        if (bKey && getTeamStatus(tBObj)?.badge !== 'Withdrawn') setTeamStatus(tBObj, stageTag);
      }

      if (mStatus === 'LIVE') {
        if (aKey) setTeamStatus(tAObj, { badge: 'Playing now', tone: 'live', stageReached: st.label });
        if (bKey) setTeamStatus(tBObj, { badge: 'Playing now', tone: 'live', stageReached: st.label });
      }

      if (res.finished) {
        const { sA, sB } = extractMatchScores(m);
        const isWalkover = Boolean(m.isWalkover || String(m.resultType || '').toUpperCase() === 'WALKOVER');
        if (aKey) {
          const won = res.winner && resolveTeamKey(res.winner) === aKey;
          pushTeamJourney(tAObj, {
            stage: st.label,
            outcome: res.isDraw ? 'Draw' : won ? (isWalkover ? 'Won (W/O)' : 'Won') : (isWalkover ? 'Lost (W/O)' : 'Lost'),
            score: `${sA}–${sB}`,
            opponent: tBObj.name || 'Opponent'
          });
        }
        if (bKey) {
          const won = res.winner && resolveTeamKey(res.winner) === bKey;
          pushTeamJourney(tBObj, {
            stage: st.label,
            outcome: res.isDraw ? 'Draw' : won ? (isWalkover ? 'Won (W/O)' : 'Won') : (isWalkover ? 'Lost (W/O)' : 'Lost'),
            score: `${sB}–${sA}`,
            opponent: tAObj.name || 'Opponent'
          });
        }

        // Only mark tie-level losers as eliminated after all sub-matches are tallied
      }
    }
    if (KNOCKOUT_STAGE_TYPES.has(st.type) && st.matches.length > 0) {
      const stageTies = resolveStageTies(st.matches);
      for (const tieRes of stageTies) {
        if (tieRes.finished && tieRes.loser) {
          const loserStatus = getTeamStatus(tieRes.loser);
          if (loserStatus?.badge !== 'Withdrawn') {
            setTeamStatus(tieRes.loser, {
              badge: `Eliminated in ${st.label}`,
              tone: 'eliminated',
              stageReached: `Lost in ${st.label}`
            });
          }
        }
      }
    }
  }

  // Mark podium & qualified teams (thirdPlace never overwrites champion or runnerUp)
  for (const tp of thirdPlace) {
    const tpKey = resolveTeamKey(tp);
    if (tp && tpKey !== champKey && tpKey !== runnerKey) {
      setTeamStatus(tp, { badge: 'Third place', tone: 'bronze', stageReached: 'Lost in Semi final' });
    }
  }
  if (runnerUp) {
    setTeamStatus(runnerUp, { badge: 'Runner-up', tone: 'silver', stageReached: 'Runner-up' });
  }
  if (champion) {
    setTeamStatus(champion, { badge: 'Champion', tone: 'gold', stageReached: 'Champion' });
  }

  // Build ranked standings list from #1 Champion -> #2 Runner-up -> #3-4 Semi-finalists -> #5-8 QF -> League points
  const rankedStandings = [...flatStandings]
    .map((r) => {
      const stInfo = getTeamStatus(r);
      const rawGroup = String(r.groupName || '').trim();
      const cleanGroup = rawGroup ? (rawGroup.toLowerCase().startsWith('group') ? rawGroup : `Group ${rawGroup}`) : 'League stage';
      return {
        ...r,
        teamId: r.internalTeamId || r.teamId || r.id,
        teamName: r.teamName || r.name,
        stageReached: stInfo?.stageReached || cleanGroup,
        statusInfo: stInfo,
        _tier: getStageRankTier(stInfo?.badge, stInfo?.stageReached)
      };
    })
    .sort((a, b) => {
      if (a._tier !== b._tier) return a._tier - b._tier;
      const ptsDiff = Number(b.points ?? 0) - Number(a.points ?? 0);
      if (ptsDiff !== 0) return ptsDiff;
      const diffDelta = Number(b.pointDifference ?? b.netRunRate ?? 0) - Number(a.pointDifference ?? a.netRunRate ?? 0);
      if (diffDelta !== 0) return diffDelta;
      const pfDelta = Number(b.pointsScored ?? b.pointsFor ?? 0) - Number(a.pointsScored ?? a.pointsFor ?? 0);
      if (pfDelta !== 0) return pfDelta;
      return Number(b.won ?? 0) - Number(a.won ?? 0);
    })
    .map((item, idx) => ({ ...item, position: idx + 1 }));

  return {
    stages: stageProgress,
    overallStatus,
    bannerText,
    podium: { champion, runnerUp, thirdPlace },
    flatStandings,
    rankedStandings,
    teamStatusMap,
    teamJourneyMap
  };
}

/**
 * Date conversion helpers: DD-MM-YYYY (UI) <-> YYYY-MM-DD (API)
 */
function isoToDisplayDate(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function displayDateToIso(ddmmyyyy) {
  if (!ddmmyyyy || typeof ddmmyyyy !== 'string') return '';
  const clean = ddmmyyyy.trim();
  const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return clean;
  const dmy = clean.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!dmy) return '';
  return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
}

export {
  STAGE_LABELS,
  STAGE_TEMPLATES,
  getStageLabel,
  getDefaultStagesForFormat,
  formatStageSummary,
  validateStages,
  computeTournamentProgress,
  isoToDisplayDate,
  displayDateToIso
};
