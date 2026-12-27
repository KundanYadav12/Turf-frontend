'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from '../../lib/routerCompat';
import { ArrowRight, CheckCircle2, TrendingUp, Award, Trophy, Star } from 'lucide-react';
import PageBackdrop from './PageBackdrop';
import HeroBracket from './HeroBracket';
import PhoneFrame from './PhoneFrame';
import PhoneScreen, { PHONE_SCREEN_DESCRIPTIONS } from './PhoneScreen';
import PickleballCourtScene from './PickleballCourtScene';
import CricketGroundScene from './CricketGroundScene';
import TournamentPathScene from './TournamentPathScene';
import MagneticButton from './MagneticButton';
import ScrollStory from './ScrollStory';
import PlayStoreBadge from './PlayStoreBadge';
import QrCode from './QrCode';
import { getEffectiveReduceMotion } from '../common/ReduceMotionToggle';

const CHAPTERS = [
  { selector: '[data-chapter="overview"]', screen: 'overview' },
  { selector: '[data-chapter="create"]', screen: 'create' },
  { selector: '[data-chapter="pickleball"]', screen: 'pickleball' },
  { selector: '[data-chapter="cricket"]', screen: 'cricket' },
  { selector: '[data-chapter="standings"]', screen: 'standings' },
  { selector: '[data-chapter="bracket"]', screen: 'bracket' },
  { selector: '[data-chapter="champion"]', screen: 'champion' },
  { selector: '[data-chapter="profile"]', screen: 'profile' }
];

function SportPillIcon({ name }) {
  const n = String(name || '').toLowerCase();
  if (n.includes('cricket')) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#FF3B30" stroke="#FFFBEF" strokeWidth="1.5" />
        <path d="M8 5c3 4 3 10 0 14M16 5c-3 4-3 10 0 14" fill="none" stroke="#FFFBEF" strokeWidth="1.3" strokeDasharray="2 1.5" />
      </svg>
    );
  }
  if (n.includes('football') || n.includes('soccer')) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#FFFBEF" stroke="#064E3B" strokeWidth="1.5" />
        <polygon points="12,7 16,10 14.5,15 9.5,15 8,10" fill="#064E3B" />
      </svg>
    );
  }
  if (n.includes('badminton')) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 5l4 10h4l4-10z" fill="none" stroke="#22D3EE" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="12" cy="18" r="2.5" fill="#FFFBEF" />
      </svg>
    );
  }
  if (n.includes('pickle')) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#FFD60A" stroke="#064E3B" strokeWidth="1.4" />
        <circle cx="9.5" cy="9.5" r="1.2" fill="#064E3B" />
        <circle cx="14.5" cy="9.5" r="1.2" fill="#064E3B" />
        <circle cx="12" cy="14" r="1.2" fill="#064E3B" />
      </svg>
    );
  }
  if (n.includes('tennis') && !n.includes('table')) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#C6F432" stroke="#064E3B" strokeWidth="1.3" />
        <path d="M6.5 7c3 3 3 7 0 10M17.5 7c-3 3-3 7 0 10" fill="none" stroke="#FFFBEF" strokeWidth="1.5" />
      </svg>
    );
  }
  if (n.includes('table')) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="10" r="6" fill="#FF3B30" stroke="#FFFBEF" strokeWidth="1.4" />
        <line x1="15" y1="15" x2="20" y2="20" stroke="#FFB020" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (n.includes('volley')) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#FFFBEF" stroke="#047857" strokeWidth="1.5" />
        <path d="M4 10c5 1 11 1 16 0M12 3c-2 5-2 13 0 18" fill="none" stroke="#047857" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#FFB020" stroke="#FFFBEF" strokeWidth="1.4" />
      <line x1="3" y1="12" x2="21" y2="12" stroke="#064E3B" strokeWidth="1.4" />
      <line x1="12" y1="3" x2="12" y2="21" stroke="#064E3B" strokeWidth="1.4" />
    </svg>
  );
}

const CourtDivider = () => (
  <svg viewBox="0 0 1240 44" preserveAspectRatio="none" aria-hidden="true" style={{ width: '100%', height: '44px', display: 'block', opacity: 0.2 }}>
    <path d="M0 36 Q 620 4 1240 36" fill="none" stroke="#FFFBEF" strokeWidth="1.6" />
  </svg>
);

