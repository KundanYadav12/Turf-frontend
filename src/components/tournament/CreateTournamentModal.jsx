'use client';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  X, Trophy, Calendar, MapPin, Users, DollarSign, Upload,
  AlertCircle, CheckCircle, Shield, Gavel, FileText, ChevronRight,
  Trash2, RotateCcw, Lock, Image as ImageIcon, Loader2
} from 'lucide-react';
import StageEditor from './StageEditor';
import PowerBallSettings from './PowerBallSettings';
import { getDefaultStagesForFormat, validateStages, isoToDisplayDate } from '../../utils/tournamentStages';
import { normalizePowerBallConfig, validatePowerBallConfig, extractPowerBallConfig } from '../../utils/powerBall';

const formatDateForInput = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      return dateStr.slice(0, 10);
    }
    return '';
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const CreateTournamentModal = ({
  isOpen = true,
  onClose,
  onTournamentCreated,
  onTournamentUpdated,
  onSuccess,
  tournament = null,
  mode = 'create'
}) => {
  const navigate = useNavigate();
  const isEdit = mode === 'edit' || Boolean(tournament);

  const getInitialFormData = () => {
    if (tournament) {
      let parsedSportConfig = {};
      try {
        parsedSportConfig = typeof tournament.sport_config === 'string'
          ? JSON.parse(tournament.sport_config)
          : (tournament.sportConfig || tournament.sport_config || {});
      } catch {}

      return {
        name: tournament.name || '',
        sportId: tournament.sport_id || tournament.sportId || tournament.sport?.id || 1,
        format: tournament.format || 'LEAGUE',
        venueId: tournament.venue_id || tournament.venueId || tournament.venue?.id || '',
        startDate: formatDateForInput(tournament.start_date || tournament.startDate || tournament.dates?.start),
        endDate: formatDateForInput(tournament.end_date || tournament.endDate || tournament.dates?.end),
        registrationDeadline: formatDateForInput(tournament.registration_deadline || tournament.registrationDeadline),
        maxTeams: tournament.max_teams || tournament.maxTeams || 16,
        entryFee: tournament.entry_fee != null ? tournament.entry_fee : (tournament.entryFee != null ? tournament.entryFee : 0),
        description: tournament.description || '',
        rules: tournament.rules || '',
        bannerUrl: tournament.banner_url || tournament.bannerUrl || '',
        hasAuction: Boolean(tournament.has_auction || tournament.hasAuction),
        status: tournament.status || 'PUBLISHED',
        updatedAt: tournament.updated_at || tournament.updatedAt || '',
        // Pickleball configuration
        matchFormat: tournament.match_format || tournament.matchFormat || 'DOUBLES',
        scoringMode: tournament.scoringMode || parsedSportConfig?.scoringMode || 'RALLY',
        rotationRule: tournament.rotationRule || parsedSportConfig?.rotationRule || 'OFFICIAL',
        targetScore: tournament.target_score != null ? tournament.target_score : (tournament.targetScore != null ? tournament.targetScore : 15),
        winByTwo: tournament.win_by_two != null ? Boolean(tournament.win_by_two) : (tournament.winByTwo != null ? Boolean(tournament.winByTwo) : true),
        maxScore: tournament.max_score || tournament.maxScore || '',
        rosterSize: tournament.roster_size || tournament.rosterSize || 12,
        groupsCount: tournament.groups_count || tournament.groupsCount || 2
      };
    }
    return {
      name: '',
      sportId: 1, // Default Cricket
      format: 'LEAGUE',
      venueId: '',
      startDate: '',
      endDate: '',
      registrationDeadline: '',
      maxTeams: 16,
      entryFee: 0,
      description: '',
      rules: '',
      bannerUrl: '',
      hasAuction: false,
      status: 'PUBLISHED',
      updatedAt: '',
      // Pickleball configuration
      matchFormat: 'DOUBLES',
      scoringMode: 'RALLY',
      rotationRule: 'OFFICIAL',
      targetScore: 15,
      winByTwo: true,
      maxScore: '',
      rosterSize: 12,
      groupsCount: 2
    };
  };

  const [formData, setFormData] = useState(getInitialFormData);
  const initialOvers = Number(
    tournament?.cricketRules?.oversPerInnings ??
    tournament?.sport_config?.cricketRules?.oversPerInnings ??
    20
  ) || 20;
  const [oversPerInnings, setOversPerInnings] = useState(initialOvers);
  const [powerBall, setPowerBall] = useState(() => extractPowerBallConfig(tournament, { oversPerInnings: initialOvers }));
  const [stages, setStages] = useState(() =>
    Array.isArray(tournament?.stages) && tournament.stages.length > 0
      ? tournament.stages
      : getDefaultStagesForFormat(
          tournament?.format || 'LEAGUE',
          tournament?.max_teams || tournament?.maxTeams || 16,
          tournament?.groups_count || tournament?.groupsCount || 2
        )
  );
  const [initialSnapshot, setInitialSnapshot] = useState(getInitialFormData);
  const [removeBanner, setRemoveBanner] = useState(false);
  const [bannerFile, setBannerFile] = useState(null);
  const [sports, setSports] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Re-sync form state when tournament prop changes
  useEffect(() => {
    if (isOpen) {
      const init = getInitialFormData();
      setFormData(init);
      setInitialSnapshot(init);
      setRemoveBanner(false);
      setBannerFile(null);
      setError('');
      setSuccess('');
    }
  }, [isOpen, tournament]);

  // Fetch sports and venues on open
  useEffect(() => {
    if (!isOpen) return;

    const fetchOptions = async () => {
      setLoadingInitial(true);
      setError('');
      try {
        const [sportsRes, venuesRes] = await Promise.all([
          axios.get('/api/sports'),
          axios.get('/api/venues')
        ]);

        if (sportsRes.data && (sportsRes.data.data || Array.isArray(sportsRes.data))) {
          const items = sportsRes.data.data || sportsRes.data;
          setSports(items);
          if (items.length > 0 && !formData.sportId) {
            setFormData((prev) => ({ ...prev, sportId: items[0].id }));
          }
        }

        if (venuesRes.data && (venuesRes.data.data || Array.isArray(venuesRes.data))) {
          const items = venuesRes.data.data || venuesRes.data;
          setVenues(items);
        }
      } catch (err) {
        console.warn('Failed to load sports/venues options:', err);
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchOptions();
  }, [isOpen]);

  // Safe-edit locks detection
  const registeredCount = parseInt(tournament?.registeredTeamsCount ?? tournament?.registeredTeams ?? tournament?.teamsCount ?? 0, 10);
  const fixturesCount = parseInt(tournament?.fixturesCount ?? tournament?.matchesCount ?? 0, 10);

  const isSportLocked = isEdit && (registeredCount > 0 || fixturesCount > 0);
  const isFormatLocked = isEdit && fixturesCount > 0;
  const isAuctionLocked = isEdit && Boolean(tournament?.auctionStatus && !['DRAFT', 'UPCOMING'].includes(tournament?.auctionStatus));
  const minAllowedTeams = isEdit ? Math.max(1, registeredCount) : 2;

  // Dirty state tracking for safe discard confirmation
  const isDirty = useMemo(() => {
    if (bannerFile) return true;
    if (removeBanner) return true;
    return JSON.stringify(formData) !== JSON.stringify(initialSnapshot);
  }, [formData, initialSnapshot, bannerFile, removeBanner]);

  const handleSafeClose = () => {
    if (isDirty) {
      if (!window.confirm('Discard changes? Any unsaved edits will be lost.')) {
        return;
      }
    }
    if (onClose) onClose();
  };

  if (!isOpen) return null;

  const selectedSport = sports.find((s) => String(s.id) === String(formData.sportId));
  const isPickleball = selectedSport?.slug === 'pickleball' || selectedSport?.name?.toLowerCase().includes('pickleball') || String(formData.sportId) === '6';
  const isCricket = selectedSport?.slug === 'cricket' || selectedSport?.name?.toLowerCase().includes('cricket') || String(formData.sportId) === '1';
  const isPowerBallLocked = Boolean(isEdit && (tournament?.hasScoringStarted || tournament?.isScoringStarted));
  const safeOversPerInnings = Math.max(1, Math.min(99, parseInt(oversPerInnings, 10) || 20));
  const powerBallValidation = useMemo(
    () => (isCricket ? validatePowerBallConfig(powerBall, { oversPerInnings: safeOversPerInnings }) : { valid: true, errors: {} }),
    [isCricket, powerBall, safeOversPerInnings]
  );

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setBannerFile(e.target.files[0]);
      setRemoveBanner(false);
    }
  };

  const handleRemoveBanner = () => {
    setBannerFile(null);
    setRemoveBanner(true);
    setFormData((prev) => ({ ...prev, bannerUrl: '' }));
  };

  const handleUndoRemoveBanner = () => {
    setRemoveBanner(false);
    if (tournament?.banner_url || tournament?.bannerUrl) {
      setFormData((prev) => ({ ...prev, bannerUrl: tournament.banner_url || tournament.bannerUrl }));
    }
  };

  const validate = () => {
    if (!formData.name.trim() || formData.name.trim().length < 3) {
      return 'Tournament name must be at least 3 characters long.';
    }
    if (!formData.startDate) {
      return 'Tournament start date is required.';
    }
    if (!formData.endDate) {
      return 'Tournament end date is required.';
    }

    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    if (end < start) {
      return 'Tournament end date cannot be earlier than start date.';
    }

    if (formData.registrationDeadline) {
      const regDeadline = new Date(formData.registrationDeadline);
      if (regDeadline > start) {
        return 'Registration deadline cannot be after tournament start date.';
      }
    }

    const maxT = parseInt(formData.maxTeams, 10);
    if (isNaN(maxT) || maxT < minAllowedTeams || maxT > 64) {
      return isEdit
        ? `Cannot be lower than ${minAllowedTeams} registered teams (Max 64).`
        : 'Maximum teams limit must be between 2 and 64.';
    }

    const fee = parseFloat(formData.entryFee);
    if (isNaN(fee) || fee < 0) {
      return 'Entry fee must be a valid non-negative amount.';
    }

    const stageCheck = validateStages(stages, {
      maxTeams: maxT,
      numGroups: parseInt(formData.groupsCount, 10) || 2
    });
    if (!stageCheck.valid) {
      return stageCheck.errors[0];
    }

    if (isCricket && powerBall.enabled && !powerBallValidation.valid) {
      return Object.values(powerBallValidation.errors)[0] || 'Please fix Power ball configuration errors.';
    }

    return null;
  };

  const handleSubmit = async (e, overrideStatus = null) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const finalStatus = overrideStatus || formData.status;
      const data = new FormData();
      data.append('name', formData.name.trim());
      if (!isSportLocked) {
        data.append('sportId', formData.sportId);
      }
      if (!isFormatLocked) {
        data.append('format', formData.format);
      }
      if (formData.venueId) data.append('venueId', formData.venueId);
      data.append('startDate', formData.startDate);
      data.append('endDate', formData.endDate);
      data.append('registrationDeadline', formData.registrationDeadline || formData.startDate);
      data.append('maxTeams', formData.maxTeams);
      data.append('entryFee', formData.entryFee);
      if (formData.description) data.append('description', formData.description.trim());
      if (formData.rules) data.append('rules', formData.rules.trim());
      if (formData.bannerUrl && !removeBanner) data.append('bannerUrl', formData.bannerUrl.trim());
      if (removeBanner) data.append('removeBanner', 'true');
      if (!isAuctionLocked) {
        data.append('hasAuction', formData.hasAuction ? 'true' : 'false');
      }
      data.append('status', finalStatus);
      if (formData.updatedAt) {
        data.append('updatedAt', formData.updatedAt);
      }
      data.append('stages', JSON.stringify(stages));

      if (isPickleball) {
        data.append('matchFormat', formData.matchFormat);
        data.append('scoringMode', formData.scoringMode || 'RALLY');
        data.append('rotationRule', formData.rotationRule || 'OFFICIAL');
        data.append('targetScore', formData.targetScore);
        data.append('winByTwo', formData.winByTwo ? 'true' : 'false');
        if (formData.maxScore) data.append('maxScore', formData.maxScore);
        data.append('rosterSize', formData.rosterSize);
        data.append('groupsCount', formData.groupsCount);
      }

      if (isCricket) {
        const cricketPayload = { oversPerInnings: safeOversPerInnings };
        if (!isPowerBallLocked) {
          cricketPayload.powerBall = normalizePowerBallConfig(powerBall, { oversPerInnings: safeOversPerInnings });
        }
        data.append('cricketRules', JSON.stringify(cricketPayload));
      }

      if (bannerFile) {
        data.append('banner', bannerFile);
      }

      const token = typeof window !== 'undefined' ? (localStorage.getItem('turf_token') || localStorage.getItem('token')) : null;
      const headers = {
        'Content-Type': 'multipart/form-data',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      if (isEdit) {
        const tournId = tournament.id || tournament.public_id || tournament.uuid;
        const res = await axios.put(`/api/tournaments/${tournId}`, data, { headers });

        if (res.data.success) {
          setSuccess('Tournament updated successfully!');
          const updated = res.data.data;
          if (onTournamentUpdated) onTournamentUpdated(updated);
          if (onSuccess) onSuccess(updated);

          setTimeout(() => {
            if (onClose) onClose();
          }, 600);
        }
      } else {
        const res = await axios.post('/api/tournaments', data, { headers });

        if (res.data.success) {
          setSuccess('Tournament created successfully!');
          const created = res.data.data;
          if (onTournamentCreated) onTournamentCreated(created);
          if (onSuccess) onSuccess(created);

          setTimeout(() => {
            if (onClose) onClose();
            if (typeof window !== 'undefined') {
              window.location.href = `/tournaments/${created.id}`;
            } else {
              navigate(`/tournaments/${created.id}`);
            }
          }, 800);
        }
      }
    } catch (err) {
      if (err?.response?.status === 409) {
        setError('Tournament was changed by someone else, reload and try again.');
      } else {
        setError(err?.response?.data?.message || (isEdit ? 'Failed to update tournament. Please check your inputs.' : 'Failed to create tournament. Please check your inputs.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    color: 'var(--text-main)',
    padding: '0.65rem 0.85rem',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const disabledInputStyle = {
    ...inputStyle,
    opacity: 0.65,
    cursor: 'not-allowed',
    backgroundColor: 'rgba(255, 255, 255, 0.03)'
  };

  const selectStyle = {
    ...inputStyle,
    cursor: 'pointer',
    paddingRight: '2.5rem'
  };

  const optionStyle = {
    background: 'var(--bg-modal, var(--bg-card))',
    color: 'var(--text-main)',
    padding: '8px 12px'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: 700,
    color: 'var(--text-secondary)',
    marginBottom: '0.4rem'
  };

  const sectionTitleStyle = {
    fontSize: '0.95rem',
    fontWeight: 700,
    margin: '0 0 0.85rem 0',
    color: 'var(--text-heading)'
  };

  // Compute banner preview URL
  const bannerPreviewUrl = useMemo(() => {
    if (removeBanner) return null;
    if (bannerFile) {
      try {
        return URL.createObjectURL(bannerFile);
      } catch {
        return null;
      }
    }
    return formData.bannerUrl || null;
  }, [bannerFile, formData.bannerUrl, removeBanner]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Edit Tournament' : 'Create New Tournament'}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'var(--bg-page, var(--bg-card-solid, #ffffff))',
        overflowY: 'auto',
        zIndex: 9999,
        color: 'var(--text-main)'
      }}
    >
      <div style={{
        width: '100%',
        maxWidth: '1040px',
        margin: '0 auto',
        padding: 'clamp(1rem, 3vw, 2rem) clamp(0.85rem, 3vw, 1.75rem) 3rem',
        color: 'var(--text-main)'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-color, rgba(255,255,255,0.08))',
          paddingBottom: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              background: 'rgba(16, 185, 129, 0.15)',
              padding: '8px',
              borderRadius: '10px',
              color: 'var(--accent-primary, #10b981)'
            }}>
              <Trophy size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, color: 'var(--text-heading, #ffffff)' }}>
                {isEdit ? 'Edit Tournament' : 'Create New Tournament'}
              </h2>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted, #94a3b8)' }}>
                Configure tournament format, venue, scheduling, team limits and bidding rules
              </p>
            </div>
          </div>
          <button
            onClick={handleSafeClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted, #94a3b8)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '8px'
            }}
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(239,68,68,0.15)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#f87171',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.25rem',
            fontSize: '0.88rem',
            fontWeight: 600
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(16,185,129,0.15)',
            border: '1px solid rgba(16,185,129,0.3)',
            color: '#34d399',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.25rem',
            fontSize: '0.88rem',
            fontWeight: 700
          }}>
            <CheckCircle size={18} style={{ flexShrink: 0 }} />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* SECTION 1: BASIC INFORMATION */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={sectionTitleStyle}>
              1. Basic Tournament Information
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={labelStyle}>
                  Tournament Name *
                </label>
                <input
                  type="text"
                  required
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Mumbai Super Cricket Cup 2026"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>
                  Sport Type *
                  {isSportLocked && (
                    <span style={{ marginLeft: '6px', color: '#f59e0b', fontSize: '0.72rem', fontWeight: 600 }}>
                      <Lock size={11} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '2px' }} /> Locked
                    </span>
                  )}
                </label>
                <select
                  name="sportId"
                  value={formData.sportId}
                  onChange={handleChange}
                  disabled={isSportLocked}
                  style={isSportLocked ? disabledInputStyle : selectStyle}
                  title={isSportLocked ? 'Locked because teams or fixtures already exist' : ''}
                >
                  {sports.length > 0 ? (
                    sports.map((s) => (
                      <option key={s.id} value={s.id} style={optionStyle}>
                        {s.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="1" style={optionStyle}>Cricket</option>
                      <option value="2" style={optionStyle}>Football</option>
                      <option value="3" style={optionStyle}>Badminton</option>
                      <option value="4" style={optionStyle}>Tennis</option>
                    </>
                  )}
                </select>
                {isSportLocked && (
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.72rem', color: '#94a3b8' }}>
                    Locked because teams or fixtures already exist.
                  </p>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  Tournament Format *
                  {isFormatLocked && (
                    <span style={{ marginLeft: '6px', color: '#f59e0b', fontSize: '0.72rem', fontWeight: 600 }}>
                      <Lock size={11} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '2px' }} /> Locked
                    </span>
                  )}
                </label>
                <select
                  name="format"
                  value={formData.format}
                  onChange={handleChange}
                  disabled={isFormatLocked}
                  style={isFormatLocked ? disabledInputStyle : selectStyle}
                  title={isFormatLocked ? 'Locked because fixtures already exist' : ''}
                >
                  <option value="LEAGUE" style={optionStyle}>League / Round-Robin</option>
                  <option value="KNOCKOUT" style={optionStyle}>Knockout / Single Elimination</option>
                  <option value="LEAGUE_KNOCKOUT" style={optionStyle}>Group Stage + Knockout</option>
                </select>
                {isFormatLocked && (
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.72rem', color: '#94a3b8' }}>
                    Locked because fixtures already exist.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label style={labelStyle}>
                Description (Optional)
              </label>
              <textarea
                name="description"
                rows="2"
                value={formData.description}
                onChange={handleChange}
                placeholder="Brief summary of the tournament, eligibility criteria, and awards..."
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
          </div>

          {/* SECTION 1.5: PICKLEBALL CONFIGURATION (When Pickleball is selected) */}
          {isPickleball && (
            <div style={{
              marginBottom: '1.5rem',
              background: 'linear-gradient(135deg, rgba(6,78,59,0.25), rgba(15,23,42,0.9))',
              padding: '1.25rem',
              borderRadius: '12px',
              border: '1px solid rgba(16,185,129,0.4)',
              boxShadow: '0 4px 20px rgba(16,185,129,0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
                <div style={{ background: '#10b981', color: '#fff', borderRadius: '6px', padding: '4px' }}>
                  <Trophy size={16} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#34d399' }}>
                    Pickleball Tournament Rules & Format
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#cbd5e1' }}>
                    Configure singles/doubles on-court format, target points, squad roster size, and groups
                  </p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div>
                  <label style={labelStyle}>
                    Match Format *
                  </label>
                  <select
                    name="matchFormat"
                    value={formData.matchFormat}
                    onChange={handleChange}
                    style={selectStyle}
                  >
                    <option value="DOUBLES" style={optionStyle}>Doubles (2 Players on Court)</option>
                    <option value="SINGLES" style={optionStyle}>Singles (1 Player on Court)</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>
                    Scoring Format *
                  </label>
                  <select
                    name="scoringMode"
                    value={formData.scoringMode}
                    onChange={handleChange}
                    style={selectStyle}
                  >
                    <option value="RALLY" style={optionStyle}>Rally Scoring — 15 Pts (Default)</option>
                    <option value="SIDE_OUT" style={optionStyle}>Traditional Side-Out</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>
                    Playing / Rotation Rule *
                  </label>
                  <select
                    name="rotationRule"
                    value={formData.rotationRule || 'OFFICIAL'}
                    onChange={handleChange}
                    style={selectStyle}
                  >
                    <option value="OFFICIAL" style={optionStyle}>Official USA Pickleball (Default)</option>
                    <option value="BADMINTON" style={optionStyle}>Badminton Style (BWF Doubles Rotation)</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>
                    Target Score per Match *
                  </label>
                  <input
                    type="number"
                    min="1"
                    name="targetScore"
                    value={formData.targetScore}
                    onChange={handleChange}
                    placeholder="15"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    Roster Squad Size (Registered) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    name="rosterSize"
                    value={formData.rosterSize}
                    onChange={handleChange}
                    placeholder="12"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    Number of Groups *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="8"
                    name="groupsCount"
                    value={formData.groupsCount}
                    onChange={handleChange}
                    placeholder="2"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-main, #f8fafc)' }}>
                  <input
                    type="checkbox"
                    name="winByTwo"
                    checked={formData.winByTwo}
                    onChange={handleChange}
                    style={{ accentColor: '#10b981', width: '16px', height: '16px' }}
                  />
                  <span>Require Win By Two points (e.g. 15-13, 16-14)</span>
                </label>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #cbd5e1)' }}>Max Score Cap (Optional):</span>
                  <input
                    type="number"
                    name="maxScore"
                    value={formData.maxScore}
                    onChange={handleChange}
                    placeholder="e.g. 21"
                    style={{
                      ...inputStyle,
                      width: '80px',
                      padding: '0.35rem 0.5rem',
                      fontSize: '0.82rem'
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: LOCATION & SCHEDULING */}
          <div style={{
            marginBottom: '1.5rem',
            background: 'var(--bg-elevated, rgba(16, 25, 41, 0.6))',
            padding: '1rem',
            borderRadius: '10px',
            border: '1px solid var(--border-color, rgba(255,255,255,0.08))'
          }}>
            <h3 style={sectionTitleStyle}>
              2. Venue & Scheduling
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={labelStyle}>
                  Host Turf / Venue
                </label>
                <select
                  name="venueId"
                  value={formData.venueId}
                  onChange={handleChange}
                  style={selectStyle}
                >
                  <option value="" style={optionStyle}>-- None / Multi-Venue / City Wide --</option>
                  {venues.map((v) => (
                    <option key={v.id} value={v.id} style={optionStyle}>
                      {v.name} ({v.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>
                  Start Date * (DD-MM-YYYY)
                </label>
                <input
                  type="date"
                  required
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  style={inputStyle}
                />
                {formData.startDate && (
                  <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600 }}>
                    {isoToDisplayDate(formData.startDate)}
                  </span>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  End Date * (DD-MM-YYYY)
                </label>
                <input
                  type="date"
                  required
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleChange}
                  style={inputStyle}
                />
                {formData.endDate && (
                  <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600 }}>
                    {isoToDisplayDate(formData.endDate)}
                  </span>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  Registration Deadline (DD-MM-YYYY)
                </label>
                <input
                  type="date"
                  name="registrationDeadline"
                  value={formData.registrationDeadline}
                  onChange={handleChange}
                  style={inputStyle}
                />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-dim, #64748b)' }}>
                  {formData.registrationDeadline ? isoToDisplayDate(formData.registrationDeadline) : 'Defaults to start date if blank'}
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 3: PARTICIPATION & SETTINGS */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={sectionTitleStyle}>
              3. Participation & Auction Settings
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={labelStyle}>
                  Maximum Teams *
                  {isEdit && registeredCount > 0 && (
                    <span style={{ marginLeft: '6px', color: 'var(--accent-primary, #10b981)', fontSize: '0.72rem', fontWeight: 600 }}>
                      (Min {minAllowedTeams})
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  required
                  min={minAllowedTeams}
                  max="64"
                  name="maxTeams"
                  value={formData.maxTeams}
                  onChange={handleChange}
                  style={inputStyle}
                />
                {isEdit && registeredCount > 0 && (
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.72rem', color: '#94a3b8' }}>
                    Cannot be lower than {registeredCount} registered teams.
                  </p>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  Entry Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  name="entryFee"
                  value={formData.entryFee}
                  onChange={handleChange}
                  style={inputStyle}
                />
                <p style={{ margin: '4px 0 0 0', fontSize: '0.72rem', color: '#94a3b8' }}>
                  Applies to new registrations only. Existing registrations remain unchanged.
                </p>
              </div>

              <div>
                <label style={labelStyle}>
                  {isEdit ? 'Tournament Status' : 'Initial Status'}
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  style={selectStyle}
                >
                  <option value="PUBLISHED" style={optionStyle}>Published (Visible in Hub)</option>
                  <option value="DRAFT" style={optionStyle}>Draft (Unlisted)</option>
                  {isEdit && (
                    <>
                      <option value="ONGOING" style={optionStyle}>Ongoing / In Progress</option>
                      <option value="COMPLETED" style={optionStyle}>Completed</option>
                      <option value="CANCELLED" style={optionStyle}>Cancelled</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {/* Auction Switcher */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--slot-available-bg, rgba(16, 185, 129, 0.08))',
              border: '1px solid var(--slot-available-border, rgba(16, 185, 129, 0.25))',
              borderRadius: '10px',
              padding: '0.85rem 1.25rem',
              marginTop: '0.5rem',
              opacity: isAuctionLocked ? 0.7 : 1
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Gavel size={20} color="var(--accent-primary, #10b981)" />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-heading, #ffffff)' }}>
                    Enable Cricket Player Auction / Bidding
                    {isAuctionLocked && (
                      <span style={{ marginLeft: '8px', color: '#f59e0b', fontSize: '0.75rem', fontWeight: 600 }}>
                        <Lock size={12} style={{ display: 'inline', verticalAlign: '-1px' }} /> Locked
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)' }}>
                    {isAuctionLocked
                      ? 'Auction settings locked because player auction or bidding has started.'
                      : 'Add auction module with team wallets, compulsory squad size & mandatory reserve rules'}
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                name="hasAuction"
                checked={formData.hasAuction}
                onChange={handleChange}
                disabled={isAuctionLocked}
                style={{ width: '18px', height: '18px', accentColor: 'var(--accent-primary, #10b981)', cursor: isAuctionLocked ? 'not-allowed' : 'pointer' }}
              />
            </div>
          </div>

          {/* SECTION 4: CRICKET RULES (Overs per Innings + Power Ball) */}
          {isCricket && (
            <div style={{ marginBottom: '1.75rem' }}>
              <div
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '14px',
                  padding: '1rem 1.15rem',
                  marginBottom: '1rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.6rem' }}>
                  <div>
                    <label htmlFor="cricket-overs-per-innings" style={{ display: 'block', fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-heading)' }}>
                      Total Overs per Innings (Match) *
                    </label>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      How many overs each team bats per match (e.g. 6, 8, 10, 20).
                    </span>
                  </div>
                  <input
                    id="cricket-overs-per-innings"
                    type="number"
                    min={1}
                    max={99}
                    disabled={isPowerBallLocked}
                    value={oversPerInnings}
                    onChange={(e) => setOversPerInnings(e.target.value)}
                    style={{
                      width: '90px',
                      padding: '0.5rem 0.7rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontWeight: 800,
                      fontSize: '0.95rem',
                      textAlign: 'center'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {[5, 6, 8, 10, 12, 15, 20].map((ov) => (
                    <button
                      key={ov}
                      type="button"
                      disabled={isPowerBallLocked}
                      onClick={() => setOversPerInnings(ov)}
                      style={{
                        padding: '0.32rem 0.7rem',
                        borderRadius: '9999px',
                        border: Number(oversPerInnings) === ov ? '1px solid #059669' : '1px solid var(--border-color)',
                        background: Number(oversPerInnings) === ov ? '#059669' : 'var(--bg-card)',
                        color: Number(oversPerInnings) === ov ? '#ffffff' : 'var(--text-primary)',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        cursor: isPowerBallLocked ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {ov} Overs
                    </button>
                  ))}
                </div>
              </div>

              <PowerBallSettings
                value={powerBall}
                onChange={setPowerBall}
                oversPerInnings={safeOversPerInnings}
                locked={isPowerBallLocked}
              />
            </div>
          )}

          {/* STAGES & ADVANCEMENT */}
          <StageEditor
            stages={stages}
            onChangeStages={setStages}
            maxTeams={parseInt(formData.maxTeams, 10) || 16}
            groupsCount={parseInt(formData.groupsCount, 10) || 2}
            isLocked={isEdit && ['LIVE', 'ONGOING', 'COMPLETED'].includes(String(tournament?.status || formData.status).toUpperCase())}
          />

          {/* SECTION 4: BANNER IMAGE */}
          <div style={{ marginBottom: '1.75rem' }}>
            <h3 style={sectionTitleStyle}>
              4. Banner Image (Optional)
            </h3>

            {/* Banner Preview if available */}
            {bannerPreviewUrl && (
              <div style={{
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                background: 'var(--bg-elevated, rgba(16, 25, 41, 0.5))',
                padding: '0.75rem',
                borderRadius: '10px',
                border: '1px solid var(--border-color)'
              }}>
                <img
                  src={bannerPreviewUrl}
                  alt="Tournament Banner Preview"
                  style={{
                    width: '120px',
                    height: '65px',
                    objectFit: 'cover',
                    borderRadius: '6px',
                    border: '1px solid rgba(255,255,255,0.1)'
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f8fafc', marginBottom: '2px' }}>
                    {bannerFile ? bannerFile.name : 'Current Banner Image'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {bannerFile ? `${(bannerFile.size / 1024).toFixed(0)} KB • Ready to upload` : 'Saved banner image'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveBanner}
                  className="btn btn-sm"
                  style={{
                    background: 'rgba(239, 68, 68, 0.12)',
                    color: '#ef4444',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    padding: '0.4rem 0.75rem',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  title="Remove banner"
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            )}

            {removeBanner && (
              <div style={{
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'rgba(239, 68, 68, 0.08)',
                padding: '0.65rem 0.9rem',
                borderRadius: '8px',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                fontSize: '0.82rem',
                color: '#fca5a5'
              }}>
                <span>Banner marked for removal. Default sport banner will be applied.</span>
                <button
                  type="button"
                  onClick={handleUndoRemoveBanner}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#38bdf8',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <RotateCcw size={13} /> Undo
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', alignItems: 'center' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}>
                  Upload New File:
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{
                    width: '100%',
                    fontSize: '0.82rem',
                    color: 'var(--text-muted, #64748b)'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary, #cbd5e1)', marginBottom: '0.35rem' }}>
                  Or Banner Image URL:
                </label>
                <input
                  type="url"
                  name="bannerUrl"
                  placeholder="https://images.unsplash.com/..."
                  value={formData.bannerUrl}
                  onChange={(e) => {
                    setRemoveBanner(false);
                    handleChange(e);
                  }}
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            flexWrap: 'wrap',
            gap: '0.75rem',
            borderTop: '1px solid var(--border-color, rgba(255,255,255,0.08))',
            paddingTop: '1.25rem'
          }}>
            <button
              type="button"
              onClick={handleSafeClose}
              disabled={submitting}
              style={{
                background: 'var(--bg-secondary, rgba(255,255,255,0.05))',
                border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
                color: 'var(--text-muted, #94a3b8)',
                padding: '0.65rem 1.25rem',
                borderRadius: '8px',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={(e) => handleSubmit(e, 'DRAFT')}
              disabled={submitting || !powerBallValidation.valid}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(2, 132, 199, 0.12)',
                border: '1px solid rgba(2, 132, 199, 0.45)',
                color: '#0284c7',
                padding: '0.65rem 1.25rem',
                borderRadius: '8px',
                fontSize: '0.9rem',
                fontWeight: 700,
                cursor: (submitting || !powerBallValidation.valid) ? 'not-allowed' : 'pointer',
                opacity: (submitting || !powerBallValidation.valid) ? 0.6 : 1
              }}
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={submitting || !powerBallValidation.valid}
              title={!powerBallValidation.valid ? 'Fix Power ball settings before saving' : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--accent-primary, #10b981)',
                border: 'none',
                color: 'var(--text-on-accent, #022c22)',
                padding: '0.65rem 1.5rem',
                borderRadius: '8px',
                fontSize: '0.9rem',
                fontWeight: 800,
                cursor: (submitting || !powerBallValidation.valid) ? 'not-allowed' : 'pointer',
                opacity: (submitting || !powerBallValidation.valid) ? 0.6 : 1,
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)'
              }}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  {isEdit ? 'Saving Changes...' : 'Creating Tournament...'}
                </>
              ) : (
                <>
                  <Trophy size={16} />
                  {isEdit ? 'Save Changes' : 'Create Tournament'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTournamentModal;
