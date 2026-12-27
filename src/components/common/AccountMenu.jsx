'use client';
import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { User, Calendar, MessageSquare, LayoutDashboard, Shield, LogOut } from 'lucide-react';
import { getAvatarColor, getInitials } from './HeaderAvatar';

const ROLE_LABELS = {
  SUPER_ADMIN: 'Super admin',
  ADMIN: 'Admin',
  VENUE_OWNER: 'Venue owner',
  VENUE_STAFF: 'Venue staff',
  SCORER: 'Official scorer',
  PLAYER: 'Player'
};

export default function AccountMenu({
  user,
  isOpen,
  onClose,
  onLogout,
  showMyBookings = true,
  isLight = true,
  triggerRef
}) {
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        triggerRef?.current?.focus?.();
      }
    };
    const handleClickOutside = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        !triggerRef?.current?.contains(e.target)
      ) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen || !user) return null;

  const fullName = user?.fullName || user?.full_name || 'User';
  const roleKey = String(user?.role || 'PLAYER').toUpperCase();
  const roleLabel = ROLE_LABELS[roleKey] || 'Player';
  const photoUrl = user?.photoThumbnail || user?.profilePhoto || user?.profile_photo || user?.avatarUrl || '';
  const isAdmin = roleKey === 'ADMIN' || roleKey === 'SUPER_ADMIN';
  const isOwner = roleKey === 'VENUE_OWNER' || isAdmin;

  const itemStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    padding: '0.6rem 0.75rem',
    minHeight: '44px',
    borderRadius: '8px',
    fontSize: '0.86rem',
    fontWeight: 600,
    color: isLight ? '#0f172a' : '#f8fafc',
    textDecoration: 'none',
    width: '100%',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    textAlign: 'left'
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Account options"
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        right: 0,
        width: '264px',
        backgroundColor: isLight ? '#ffffff' : '#0f172a',
        border: isLight ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.14)',
        borderRadius: '14px',
        boxShadow: '0 14px 32px rgba(15,23,42,0.18)',
        padding: '0.75rem',
        zIndex: 100
      }}
    >
      {/* Header summary */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', paddingBottom: '0.75rem', marginBottom: '0.5rem', borderBottom: isLight ? '1px solid #f1f5f9' : '1px solid rgba(255,255,255,0.08)' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '9999px',
            border: '2px solid #059669',
            overflow: 'hidden',
            flexShrink: 0,
            backgroundColor: photoUrl ? '#f1f5f9' : getAvatarColor(user?.id),
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '1rem'
          }}
        >
          {photoUrl ? (
            <img src={photoUrl} alt={fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            getInitials(fullName)
          )}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: '0.92rem', color: isLight ? '#0f172a' : '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {fullName}
          </div>
          {user?.username && (
            <div style={{ fontSize: '0.76rem', color: '#64748b', fontFamily: 'monospace' }}>
              @{user.username}
            </div>
          )}
          <span
            style={{
              display: 'inline-block',
              marginTop: '0.25rem',
              padding: '0.12rem 0.5rem',
              borderRadius: '9999px',
              backgroundColor: isAdmin ? 'rgba(5,150,105,0.14)' : 'rgba(15,23,42,0.08)',
              color: isAdmin ? '#059669' : (isLight ? '#334155' : '#cbd5e1'),
              fontSize: '0.7rem',
              fontWeight: 700
            }}
          >
            {roleLabel}
          </span>
        </div>
      </div>

      {/* Existing account links */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
        <Link to="/profile" role="menuitem" onClick={onClose} style={itemStyle}>
          <User size={15} color="#059669" /> My Profile
        </Link>
        {showMyBookings !== false && (
          <Link to="/my-bookings" role="menuitem" onClick={onClose} style={itemStyle}>
            <Calendar size={15} color="#059669" /> My Bookings
          </Link>
        )}
        <Link to="/chat" role="menuitem" onClick={onClose} style={itemStyle}>
          <MessageSquare size={15} color="#059669" /> Chat
        </Link>
        {isOwner && (
          <Link to="/owner/dashboard" role="menuitem" onClick={onClose} style={itemStyle}>
            <LayoutDashboard size={15} color="#059669" /> Owner Dashboard
          </Link>
        )}
        {isAdmin && (
          <Link to="/admin/dashboard" role="menuitem" onClick={onClose} style={itemStyle}>
            <Shield size={15} color="#059669" /> Admin Portal
          </Link>
        )}
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onLogout();
          }}
          style={{ ...itemStyle, color: '#dc2626', marginTop: '0.25rem', borderTop: isLight ? '1px solid #f1f5f9' : '1px solid rgba(255,255,255,0.08)', borderRadius: '0 0 8px 8px' }}
        >
          <LogOut size={15} color="#dc2626" /> Logout
        </button>
      </div>
    </div>
  );
}

