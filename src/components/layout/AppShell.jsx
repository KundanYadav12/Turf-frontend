'use client';
import React from 'react';
import { usePathname } from 'next/navigation';
import Navbar from '../common/Navbar';
import Footer from '../common/Footer';

export default function AppShell({ children }) {
  const pathname = usePathname() || '';

  // Suppress navbar on fullscreen display/scorer/broadcast views
  const isDisplayRoute =
    pathname.startsWith('/display') ||
    pathname.startsWith('/tv') ||
    (pathname.includes('/auction') && pathname.endsWith('/live')) ||
    pathname.endsWith('/scorer') ||
    pathname.endsWith('/pickleball-scorer') ||
    pathname.endsWith('/overlay') ||
    pathname.endsWith('/watch');

  if (isDisplayRoute) {
    const isStrictTvDisplay =
      pathname.startsWith('/display') ||
      pathname.startsWith('/tv') ||
      pathname.endsWith('/overlay');

    if (isStrictTvDisplay) {
      return (
        <div
          style={{
            minHeight: 0,
            height: '100dvh',
            maxHeight: '100dvh',
            overflow: 'hidden',
            margin: 0,
            padding: 0
          }}
        >
          <main style={{ height: '100%', overflow: 'hidden' }}>
            {children}
          </main>
        </div>
      );
    }

    // Scorer consoles, auction live, and stream watch pages:
    // Suppress global sidebar/navbar but allow full vertical scrolling up and down
    return (
      <div
        style={{
          minHeight: '100vh',
          width: '100%',
          overflowX: 'hidden',
          margin: 0,
          padding: 0,
          background: 'var(--bg-page, #090d16)',
          color: 'var(--text-main, #f8fafc)'
        }}
      >
        <main
          style={{
            minHeight: '100vh',
            width: '100%',
            overflowX: 'hidden'
          }}
        >
          {children}
        </main>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        background: 'var(--bg-page, #090d16)',
        color: 'var(--text-main, #f8fafc)',
        overflowX: 'clip'
      }}
    >
      <Navbar />
      <main
        style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            minWidth: 0,
            maxWidth: '100%',
            width: '100%',
            overflowX: 'clip'
          }}
        >
          {children}
        </main>
        {/* Suppress footer on viewport-filling chat interface */}
        {!pathname.startsWith('/chat') && <Footer />}
    </div>
  );
}
