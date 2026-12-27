'use client';
import React from 'react';
import { usePathname } from 'next/navigation';
import { Trophy, Sparkles } from 'lucide-react';
import { useBranding } from '../providers/BrandingProvider';
import ReduceMotionToggle from './ReduceMotionToggle';

const Footer = () => {
  const pathname = usePathname() || '';
  const { appName, logoUrl, showExploreVenues } = useBranding();
  const isTournamentWorld = pathname === '/' && showExploreVenues === false;

  return (
    <footer
      className={`footer-root${isTournamentWorld ? ' th-footer-world' : ''}`}
      style={isTournamentWorld ? {
        position: 'relative',
        zIndex: 2,
        backgroundColor: '#064E3B',
        color: '#FFFBEF',
        borderTop: '1px solid rgba(255, 251, 239, 0.24)'
      } : undefined}
    >
      {isTournamentWorld && (
        <style>{`
          .th-footer-world { --text-heading: #FFFBEF; --text-muted: rgba(255,251,239,0.84); --text-dim: rgba(255,251,239,0.75); --border-color: rgba(255,251,239,0.2); --accent-primary: #C6F432; }
          .th-footer-world .footer-link:hover { color: #C6F432 !important; }
        `}</style>
      )}
      <div className="container" style={isTournamentWorld ? { maxWidth: '1240px' } : undefined}>
        <div className="footer-grid">

          {/* Brand */}
          <div>
            <div className="brand-logo" style={{ marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <img
                src={logoUrl || "/logo.png"}
                alt={`${appName} Logo`}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '8px',
                  objectFit: 'contain',
                  boxShadow: '0 0 10px rgba(18, 32, 69, 0.3)',
                  flexShrink: 0
                }}
              />
              <span style={{ fontWeight: 800 }}>{appName}</span>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.6', maxWidth: 320, marginBottom: '0.85rem' }}>
              The complete sports booking, turf management, team organizing, and match scoring SaaS platform.
            </p>
            <div className="sports-status-chip">
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-primary)', display: 'inline-block' }} />
              <span>All Systems Operational</span>
            </div>
          </div>

          {/* Sports */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-heading)' }}>Active Sports</h4>
            <ul style={{ listStyle: 'none', color: 'var(--text-muted)', fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <li>🏏 Cricket Turfs &amp; Box Pits</li>
              <li>⚽ Football Pitches (5v5 &amp; 7v7)</li>
              <li>🏸 Synthetic Badminton Courts</li>
              <li style={{ opacity: 0.55 }}>🎾 Tennis (Coming Soon)</li>
              <li style={{ opacity: 0.55 }}>🏀 Basketball (Coming Soon)</li>
            </ul>
          </div>

          {/* Cities */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-heading)' }}>Popular Cities</h4>
            <ul style={{ listStyle: 'none', color: 'var(--text-muted)', fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <li>Mumbai</li>
              <li>Bengaluru</li>
              <li>Delhi NCR</li>
              <li>Hyderabad</li>
              <li>Pune</li>
            </ul>
          </div>

          {/* For Owners */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-heading)' }}>For Venue Owners</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.85rem', lineHeight: '1.5' }}>
              List your turf/courts, automate slot bookings, manage walk-in customers, and maximize revenue.
            </p>
            <a href="/register" className="btn btn-outline btn-sm">
              <Sparkles size={14} /> Partner With Us
            </a>
          </div>
        </div>

        {/* Bottom Bar */}
        <div suppressHydrationWarning style={{
          borderTop: '1px solid var(--border-color)',
          paddingTop: '1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          color: 'var(--text-dim)',
          fontSize: '0.8rem',
          lineHeight: 1.5
        }}>
          <div>
            © {new Date().getFullYear()} {appName} Platform. All rights reserved. Built with precision SaaS architecture.
          </div>
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <ReduceMotionToggle />
            <a href="/privacy-policy" style={{ color: 'var(--text-muted)', textDecoration: 'none' }} className="footer-link">
              Privacy Policy
            </a>
            <a href="/tv" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }} className="footer-link">
              📺 Smart TV Mode
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