export default function TournamentHome({ initialSports = [] }) {
  const { mode } = useSelector((state) => state.theme || { mode: 'light' });
  const isLight = mode === 'light';

  const rootRef = useRef(null);
  const [activeScreen, setActiveScreen] = useState('overview');
  const [storyProgress, setStoryProgress] = useState(0);
  const [globalProgress, setGlobalProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [liveCount, setLiveCount] = useState(null);

  useEffect(() => {
    setReducedMotion(getEffectiveReduceMotion());
    const rm = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(getEffectiveReduceMotion());
    rm?.addEventListener?.('change', sync);
    window.addEventListener('turf:reduce-motion', sync);
    return () => {
      rm?.removeEventListener?.('change', sync);
      window.removeEventListener('turf:reduce-motion', sync);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/matches/live')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (active && j?.success && typeof j?.data?.count === 'number' && j.data.count > 0) {
          setLiveCount(j.data.count);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const memoChapters = useMemo(() => CHAPTERS, []);

  const sports = (initialSports && initialSports.length > 0)
    ? initialSports.map((s) => s.name)
    : ['Cricket', 'Football', 'Badminton', 'Pickleball', 'Tennis', 'Table Tennis', 'Volleyball', 'Basketball'];

  return (
    <div
      ref={rootRef}
      style={{
        position: 'relative',
        color: '#FFFBEF',
        overflowX: 'clip',
        '--th-field-1': '#047857',
        '--th-field-2': '#0E9F6E',
        '--th-field-3': '#0F766E',
        '--th-deep': '#064E3B',
        '--th-cream': '#FFFBEF',
        '--th-red': '#FF3B30',
        '--th-yellow': '#FFD60A',
        '--th-cyan': '#22D3EE',
        '--th-amber': '#FFB020',
        '--th-lime': '#C6F432'
      }}
    >
      <style>{`
        .th-container {
          max-width: 1240px;
          margin: 0 auto;
          padding: 0 clamp(14px, 3.5vw, 32px);
          width: 100%;
          box-sizing: border-box;
        }
        .th-hero-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 2rem;
          align-items: center;
        }
        .th-hero-grid > *, .th-story-grid > *, .th-story-col > section {
          min-width: 0;
          max-width: 100%;
        }
        .th-story-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 2.5rem;
          align-items: start;
        }
        .th-sticky-rail {
          display: none;
        }
        .th-inline-phone {
          display: flex;
          justify-content: center;
          margin: 1.5rem 0;
          max-width: 100%;
          overflow: hidden;
        }
        .th-dl-phones {
          display: flex;
          align-items: center;
          justify-content: center;
          max-width: 100%;
          overflow: hidden;
        }
        @media (min-width: 768px) and (max-width: 1120px) {
          .th-sticky-rail, .th-hero-phone-col {
            transform: scale(0.86);
            transform-origin: top center;
          }
        }
        .th-cta-row {
          display: flex;
          align-items: center;
          gap: 0.9rem;
          flex-wrap: wrap;
        }
        .th-explore-btn {
          position: relative;
          overflow: hidden;
        }
        .th-explore-btn::after {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 60%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent);
          transition: left 0.45s ease;
        }
        .th-explore-btn:hover::after {
          left: 130%;
        }
        @keyframes thLivePulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%      { transform: scale(1.35); opacity: 0.55; }
        }
        @media (min-width: 768px) {
          .th-hero-grid {
            grid-template-columns: minmax(0, 1.15fr) auto;
            gap: 3rem;
          }
          .th-story-grid {
            grid-template-columns: minmax(0, 1.12fr) auto;
            gap: 3rem;
          }
          .th-sticky-rail {
            display: block;
            position: sticky;
            top: 84px;
            padding-top: 0.5rem;
          }
          .th-inline-phone {
            display: none;
          }
        }
        @media (max-width: 480px) {
          .th-cta-row > * {
            width: 100%;
            justify-content: center;
          }
        }
      `}</style>

      {/* One Continuous Fixed Stadium Backdrop */}
      <PageBackdrop
        scrollProgress={globalProgress}
        reducedMotion={reducedMotion}
        isLight={isLight}
      />

      {/* Shared GSAP ScrollTrigger Controller */}
      <ScrollStory
        containerRef={rootRef}
        chapters={memoChapters}
        reducedMotion={reducedMotion}
        onScreenChange={setActiveScreen}
        onProgressChange={setStoryProgress}
        onGlobalProgress={setGlobalProgress}
      />

      {/* 1px Accent Divider under Header */}
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          zIndex: 2,
          height: '1px',
          width: '100%',
          background: 'linear-gradient(90deg, #C6F432 0%, #22D3EE 50%, #FFD60A 100%)'
        }}
      />

      {/* Main Content Layer */}
      <div style={{ position: 'relative', zIndex: 2 }}>
        {/* a. HERO */}
        <section data-chapter="overview" style={{ padding: '2rem 0 2.5rem 0' }}>
          <div className="th-container">
            <div className="th-hero-grid">
              <div>
                {liveCount !== null && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.9rem', borderRadius: '999px', border: '1px solid rgba(255,251,239,0.28)', backgroundColor: 'rgba(6,78,59,0.65)', fontSize: '0.84rem', fontWeight: 700, marginBottom: '1rem', color: '#FFFBEF' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '999px', backgroundColor: '#C6F432', animation: reducedMotion ? 'none' : 'thLivePulse 1.8s ease-in-out infinite' }} />
                    {liveCount} {liveCount === 1 ? 'match' : 'matches'} live now
                  </div>
                )}

                <h1 data-reveal="headline" style={{ fontSize: 'clamp(44px, 5vw, 72px)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.025em', maxWidth: '13ch', margin: '0 0 1rem 0', color: '#FFFBEF' }}>
                  Run your tournament from first match to final.
                </h1>

                <p style={{ fontSize: 'clamp(18px, 1.4vw, 20px)', lineHeight: 1.55, color: 'rgba(255, 251, 239, 0.9)', maxWidth: '56ch', margin: '0 0 1.5rem 0' }}>
                  Set up stages, score every match live, update standings automatically, and keep verified player history in one place.
                </p>

                <div className="th-cta-row">
                  <MagneticButton>
                    <Link
                      to="/tournaments"
                      className="th-explore-btn"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        minHeight: '48px',
                        padding: '0 1.45rem',
                        borderRadius: '10px',
                        backgroundColor: '#C6F432',
                        color: '#064E3B',
                        fontWeight: 800,
                        fontSize: '0.98rem',
                        textDecoration: 'none'
                      }}
                    >
                      Explore tournaments <ArrowRight size={17} />
                    </Link>
                  </MagneticButton>
                  <PlayStoreBadge size="lg" />
                </div>
              </div>

              <div className="th-hero-phone-col" style={{ display: 'flex', justifyContent: 'center' }}>
                <PhoneFrame
                  screenKey="overview"
                  ariaLabel={PHONE_SCREEN_DESCRIPTIONS.overview}
                  reducedMotion={reducedMotion}
                  isLight={isLight}
                  showSportGlow
                >
                  <PhoneScreen mode="overview" reducedMotion={reducedMotion} isLight={isLight} />
                </PhoneFrame>
              </div>
            </div>

            <HeroBracket reducedMotion={reducedMotion} />
          </div>
        </section>

        <div className="th-container" style={{ marginTop: '-24px' }}><CourtDivider /></div>

        {/* STORY SECTIONS (Aligned to same 1240px container) */}
        <div className="th-container" style={{ paddingTop: '4rem', paddingBottom: '4rem' }}>
          <div className="th-story-grid">
            <div className="th-story-col" style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(4.5rem, 8vw, 8rem)', minWidth: 0 }}>
              {/* b. Set up stages */}
              <section data-chapter="create">
                <h2 data-reveal="headline" style={{ fontSize: 'clamp(36px, 4vw, 56px)', fontWeight: 800, lineHeight: 1.08, maxWidth: '16ch', margin: '0 0 1rem 0', color: '#FFFBEF' }}>
                  Choose how many teams advance at each stage.
                </h2>
                <p style={{ fontSize: 'clamp(18px, 1.35vw, 20px)', lineHeight: 1.55, color: 'rgba(255,251,239,0.88)', maxWidth: '56ch', margin: '0 0 1.75rem 0' }}>
                  Configure league groups, quarter finals, semi finals, and the final with clear advancing rules from day one.
                </p>
                <div className="th-inline-phone">
                  <PhoneFrame screenKey="create" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.create} reducedMotion={reducedMotion} compact isLight={isLight}>
                    <PhoneScreen mode="create" reducedMotion={reducedMotion} isLight={isLight} />
                  </PhoneFrame>
                </div>
                {/* Animated Stage Chain */}
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  {['16 League', '8 Quarter final', '4 Semi final', '2 Final'].map((chip) => (
                    <span key={chip} style={{ padding: '0.45rem 0.9rem', borderRadius: '999px', backgroundColor: 'rgba(6,78,59,0.7)', border: '1px solid rgba(198,244,50,0.45)', fontSize: '0.88rem', fontWeight: 700, color: '#FFFBEF', fontVariantNumeric: 'tabular-nums' }}>
                      {chip}
                    </span>
                  ))}
                </div>
                <TournamentPathScene progress={Math.max(0.55, storyProgress)} isLight={false} />
              </section>

              <CourtDivider />

              {/* c1. Pickleball */}
              <section data-chapter="pickleball">
                <h2 data-reveal="headline" style={{ fontSize: 'clamp(36px, 4vw, 56px)', fontWeight: 800, lineHeight: 1.08, maxWidth: '16ch', margin: '0 0 1rem 0', color: '#FFFBEF' }}>
                  Score every rally, with serve and receive shown clearly.
                </h2>
                <p style={{ fontSize: 'clamp(18px, 1.35vw, 20px)', lineHeight: 1.55, color: 'rgba(255,251,239,0.88)', maxWidth: '56ch', margin: '0 0 1.75rem 0' }}>
                  Tap once per rally to update side-outs, server rotation, and game scores across web, mobile, and court displays.
                </p>
                <div className="th-inline-phone">
                  <PhoneFrame screenKey="pickleball" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.pickleball} reducedMotion={reducedMotion} compact isLight={isLight}>
                    <PhoneScreen mode="pickleball" reducedMotion={reducedMotion} isLight={isLight} />
                  </PhoneFrame>
                </div>
                <PickleballCourtScene reducedMotion={reducedMotion} />
              </section>

              {/* c2. Cricket */}
              <section data-chapter="cricket">
                <h2 data-reveal="headline" style={{ fontSize: 'clamp(36px, 4vw, 56px)', fontWeight: 800, lineHeight: 1.08, maxWidth: '16ch', margin: '0 0 1rem 0', color: '#FFFBEF' }}>
                  Every delivery, boundary, and over in real time.
                </h2>
                <p style={{ fontSize: 'clamp(18px, 1.35vw, 20px)', lineHeight: 1.55, color: 'rgba(255,251,239,0.88)', maxWidth: '56ch', margin: '0 0 1.75rem 0' }}>
                  Record runs, wickets, extras, and over summaries live while batting and bowling leaderboards update automatically.
                </p>
                <div className="th-inline-phone">
                  <PhoneFrame screenKey="cricket" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.cricket} reducedMotion={reducedMotion} compact isLight={isLight}>
                    <PhoneScreen mode="cricket" reducedMotion={reducedMotion} isLight={isLight} />
                  </PhoneFrame>
                </div>
                <CricketGroundScene reducedMotion={reducedMotion} />
              </section>

              <CourtDivider />

              {/* d. Standings */}
              <section data-chapter="standings">
                <h2 data-reveal="headline" style={{ fontSize: 'clamp(36px, 4vw, 56px)', fontWeight: 800, lineHeight: 1.08, maxWidth: '16ch', margin: '0 0 1rem 0', color: '#FFFBEF' }}>
                  Standings reorder the moment a match finishes.
                </h2>
                <p style={{ fontSize: 'clamp(18px, 1.35vw, 20px)', lineHeight: 1.55, color: 'rgba(255,251,239,0.88)', maxWidth: '56ch', margin: '0 0 1.5rem 0' }}>
                  Points, net run rate, point differentials, and qualification lines recalculate automatically so everyone sees who advances.
                </p>
                <div className="th-inline-phone">
                  <PhoneFrame screenKey="standings" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.standings} reducedMotion={reducedMotion} compact isLight={isLight}>
                    <PhoneScreen mode="standings" reducedMotion={reducedMotion} isLight={isLight} />
                  </PhoneFrame>
                </div>
                <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem', padding: '0.7rem 1rem', borderRadius: '12px', backgroundColor: 'rgba(6,78,59,0.82)', border: '1px solid #C6F432', color: '#FFFBEF', fontSize: '0.92rem', fontWeight: 700 }}>
                    <CheckCircle2 size={17} color="#C6F432" /> Dihor Daredevils qualified for Semi final
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.7rem 1rem', borderRadius: '12px', backgroundColor: 'rgba(6,78,59,0.72)', border: '1px solid rgba(255,251,239,0.28)', color: '#C6F432', fontSize: '0.92rem', fontWeight: 800 }}>
                    <TrendingUp size={17} /> #3 → #2 Rank up
                  </div>
                </div>
              </section>

              {/* e. Knockout Bracket */}
              <section data-chapter="bracket">
                <h2 data-reveal="headline" style={{ fontSize: 'clamp(36px, 4vw, 56px)', fontWeight: 800, lineHeight: 1.08, maxWidth: '16ch', margin: '0 0 1rem 0', color: '#FFFBEF' }}>
                  Knockout ties fill in round by round.
                </h2>
                <p style={{ fontSize: 'clamp(18px, 1.35vw, 20px)', lineHeight: 1.55, color: 'rgba(255,251,239,0.88)', maxWidth: '56ch', margin: '0 0 1.25rem 0' }}>
                  Confirmed winners advance cleanly from quarter finals into semi finals and the grand final with zero manual spreadsheets.
                </p>
                <div className="th-inline-phone">
                  <PhoneFrame screenKey="bracket" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.bracket} reducedMotion={reducedMotion} compact isLight={isLight}>
                    <PhoneScreen mode="bracket" reducedMotion={reducedMotion} isLight={isLight} />
                  </PhoneFrame>
                </div>
                <HeroBracket reducedMotion={reducedMotion} />
              </section>

              <CourtDivider />

              {/* f. Champion */}
              <section data-chapter="champion">
                <h2 data-reveal="headline" style={{ fontSize: 'clamp(36px, 4vw, 56px)', fontWeight: 800, lineHeight: 1.08, maxWidth: '16ch', margin: '0 0 1rem 0', color: '#FFFBEF' }}>
                  Crown the champion and publish final results.
                </h2>
                <p style={{ fontSize: 'clamp(18px, 1.35vw, 20px)', lineHeight: 1.55, color: 'rgba(255,251,239,0.88)', maxWidth: '56ch', margin: 0 }}>
                  Final standings lock automatically with Champion, Runner-up, and Third place podiums ready to share.
                </p>
                <div className="th-inline-phone">
                  <PhoneFrame screenKey="champion" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.champion} reducedMotion={reducedMotion} compact isLight={isLight}>
                    <PhoneScreen mode="champion" reducedMotion={reducedMotion} isLight={isLight} />
                  </PhoneFrame>
                </div>
              </section>

              {/* g. Player Profile */}
              <section data-chapter="profile">
                <h2 data-reveal="headline" style={{ fontSize: 'clamp(36px, 4vw, 56px)', fontWeight: 800, lineHeight: 1.08, maxWidth: '16ch', margin: '0 0 1rem 0', color: '#FFFBEF' }}>
                  Every match stays on the player profile.
                </h2>
                <p style={{ fontSize: 'clamp(18px, 1.35vw, 20px)', lineHeight: 1.55, color: 'rgba(255,251,239,0.88)', maxWidth: '56ch', margin: '0 0 1.5rem 0' }}>
                  Career runs, wickets, team records, awards, and match-by-match history stay linked across every tournament.
                </p>
                <div className="th-inline-phone">
                  <PhoneFrame screenKey="profile" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.profile} reducedMotion={reducedMotion} compact isLight={isLight}>
                    <PhoneScreen mode="profile" reducedMotion={reducedMotion} isLight={isLight} storyProgress={storyProgress} />
                  </PhoneFrame>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {[
                    { icon: <Star size={15} color="#FFB020" />, label: 'Player of the Match' },
                    { icon: <Award size={15} color="#C6F432" />, label: 'Highest score' },
                    { icon: <Trophy size={15} color="#FFB020" />, label: 'Champion' }
                  ].map((b) => (
                    <span key={b.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 0.95rem', borderRadius: '999px', backgroundColor: 'rgba(6,78,59,0.78)', border: '1px solid rgba(255,251,239,0.28)', fontSize: '0.88rem', fontWeight: 700, color: '#FFFBEF' }}>
                      {b.icon} {b.label}
                    </span>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Sticky Flagship Phone */}
            <div className="th-sticky-rail">
              <PhoneFrame
                screenKey={activeScreen}
                ariaLabel={PHONE_SCREEN_DESCRIPTIONS[activeScreen] || PHONE_SCREEN_DESCRIPTIONS.overview}
                reducedMotion={reducedMotion}
                isLight={isLight}
                showSportGlow
              >
                <PhoneScreen
                  mode={activeScreen}
                  reducedMotion={reducedMotion}
                  isLight={isLight}
                  storyProgress={storyProgress}
                />
              </PhoneFrame>
            </div>
          </div>
        </div>

        {/* g. Supported Sports (Translucent pills on the green backdrop) */}
        <section style={{ padding: '2.5rem 0', borderTop: '1px solid rgba(255,251,239,0.2)', borderBottom: '1px solid rgba(255,251,239,0.2)' }}>
          <div className="th-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem' }}>
            <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#FFFBEF' }}>Supported sports</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {sports.map((name) => (
                <span
                  key={name}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.45rem 0.9rem',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(6, 78, 59, 0.58)',
                    border: '1px solid rgba(255, 251, 239, 0.24)',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    color: '#FFFBEF'
                  }}
                >
                  <SportPillIcon name={name} /> {name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* h. Bright Lime-to-Emerald Download Panel */}
        <section style={{ padding: '4rem 0' }}>
          <div className="th-container">
            <div
              style={{
                borderRadius: '24px',
                padding: 'clamp(2rem, 4vw, 3.25rem)',
                background: 'linear-gradient(135deg, #C6F432 0%, #0E9F6E 100%)',
                color: '#064E3B',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                gap: '2.5rem',
                alignItems: 'center'
              }}
            >
              <div>
                <h2 style={{ fontSize: 'clamp(36px, 4vw, 52px)', fontWeight: 900, lineHeight: 1.06, margin: '0 0 0.85rem 0', color: '#064E3B' }}>
                  Download the app
                </h2>
                <p style={{ fontSize: '1.125rem', lineHeight: 1.55, color: '#064E3B', fontWeight: 600, margin: '0 0 1.75rem 0', maxWidth: '50ch' }}>
                  Score matches courtside, update tournament brackets live, and follow every team from group stage to final.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap' }}>
                  <PlayStoreBadge size="lg" />
                  <MagneticButton>
                    <Link
                      to="/tournaments"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        minHeight: '48px',
                        padding: '0 1.4rem',
                        borderRadius: '10px',
                        backgroundColor: '#064E3B',
                        color: '#FFFBEF',
                        fontWeight: 800,
                        fontSize: '0.98rem',
                        textDecoration: 'none'
                      }}
                    >
                      Explore tournaments <ArrowRight size={17} />
                    </Link>
                  </MagneticButton>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.25rem', flexWrap: 'wrap', maxWidth: '100%', overflow: 'hidden' }}>
                <div className="th-dl-phones">
                  <div style={{ transform: 'scale(0.62)', transformOrigin: 'center right', marginRight: '-72px', zIndex: 1 }}>
                    <PhoneFrame screenKey="pickleball" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.pickleball} reducedMotion compact isLight>
                      <PhoneScreen mode="pickleball" reducedMotion isLight />
                    </PhoneFrame>
                  </div>
                  <div style={{ transform: 'scale(0.68)', transformOrigin: 'center', zIndex: 2 }}>
                    <PhoneFrame screenKey="standings" ariaLabel={PHONE_SCREEN_DESCRIPTIONS.standings} reducedMotion compact isLight>
                      <PhoneScreen mode="standings" reducedMotion isLight />
                    </PhoneFrame>
                  </div>
                </div>
                <QrCode size={116} />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
