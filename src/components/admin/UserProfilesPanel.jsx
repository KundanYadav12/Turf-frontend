'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, Search, Eye, X, ExternalLink } from 'lucide-react';
import API from '../../services/api';

const ROLE_FILTERS = ['ALL', 'PLAYER', 'VENUE_OWNER', 'ADMIN'];

export default function UserProfilesPanel({ users = [] }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const filtered = (users || []).filter((u) => {
    if (roleFilter !== 'ALL' && String(u.role || 'PLAYER').toUpperCase() !== roleFilter) {
      return false;
    }
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      String(u.fullName || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q) ||
      String(u.phone || '').toLowerCase().includes(q) ||
      String(u.username || '').toLowerCase().includes(q)
    );
  });

  const handleOpenProfile = async (userRow) => {
    setSelectedProfile(userRow);
    setLoadingProfile(true);
    try {
      const res = await API.get(`/admin/users/${userRow.id}/profile`);
      if (res?.data?.success && res.data.data) {
        setSelectedProfile(res.data.data);
      }
    } catch (e) {
    } finally {
      setLoadingProfile(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: 'clamp(1rem, 2.5vw, 1.5rem)', borderRadius: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={20} color="#10b981" /> Registered Users &amp; Profiles ({filtered.length})
        </h3>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <input
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              style={{ width: 240 }}
            />
          </div>
          {ROLE_FILTERS.map((rf) => (
            <button
              key={rf}
              type="button"
              className="btn btn-sm"
              onClick={() => setRoleFilter(rf)}
              style={{
                background: roleFilter === rf ? '#10b981' : 'transparent',
                color: roleFilter === rf ? '#fff' : 'var(--text-heading)',
                border: '1px solid var(--border-color)'
              }}
            >
              {rf}
            </button>
          ))}
        </div>
      </div>

      <div className="table-responsive">
        <table className="data-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
              <th>Profile</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <td style={{ fontWeight: 700 }}>{u.fullName || 'Unnamed'}</td>
                <td>{u.email}</td>
                <td>{u.phone || '—'}</td>
                <td>{u.role || 'PLAYER'}</td>
                <td>{u.status || 'ACTIVE'}</td>
                <td>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleOpenProfile(u)}>
                    <Eye size={14} /> View Profile
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedProfile && (
        <div
          onClick={() => setSelectedProfile(null)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 520, maxHeight: '85vh', overflowY: 'auto', backgroundColor: 'var(--bg-primary, #fff)', borderRadius: 16, padding: 20 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h4 style={{ margin: 0 }}>User Profile</h4>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedProfile(null)}>
                <X size={16} />
              </button>
            </div>

            {loadingProfile && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading full profile…</p>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.88rem' }}>
              {[
                ['User ID', selectedProfile.id],
                ['Full Name', selectedProfile.fullName || '—'],
                ['Username', selectedProfile.username ? `@${selectedProfile.username}` : '—'],
                ['Email', selectedProfile.email || '—'],
                ['Phone', selectedProfile.phone || '—'],
                ['Role', selectedProfile.role || 'PLAYER'],
                ['Status', selectedProfile.status || 'ACTIVE'],
                ['Location', [selectedProfile.city, selectedProfile.state, selectedProfile.country].filter(Boolean).join(', ') || '—'],
                ['Primary Sport', selectedProfile.primarySportSlug || '—'],
                ['Position', selectedProfile.primaryPosition || '—'],
                ['Jersey #', selectedProfile.jerseyNumber || '—'],
                ['Registered', selectedProfile.createdAt ? new Date(selectedProfile.createdAt).toLocaleString() : '—'],
                ['Last Login', selectedProfile.lastLoginAt ? new Date(selectedProfile.lastLoginAt).toLocaleString() : '—']
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: 6 }}>
                  <strong style={{ color: 'var(--text-muted)' }}>{k}</strong>
                  <span>{String(v)}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const id = selectedProfile.id;
                  setSelectedProfile(null);
                  router.push(`/players/${id}`);
                }}
              >
                <ExternalLink size={14} /> Open Full Sports Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

