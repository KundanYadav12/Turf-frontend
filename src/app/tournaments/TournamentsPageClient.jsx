'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from '../../lib/routerCompat';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import {
  setTournamentsLoading,
  setTournamentsFeed
} from '../../features/tournament/tournamentSlice';
import { Trophy, Calendar, MapPin, Users, Radio, Search, Monitor, ArrowRight, PlusCircle, Eye, X, Loader2, Pencil } from 'lucide-react';
import CreateTournamentModal from '../../components/tournament/CreateTournamentModal';
import { socket } from '../../services/socket';

const formatTournamentDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
};

export default function TournamentsPageClient({ initialTournaments = [], initialPagination = {} }) {
  const dispatch = useDispatch();
  const { tournamentsById, allTournamentIds, feedPagination, loading } = useSelector((state) => state.tournament);
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTournament, setEditingTournament] = useState(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Synchronous refs to prevent stale closures and duplicate fetches
  const loadingRef = useRef(loading);
  loadingRef.current = loading;

  const nextCursorRef = useRef(feedPagination?.nextCursor);
  nextCursorRef.current = feedPagination?.nextCursor;

  const hasMoreRef = useRef(feedPagination?.hasMore);
  hasMoreRef.current = feedPagination?.hasMore;

  const isFetchingRef = useRef(false);
  const searchRequestIdRef = useRef(0);
  const debounceTimerRef = useRef(null);
  const isInitialMountRef = useRef(true);
  const sentinelRef = useRef(null);

  const [localUser, setLocalUser] = useState(null);

  // Initialize Redux store with initial server data once on mount
  useEffect(() => {
    setIsMounted(true);
    if (!user && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('turf_user') || localStorage.getItem('user');
        if (raw) setLocalUser(JSON.parse(raw));
      } catch {}
    }
    if (initialTournaments.length > 0 && allTournamentIds.length === 0 && !isInitialized) {
      dispatch(setTournamentsFeed({
        items: initialTournaments,
        pagination: initialPagination,
        isAppend: false
      }));
    }
    setIsInitialized(true);
  }, [user]);

  const effectiveUser = user || localUser;
  const effectiveAuth = isAuthenticated || Boolean(effectiveUser);
  const userRole = String(effectiveUser?.role || '').toUpperCase();
  const isSuperAdmin = Boolean(isMounted && (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN'));

  const canCreateTournament = Boolean(
    effectiveAuth &&
    (!effectiveUser?.role || ['ADMIN', 'SUPER_ADMIN', 'VENUE_OWNER', 'PLAYER', 'USER'].includes(String(effectiveUser.role).toUpperCase()))
  );

  // Core fetch function supporting cursors (for lazy loading) and filter overrides
  const fetchTournaments = useCallback(async (cursor = null, isAppend = false, customParams = null) => {
    if (isFetchingRef.current && isAppend) return;
    isFetchingRef.current = true;

    const currentReqId = ++searchRequestIdRef.current;
    dispatch(setTournamentsLoading(true));

    try {
      const activeSearch = customParams?.search !== undefined ? customParams.search : search;
      const activeCity = customParams?.city !== undefined ? customParams.city : cityFilter;
      const activeSport = customParams?.sportSlug !== undefined ? customParams.sportSlug : sportFilter;

      const params = { limit: 12 };
      if (cursor) params.cursor = cursor;
      if (activeCity) params.city = activeCity;
      if (activeSport) params.sportSlug = activeSport;
      if (activeSearch && activeSearch.trim()) params.search = activeSearch.trim();

      const res = await axios.get('/api/tournaments', { params });

      // Stale request check: if user typed something newer, discard this response
      if (currentReqId !== searchRequestIdRef.current) {
        return;
      }

      if (res.data && res.data.success) {
        dispatch(setTournamentsFeed({
          items: res.data.data || [],
          pagination: res.data.pagination || { hasMore: false, nextCursor: null },
          isAppend
        }));
      }
    } catch (err) {
      if (currentReqId === searchRequestIdRef.current) {
        console.error('Failed to load tournaments feed:', err);
      }
    } finally {
      isFetchingRef.current = false;
      if (currentReqId === searchRequestIdRef.current) {
        dispatch(setTournamentsLoading(false));
      }
    }
  }, [cityFilter, sportFilter, search, dispatch]);

  // Debounced auto-search & auto-filter effect when user types or changes dropdowns
  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      fetchTournaments(null, false, { search, city: cityFilter, sportSlug: sportFilter });
    }, 350);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [search, cityFilter, sportFilter, fetchTournaments]);

  // Immediate manual search trigger (Enter key or Filter button)
  const handleManualSearch = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    fetchTournaments(null, false, { search, city: cityFilter, sportSlug: sportFilter });
  };

  // Clear search input handler
  const handleClearSearch = () => {
    setSearch('');
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    fetchTournaments(null, false, { search: '', city: cityFilter, sportSlug: sportFilter });
  };

  // Real-time sync when a tournament is deleted on Web or Mobile
  useEffect(() => {
    const handleDeleted = () => {
      fetchTournaments(null, false, { search, city: cityFilter, sportSlug: sportFilter });
    };
    socket.on('tournament:deleted', handleDeleted);
    return () => {
      socket.off('tournament:deleted', handleDeleted);
    };
  }, [search, cityFilter, sportFilter]);

  // IntersectionObserver for seamless infinite scrolling / lazy loading
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (
          entry.isIntersecting &&
          !loadingRef.current &&
          !isFetchingRef.current &&
          hasMoreRef.current &&
          nextCursorRef.current
        ) {
          fetchTournaments(nextCursorRef.current, true);
        }
      },
      {
        root: null,
        rootMargin: '250px',
        threshold: 0.1
      }
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [feedPagination?.hasMore, feedPagination?.nextCursor, fetchTournaments]);

  // Derive tournament list:
  // Once initialized, Redux is the single authoritative source of truth.
  // Before client hydration, fallback to initial SSR data.
  const tournaments = isInitialized
    ? allTournamentIds.map((id) => tournamentsById[id]).filter(Boolean)
    : (allTournamentIds.length > 0
        ? allTournamentIds.map((id) => tournamentsById[id]).filter(Boolean)
        : initialTournaments);

  return (
    <div className="container" style={{ padding: 'clamp(0.65rem, 2.5vw, 1.75rem) clamp(0.65rem, 2vw, 1.25rem)' }}>
      {/* Header Banner */}
      <div className="tournament-hero-banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem' }}>
            <Trophy size={22} color="var(--accent-primary, #10b981)" style={{ flexShrink: 0 }} />
            <h1 className="tournament-hero-title" style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0, color: 'var(--text-heading, #ffffff)' }}>
              Tournaments Hub
            </h1>
          </div>
          <p className="tournament-hero-subtitle" style={{ color: 'var(--text-muted, #94a3b8)', margin: 0, fontSize: '0.95rem' }}>
            Discover multi-city leagues, live simultaneous matches &amp; interactive digital signage.
          </p>
        </div>

        {/* Global Stats Counter & Actions */}
        <div className="tournament-hero-actions" style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="tournament-active-stat" style={{ background: 'var(--bg-card)', padding: '0.75rem 1.25rem', borderRadius: 'var(--radius-sm, 8px)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
            <div className="tournament-active-stat-num" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-primary, #10b981)' }}>
              {tournaments.length}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Active Leagues</div>
          </div>

          {isMounted && canCreateTournament && (
            <button
              id="create-tournament-header-btn"
              onClick={() => setIsCreateModalOpen(true)}
              className="btn btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.62rem 1.1rem',
                fontSize: '0.88rem',
                fontWeight: 700,
                borderRadius: 'var(--radius-sm, 8px)',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                cursor: 'pointer'
              }}
            >
              <PlusCircle size={17} />
              Host Tournament
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel tournament-filter-bar" style={{ padding: '1rem', marginBottom: '1.75rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <form onSubmit={handleManualSearch} className="tournament-filter-search" style={{ flex: '1 1 200px', display: 'flex', alignItems: 'center', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '0 0.75rem', border: '1px solid var(--border-color)', position: 'relative' }}>
          <Search size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search tournament title or venue..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '0.52rem 0.5rem', background: 'transparent', border: 'none', color: 'var(--text-main)', fontSize: '0.85rem', outline: 'none' }}
          />
          {search && (
            <button
              type="button"
              onClick={handleClearSearch}
              style={{ background: 'none', border: 'none', padding: '2px', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', borderRadius: '50%' }}
              title="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </form>

        <select
          value={cityFilter}
          onChange={(e) => { setCityFilter(e.target.value); }}
          className="form-input tournament-filter-select"
          style={{ width: 'auto', minWidth: '130px', margin: 0, padding: '0.65rem 0.75rem', fontSize: '0.85rem' }}
        >
          <option value="">All Cities</option>
          <option value="Mumbai">Mumbai</option>
          <option value="Bengaluru">Bengaluru</option>
          <option value="Delhi NCR">Delhi NCR</option>
        </select>

        <select
          value={sportFilter}
          onChange={(e) => { setSportFilter(e.target.value); }}
          className="form-input tournament-filter-select"
          style={{ width: 'auto', minWidth: '130px', margin: 0, padding: '0.65rem 0.75rem', fontSize: '0.85rem' }}
        >
          <option value="">All Sports</option>
          <option value="cricket">Cricket</option>
          <option value="football">Football</option>
          <option value="badminton">Badminton</option>
        </select>

        <button
          onClick={handleManualSearch}
          type="button"
          className="btn btn-secondary tournament-filter-btn"
          style={{ padding: '0.65rem 1.1rem', fontSize: '0.85rem' }}
        >
          Filter
        </button>
      </div>

      {/* Tournaments Grid */}
      {tournaments.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem 1.5rem' }}>
          <Trophy size={48} color="var(--text-muted)" style={{ margin: '0 auto 1rem auto', opacity: 0.5 }} />
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>No Tournaments Found</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            There are currently no tournaments matching your filters.
          </p>
        </div>
      ) : (
        <div className="tournament-cards-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
          {tournaments.map((t) => (
            <div
              key={t.id}
              className="glass-panel tournament-card"
              style={{
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                border: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s ease, border-color 0.2s ease',
                position: 'relative'
              }}
            >
              {/* Banner or Header Accent */}
              <div className="tournament-card-banner" style={{
                height: '120px',
                background: t.bannerUrl
                  ? `url(${t.bannerUrl}) center/cover no-repeat`
                  : 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.2) 100%)',
                position: 'relative',
                padding: '0.85rem'
              }}>
                <div style={{ position: 'absolute', top: '0.65rem', right: '0.65rem', display: 'flex', gap: '0.35rem' }}>
                  {t.isLive && (
                    <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', animation: 'pulse 2s infinite' }}>
                      <Radio size={12} /> LIVE NOW
                    </span>
                  )}
                  <span className="badge badge-info badge-overlay">{t.sport?.name || 'Cricket'}</span>
                  <span className="badge badge-overlay" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', color: '#e2e8f0' }}>
                    <Eye size={11} color="#34d399" />
                    {(t.totalViews || t.total_views || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="tournament-card-body" style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <h3 className="tournament-card-title" style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.65rem', color: 'var(--text-heading)' }}>
                  {t.name}
                </h3>

                <div className="tournament-card-meta" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
                    <MapPin size={13} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.venue?.name || 'Multi-Venue League'}, {t.city || 'India'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
                    <Calendar size={13} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <span suppressHydrationWarning style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.startDate ? formatTournamentDate(t.startDate) : 'Upcoming'} - {t.endDate ? formatTournamentDate(t.endDate) : 'TBD'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Users size={13} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <span>{(t.registeredTeamsCount ?? t.registeredTeams ?? t.teamsCount ?? 0)} Teams</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Eye size={13} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <span>{(t.totalViews || t.total_views || 0).toLocaleString()} views</span>
                  </div>
                </div>

                {/* Footer Action Links */}
                <div className="tournament-card-footer" style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <Link
                    href={`/tournaments/${t.id}`}
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1, justifyContent: 'center' }}
                  >
                    View Tournament <ArrowRight size={14} />
                  </Link>

                  <Link
                    href={`/display/tournament/${t.id}`}
                    target="_blank"
                    className="btn btn-outline btn-sm"
                    title="Launch Live Signage Scoreboard Display"
                    style={{ padding: '0.4rem 0.65rem' }}
                  >
                    <Monitor size={15} />
                  </Link>

                  {isMounted && (isSuperAdmin || (effectiveUser?.id && (Number(effectiveUser.id) === Number(t.createdBy || t.created_by)))) && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTournament(t);
                        setIsEditModalOpen(true);
                      }}
                      className="btn btn-outline btn-sm"
                      title="Edit Tournament"
                      style={{
                        padding: '0.4rem 0.65rem',
                        color: '#38bdf8',
                        borderColor: 'rgba(56, 189, 248, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(56, 189, 248, 0.08)'
                      }}
                    >
                      <Pencil size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lazy Loading Sentinel and Loading Indicator */}
      <div
        ref={sentinelRef}
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '1.25rem 0 2.5rem',
          minHeight: '50px'
        }}
      >
        {loading && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.65rem',
              color: 'var(--text-muted, #94a3b8)',
              fontSize: '0.88rem',
              fontWeight: 600,
              padding: '0.5rem 1.25rem',
              borderRadius: '20px',
              background: 'var(--bg-card, rgba(30, 41, 59, 0.7))',
              border: '1px solid var(--border-color, rgba(255, 255, 255, 0.08))'
            }}
          >
            <Loader2 size={16} className="spin" color="var(--accent-primary, #10b981)" />
            <span>Loading more tournaments…</span>
          </div>
        )}
      </div>

      {/* Create Tournament Modal */}
      {isCreateModalOpen && (
        <CreateTournamentModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => {
            setIsCreateModalOpen(false);
            fetchTournaments(null, false);
          }}
          onTournamentCreated={() => {
            setIsCreateModalOpen(false);
            fetchTournaments(null, false);
          }}
        />
      )}

      {/* Edit Tournament Modal */}
      {isEditModalOpen && editingTournament && (
        <CreateTournamentModal
          isOpen={isEditModalOpen}
          mode="edit"
          tournament={editingTournament}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingTournament(null);
          }}
          onSuccess={() => {
            setIsEditModalOpen(false);
            setEditingTournament(null);
            fetchTournaments(null, false);
          }}
          onTournamentUpdated={() => {
            setIsEditModalOpen(false);
            setEditingTournament(null);
            fetchTournaments(null, false);
          }}
        />
      )}
    </div>
  );
}
