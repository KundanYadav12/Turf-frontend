'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../../features/auth/authSlice';
import { clearTeamState } from '../../features/team/teamSlice';
import { toggleTheme } from '../../features/theme/themeSlice';
import {
  Trophy, MapPin, User, LogOut, LayoutDashboard, Calendar, Shield,
  Sun, Moon, Menu, X, Users, MessageSquare, Tv, MonitorPlay, ChevronDown
} from 'lucide-react';
import NotificationCenter from './NotificationCenter';
import HeaderAvatar from './HeaderAvatar';
import AccountMenu from './AccountMenu';
import { PLAY_STORE_URL } from '../../lib/appConfig';
import { useBranding } from '../providers/BrandingProvider';
import chatService from '../../services/chatService';

const Navbar = () => {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { mode } = useSelector((state) => state.theme);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { appName, logoUrl, showExploreVenues, showMyBookings } = useBranding();

  const [isMounted, setIsMounted] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // 'tournaments' | 'hub' | 'broadcast' | 'manage' | null
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef(null);
  const avatarTriggerRef = useRef(null);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      setScrolled(y > 16);
      if (y > 96 && y > lastScrollYRef.current + 6) {
        setHeaderHidden(true);
      } else if (y < lastScrollYRef.current - 6 || y <= 40) {
        setHeaderHidden(false);
      }
      lastScrollYRef.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const userRole = useMemo(() => {
    if (!isAuthenticated || !user) return 'GUEST';
    return String(user.role || 'PLAYER').toUpperCase();
  }, [isAuthenticated, user]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadChatCount(0);
      return;
    }
    let active = true;
    chatService.getUnreadTotal?.()
      .then((res) => {
        if (active && res?.data?.total != null) setUnreadChatCount(Number(res.data.total) || 0);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [isAuthenticated]);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearTeamState());
    navigate('/login');
  };

  const handleThemeToggle = () => {
    dispatch(toggleTheme());
  };

  const isLight = mode === 'light';
  const canBroadcast = ['VENUE_OWNER', 'ADMIN', 'SUPER_ADMIN', 'SCORER', 'PLAYER'].includes(userRole);
  const canSignage = ['VENUE_OWNER', 'ADMIN', 'SUPER_ADMIN', 'SCORER'].includes(userRole);
  const canManage = ['VENUE_OWNER', 'ADMIN', 'SUPER_ADMIN'].includes(userRole);
  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(userRole);

  const dropdownStyle = {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    left: 0,
    minWidth: '210px',
    backgroundColor: isLight ? '#ffffff' : '#0f172a',
    border: isLight ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.12)',
    borderRadius: '12px',
    boxShadow: '0 12px 28px rgba(15,23,42,0.14)',
    padding: '0.45rem',
    zIndex: 90,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem'
  };

  const dropdownItemStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.6rem',
    padding: '0.55rem 0.75rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: isLight ? '#0f172a' : '#f8fafc',
    textDecoration: 'none',
    transition: 'background 0.15s ease'
  };

  const triggerBtnStyle = (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 0.85rem',
    minHeight: '44px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: active ? (isLight ? '#ecfdf5' : 'rgba(16,185,129,0.15)') : 'transparent',
    color: active ? '#059669' : 'var(--text-main, #0f172a)',
    fontWeight: 600,
    fontSize: '0.88rem',
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  });

  return (
    <>
      <nav
        className="navbar"
        ref={navRef}
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 60,
          transform: headerHidden ? 'translateY(-100%)' : 'translateY(0)',
          transition: 'transform 0.24s ease, backdrop-filter 0.24s ease, background-color 0.24s ease',
          backdropFilter: scrolled ? 'blur(12px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(12px)' : 'none'
        }}
      >
        <div className="container nav-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingLeft: '10px', paddingRight: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 1, minWidth: 0 }}>
            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              className="btn btn-ghost btn-sm mobile-sidebar-toggle-btn"
              style={{
                width: '40px',
                height: '40px',
                minWidth: '40px',
                minHeight: '40px',
                flexShrink: 0,
                padding: 0,
                borderRadius: '10px',
                color: 'var(--text-main, #0f172a)',
                border: '1px solid var(--border-color, #e2e8f0)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Open navigation menu"
              aria-label="Open navigation menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* Brand Logo */}
            <Link to="/" className="brand-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', textDecoration: 'none' }}>
              <img
                src={logoUrl || '/logo.png'}
                alt={`${appName} Logo`}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '10px',
                  objectFit: 'contain',
                  boxShadow: '0 0 14px rgba(18, 32, 69, 0.25)',
                  flexShrink: 0
                }}
              />
              <span style={{ fontWeight: 900, fontSize: 'clamp(1rem, 3.6vw, 1.22rem)', letterSpacing: '-0.02em', color: 'var(--text-main, #0f172a)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{appName}</span>
            </Link>
          </div>

          {/* Desktop Navigation with Dropdowns (Centered with even spacing) */}
          <div className="nav-links-desktop" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '0.5rem', listStyle: 'none', margin: 0, padding: 0 }}>
            {isMounted && showExploreVenues !== false && (
              <Link
                to="/"
                className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
                style={triggerBtnStyle(location.pathname === '/')}
              >
                <MapPin size={15} /> Explore Venues
              </Link>
            )}

            {/* Tournaments Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'tournaments' ? null : 'tournaments'))}
                style={triggerBtnStyle(location.pathname.startsWith('/tournaments') || openMenu === 'tournaments')}
              >
                <Trophy size={15} /> Tournaments <ChevronDown size={14} />
              </button>
              {openMenu === 'tournaments' && (
                <div style={dropdownStyle}>
                  <Link to="/tournaments" style={dropdownItemStyle}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Trophy size={14} color="#059669" /> All Leagues</span>
                  </Link>
                  <Link to="/tournaments?filter=live" style={dropdownItemStyle}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Tv size={14} color="#dc2626" /> Live Matches</span>
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/teams"
              className={`nav-link ${location.pathname.startsWith('/teams') ? 'active' : ''}`}
              style={triggerBtnStyle(location.pathname.startsWith('/teams'))}
            >
              <Users size={15} /> Teams
            </Link>

            {/* Overview / My Hub Dropdown (Authenticated) */}
            {isMounted && isAuthenticated && (
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'hub' ? null : 'hub'))}
                  style={triggerBtnStyle(
                    location.pathname.startsWith('/profile') ||
                    location.pathname.startsWith('/my-bookings') ||
                    location.pathname.startsWith('/chat') ||
                    openMenu === 'hub'
                  )}
                >
                  <User size={15} /> My Hub
                  {unreadChatCount > 0 && (
                    <span style={{ backgroundColor: '#059669', color: '#fff', fontSize: '0.68rem', fontWeight: 800, padding: '1px 6px', borderRadius: '999px' }}>
                      {unreadChatCount}
                    </span>
                  )}
                  <ChevronDown size={14} />
                </button>
                {openMenu === 'hub' && (
                  <div style={dropdownStyle}>
                    <Link to="/profile" style={dropdownItemStyle}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><User size={14} color="#059669" /> My Profile</span>
                    </Link>
                    {showMyBookings !== false && (
                      <Link to="/my-bookings" style={dropdownItemStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Calendar size={14} color="#059669" /> My Bookings</span>
                      </Link>
                    )}
                    <Link to="/chat" style={dropdownItemStyle}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><MessageSquare size={14} color="#059669" /> Chat</span>
                      {unreadChatCount > 0 && (
                        <span style={{ backgroundColor: '#059669', color: '#fff', fontSize: '0.7rem', fontWeight: 800, padding: '1px 6px', borderRadius: '999px' }}>
                          {unreadChatCount}
                        </span>
                      )}
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Broadcast & Display Dropdown */}
            {isMounted && isAuthenticated && canBroadcast && (
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'broadcast' ? null : 'broadcast'))}
                  style={triggerBtnStyle(location.pathname.startsWith('/tv') || openMenu === 'broadcast')}
                >
                  <Tv size={15} /> Broadcast <ChevronDown size={14} />
                </button>
                {openMenu === 'broadcast' && (
                  <div style={dropdownStyle}>
                    <Link to="/tv" style={dropdownItemStyle}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Tv size={14} color="#059669" /> Smart TV Mode</span>
                    </Link>
                    {canSignage && (
                      <Link to="/tv-emulator" style={dropdownItemStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><MonitorPlay size={14} color="#059669" /> Signage Emulator</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Management Dropdown (Owner / Admin) */}
            {isMounted && isAuthenticated && canManage && (
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'manage' ? null : 'manage'))}
                  style={triggerBtnStyle(
                    location.pathname.startsWith('/owner') ||
                    location.pathname.startsWith('/admin') ||
                    openMenu === 'manage'
                  )}
                >
                  <LayoutDashboard size={15} /> Manage <ChevronDown size={14} />
                </button>
                {openMenu === 'manage' && (
                  <div style={dropdownStyle}>
                    <Link to="/owner/dashboard" style={dropdownItemStyle}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><LayoutDashboard size={14} color="#059669" /> Owner Dashboard</span>
                    </Link>
                    <Link to="/owner/calendar" style={dropdownItemStyle}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Calendar size={14} color="#059669" /> Court Calendar</span>
                    </Link>
                    {isAdmin && (
                      <Link to="/admin/dashboard" style={dropdownItemStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Shield size={14} color="#059669" /> Admin Portal</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right side: Play Store Logo + Theme toggle + Notifications + Avatar + Logout (40px, 8px gap) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            {/* Google Play Store Logo */}
            {PLAY_STORE_URL ? (
              <a
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="theme-btn"
                title="Download Android App on Google Play"
                aria-label="Download Android App on Google Play"
                style={{
                  width: '40px',
                  height: '40px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textDecoration: 'none',
                  flexShrink: 0
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.46-1.2V3.014c0-.466.174-.9.46-1.2z" />
                  <path fill="#34A853" d="M17.27 8.523L13.793 12l3.477 3.477 3.92-2.238c.78-.445.78-1.573 0-2.018l-3.92-2.698z" />
                  <path fill="#FBBC05" d="M3.61 22.186L13.793 12l3.477 3.477-11.98 6.84c-.62.354-1.356.256-1.68-.131z" />
                  <path fill="#EA4335" d="M17.27 8.523L5.29 1.683c-.62-.354-1.356-.256-1.68.131L13.793 12l3.477-3.477z" />
                </svg>
              </a>
            ) : null}

            {/* Theme Toggle */}
            <button
              id="theme-toggle-btn"
              onClick={handleThemeToggle}
              className="theme-btn"
              title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              aria-label="Toggle theme"
              style={{ width: '40px', height: '40px', position: 'relative', overflow: 'hidden', flexShrink: 0 }}
            >
              <span style={{
                position: 'absolute',
                transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s',
                transform: isLight ? 'translateY(0) scale(1)' : 'translateY(-24px) scale(0)',
                opacity: isLight ? 1 : 0
              }}>
                <Sun size={18} />
              </span>
              <span style={{
                position: 'absolute',
                transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s',
                transform: isLight ? 'translateY(24px) scale(0)' : 'translateY(0) scale(1)',
                opacity: isLight ? 0 : 1
              }}>
                <Moon size={18} />
              </span>
            </button>

            {isMounted && isAuthenticated && <NotificationCenter />}

            {isMounted && isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
                <HeaderAvatar
                  ref={avatarTriggerRef}
                  user={user}
                  isOpen={accountMenuOpen}
                  onClick={() => {
                    setOpenMenu(null);
                    setAccountMenuOpen((p) => !p);
                  }}
                />
                <AccountMenu
                  user={user}
                  isOpen={accountMenuOpen}
                  onClose={() => setAccountMenuOpen(false)}
                  onLogout={handleLogout}
                  showMyBookings={showMyBookings}
                  isLight={isLight}
                  triggerRef={avatarTriggerRef}
                />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-secondary btn-sm nav-auth-desktop"
                  title="Logout"
                  aria-label="Logout"
                  style={{ width: '40px', height: '40px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px', flexShrink: 0 }}
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className="nav-auth-desktop" style={{ display: 'flex', gap: '8px' }}>
                <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
              </div>
            )}
          </div>
        </div>

        {/* Responsive Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div
            style={{
              backgroundColor: isLight ? '#ffffff' : '#0f172a',
              borderTop: isLight ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.1)',
              padding: '0.85rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem'
            }}
          >
            {isMounted && showExploreVenues !== false && (
              <Link to="/" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><MapPin size={15} color="#059669" /> Explore Venues</span></Link>
            )}
            <Link to="/tournaments" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Trophy size={15} color="#059669" /> All Leagues</span></Link>
            <Link to="/tournaments?filter=live" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Tv size={15} color="#dc2626" /> Live Matches</span></Link>
            <Link to="/teams" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Users size={15} color="#059669" /> Teams</span></Link>

            {isMounted && isAuthenticated ? (
              <>
                <Link to="/profile" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><User size={15} color="#059669" /> My Profile</span></Link>
                {showMyBookings !== false && (
                  <Link to="/my-bookings" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Calendar size={15} color="#059669" /> My Bookings</span></Link>
                )}
                <Link to="/chat" style={dropdownItemStyle}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><MessageSquare size={15} color="#059669" /> Chat</span>
                  {unreadChatCount > 0 && <span style={{ backgroundColor: '#059669', color: '#fff', fontSize: '0.7rem', padding: '1px 6px', borderRadius: '999px' }}>{unreadChatCount}</span>}
                </Link>
                {canBroadcast && (
                  <Link to="/tv" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Tv size={15} color="#059669" /> Smart TV Mode</span></Link>
                )}
                {canSignage && (
                  <Link to="/tv-emulator" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><MonitorPlay size={15} color="#059669" /> Signage Emulator</span></Link>
                )}
                {canManage && (
                  <>
                    <Link to="/owner/dashboard" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><LayoutDashboard size={15} color="#059669" /> Owner Dashboard</span></Link>
                    <Link to="/owner/calendar" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Calendar size={15} color="#059669" /> Court Calendar</span></Link>
                  </>
                )}
                {isAdmin && (
                  <Link to="/admin/dashboard" style={dropdownItemStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Shield size={15} color="#059669" /> Admin Portal</span></Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{ ...dropdownItemStyle, border: 'none', background: 'rgba(239,68,68,0.08)', color: '#dc2626', cursor: 'pointer', marginTop: '0.25rem' }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><LogOut size={15} /> Logout</span>
                </button>
              </>
            ) : (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem' }}>
                <Link to="/login" className="btn btn-secondary btn-sm" style={{ flex: 1, textAlign: 'center' }}>Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm" style={{ flex: 1, textAlign: 'center' }}>Register</Link>
              </div>
            )}
          </div>
        )}
      </nav>
    </>
  );
};

export default Navbar;
