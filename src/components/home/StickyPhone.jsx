'use client';
import React from 'react';
import PhoneScreen from './PhoneScreen';

const SCREEN_DESCRIPTIONS = {
  scorer: 'Live pickleball scorer showing Andheri Aces 10, Bandra Smashers 7, serve indicator, and +1 Point control.',
  cricket: 'Live cricket scorecard showing Dihor Daredevils innings, runs, overs, this-over ball dots, and current batters.',
  standings: 'Tournament standings table with top 2 teams highlighted as Qualified in green and remaining teams muted as Eliminated.',
  profile: 'Player profile showing career matches, runs, wickets, recent match history, and earned milestone badges.'
};

export default function StickyPhone({ activeScreen = 'scorer', reducedMotion = false, isLight = true, compact = false }) {
  const width = compact ? 260 : 292;
  const height = compact ? 450 : 510;

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: '34px',
        padding: '10px',
        backgroundColor: '#0f172a',
        border: '3px solid #334155',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        margin: '0 auto'
      }}
      role="img"
      aria-label={SCREEN_DESCRIPTIONS[activeScreen] || SCREEN_DESCRIPTIONS.scorer}
    >
      {/* Speaker / Notch bar */}
      <div style={{ width: '76px', height: '14px', borderRadius: '999px', backgroundColor: '#1e293b', margin: '2px auto 8px auto' }} aria-hidden="true" />
      <div
        style={{
          flex: 1,
          borderRadius: '24px',
          overflow: 'hidden',
          backgroundColor: isLight ? '#f8fafc' : '#1e293b'
        }}
      >
        <PhoneScreen mode={activeScreen} reducedMotion={reducedMotion} isLight={isLight} />
      </div>
    </div>
  );
}

