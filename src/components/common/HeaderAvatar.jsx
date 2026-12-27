'use client';
import React, { useState, useEffect, useMemo } from 'react';

const AVATAR_PALETTE = [
  '#059669', '#0d9488', '#0284c7', '#2563eb',
  '#7c3aed', '#db2777', '#d97706', '#dc2626'
];

export function getAvatarColor(userId) {
  const str = String(userId ?? '0');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function getInitials(fullName) {
  const cleaned = String(fullName || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
}

const HeaderAvatar = React.forwardRef(function HeaderAvatar(
  { user, isOpen = false, onClick },
  ref
) {
  const photoUrl = user?.photoThumbnail || user?.profilePhoto || user?.profile_photo || user?.avatarUrl || '';
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const fullName = user?.fullName || user?.full_name || 'User';
  const initials = useMemo(() => getInitials(fullName), [fullName]);
  const bgColor = useMemo(() => getAvatarColor(user?.id), [user?.id]);

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      aria-label={`Account menu, ${fullName}`}
      title={fullName}
      style={{
        width: '44px',
        height: '44px',
        padding: '2px',
        borderRadius: '9999px',
        border: 'none',
        background: 'transparent',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        flexShrink: 0
      }}
    >
      <span
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '9999px',
          border: '2px solid #059669',
          overflow: 'hidden',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: photoUrl && !imgError ? '#f1f5f9' : bgColor,
          color: '#ffffff',
          fontWeight: 800,
          fontSize: '0.85rem',
          letterSpacing: '0.02em'
        }}
      >
        {photoUrl && !imgError ? (
          <img
            src={photoUrl}
            alt={fullName}
            loading="lazy"
            onError={() => setImgError(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block'
            }}
          />
        ) : (
          initials
        )}
      </span>
    </button>
  );
});

export default HeaderAvatar;

