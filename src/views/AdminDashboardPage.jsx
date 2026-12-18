'use client';
import React, { useEffect, useState } from 'react';
import {
  getAdminDashboardApi,
  getUsersApi,
  updateUserStatusApi,
  getVenuesAdminApi,
  updateVenueStatusApi
} from '../services/adminService';
import { getSocket } from '../services/socket';
import { Shield, Users, Building2, DollarSign, Tv, Radio, Phone, Clock, Sparkles } from 'lucide-react';
import AdManagementPanel from '../components/admin/AdManagementPanel';
import PrivacyPolicyManagementPanel from '../components/admin/PrivacyPolicyManagementPanel';
import AccountDeletionManagementPanel from '../components/admin/AccountDeletionManagementPanel';
import TVDisplayManagementPanel from '../components/admin/TVDisplayManagementPanel';
import TournamentAnalyticsPanel from '../components/admin/TournamentAnalyticsPanel';
import AppUpdateManagementPanel from '../components/admin/AppUpdateManagementPanel';
import BrandingSettingsPanel from '../components/admin/BrandingSettingsPanel';
import SplashScreenManager from '../components/admin/SplashScreenManager';
import DatabaseExplorerPanel from '../components/admin/DatabaseExplorerPanel';
import UserProfilesPanel from '../components/admin/UserProfilesPanel';
import FeatureTogglesPanel from '../components/admin/FeatureTogglesPanel';

const tdStyle = { padding: '0.85rem 0.75rem', color: 'var(--text-main)' };
const tdBoldStyle = { ...tdStyle, fontWeight: 700, color: 'var(--text-heading)' };
const trStyle = { borderBottom: '1px solid var(--border-color)' };

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [venues, setVenues] = useState([]);
  const [activeTab, setActiveTab] = useState('OVERVIEW');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();

    // Real-time synchronization
    const socket = getSocket();
    if (!socket) return;

    const handleActiveCount = (data) => {
      if (data && typeof data.activeUsers === 'number') {
        setStats((prev) => (prev ? { ...prev, activeUsers: data.activeUsers } : prev));
      }
    };

    const handleUserRegistered = (newUser) => {
      if (!newUser) return;
      setUsers((prev) => {
        const exists = prev.some((u) => u.id === newUser.id);
        if (exists) return prev;
        return [newUser, ...prev];
      });
      setStats((prev) => (prev ? { ...prev, totalUsers: (prev.totalUsers || 0) + 1 } : prev));
    };

    const handleUserLogin = ({ user: loginUser }) => {
      if (!loginUser) return;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === loginUser.id
            ? { ...u, lastLoginAt: loginUser.lastLoginAt || new Date().toISOString() }
            : u
        )
      );
    };

    socket.on('admin:active_users_count', handleActiveCount);
    socket.on('user:registered', handleUserRegistered);
    socket.on('user:login', handleUserLogin);

    return () => {
      socket.off('admin:active_users_count', handleActiveCount);
      socket.off('user:registered', handleUserRegistered);
      socket.off('user:login', handleUserLogin);
    };
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [dashRes, usersRes, venuesRes] = await Promise.allSettled([
        getAdminDashboardApi(),
        getUsersApi(),
        getVenuesAdminApi()
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value?.success) {
        setStats(dashRes.value.data);
      } else if (dashRes.status === 'rejected') {
        console.error('Failed to load dashboard stats:', dashRes.reason);
      }

      if (usersRes.status === 'fulfilled' && usersRes.value?.success) {
        setUsers(usersRes.value.data);
      } else if (usersRes.status === 'rejected') {
        console.error('Failed to load users list:', usersRes.reason);
      }

      if (venuesRes.status === 'fulfilled' && venuesRes.value?.success) {
        setVenues(venuesRes.value.data);
      } else if (venuesRes.status === 'rejected') {
        console.error('Failed to load venues list:', venuesRes.reason);
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await updateUserStatusApi(userId, newStatus);
      if (res.success) fetchAdminData();
    } catch { alert('Failed to update user status.'); }
  };

  const handleToggleVenueStatus = async (venueId, currentStatus) => {
    const newStatus = currentStatus === 'APPROVED' ? 'REJECTED' : 'APPROVED';
    try {
      const res = await updateVenueStatusApi(venueId, newStatus);
      if (res.success) fetchAdminData();
    } catch { alert('Failed to update venue status.'); }
  };

  if (loading || !stats) {
    return (
      <div className="container" style={{ padding: 'clamp(1.5rem, 3.5vw, 3rem) clamp(0.75rem, 2.5vw, 1.5rem)' }}>
        <div style={{ marginBottom: '2rem' }}>
          <div className="skeleton-box" style={{ height: 36, width: 320, marginBottom: '0.5rem' }} />
          <div className="skeleton-box" style={{ height: 16, width: 240 }} />
        </div>
        <div className="kpi-grid" style={{ marginBottom: '2rem' }}>
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="skeleton-card" style={{ height: 110 }}>
              <div className="skeleton-box" style={{ height: 14, width: '60%' }} />
              <div className="skeleton-box" style={{ height: 32, width: '40%' }} />
            </div>
          ))}
        </div>
        <div className="skeleton-card" style={{ height: 300 }}>
          <div className="skeleton-box" style={{ height: 24, width: '30%', marginBottom: '1rem' }} />
          <div className="skeleton-box" style={{ height: 40, width: '100%', marginBottom: '0.5rem' }} />
          <div className="skeleton-box" style={{ height: 40, width: '100%', marginBottom: '0.5rem' }} />
          <div className="skeleton-box" style={{ height: 40, width: '100%' }} />
        </div>
      </div>
    );
  }

  // KPI cards config
  const kpis = [
    {
      label: 'Logged-in / Active Users',
      value: stats.activeUsers ?? 1,
      color: '#10b981',
      iconBg: 'rgba(16, 185, 129, 0.15)',
      icon: <Radio size={18} color="#10b981" />,
      liveBadge: true,
      highlight: true
    },
    { label: 'Total Platform Volume', value: `₹${stats.totalVolume}`, color: 'var(--text-heading)', iconBg: 'var(--btn-secondary-bg)', icon: <DollarSign size={18} color="var(--text-muted)" /> },
    { label: 'Platform Commission (10%)', value: `₹${stats.totalCommission}`, color: 'var(--accent-primary)', iconBg: 'var(--accent-primary-glow)', icon: <DollarSign size={18} color="var(--accent-primary)" /> },
    { label: 'Registered Users', value: stats.totalUsers, color: 'var(--text-heading)', iconBg: 'rgba(6,182,212,0.12)', icon: <Users size={18} color="var(--accent-secondary)" /> },
    { label: 'Listed Venues', value: stats.totalVenues, color: 'var(--text-heading)', iconBg: 'rgba(139,92,246,0.12)', icon: <Building2 size={18} color="var(--accent-purple)" /> },
  ];

  return (
    <div className="container" style={{ padding: 'clamp(1.5rem, 3.5vw, 3rem) clamp(0.75rem, 2.5vw, 1.5rem)' }}>

      {/* Page Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.2rem)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Shield color="var(--accent-primary)" /> Super Admin Portal
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Platform-wide monitoring, commission tracking, user &amp; venue approvals
        </p>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: '2rem' }}>
        {kpis.map((kpi, i) => (
          <div
            key={i}
            className="glass-panel card-interactive"
            style={{
              padding: 'clamp(1rem, 2vw, 1.5rem)',
              border: kpi.highlight ? '1px solid var(--border-glow)' : undefined
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{kpi.label}</span>
                {kpi.liveBadge && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.15)',
                    color: '#10b981',
                    border: '1px solid rgba(16,185,129,0.35)'
                  }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 6px #10b981' }} />
                    LIVE
                  </span>
                )}
              </div>
              <div style={{ background: kpi.iconBg, width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {kpi.icon}
              </div>
            </div>
            <h2 style={{ fontSize: 'clamp(1.5rem, 3.2vw, 1.9rem)', color: kpi.color, marginTop: '0.2rem' }}>{kpi.value}</h2>
          </div>
        ))}
      </div>

      {/* Section Tabs */}
      <div className="touch-tabs-bar" style={{ display: 'flex', gap: '0.65rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.65rem', overflowX: 'auto' }}>
        {['OVERVIEW', 'FEATURE_TOGGLES', 'BRANDING', 'SPLASH', 'DATABASE', 'USER_PROFILES', 'TOURNAMENT_ANALYTICS', 'APP_UPDATES', 'USERS', 'VENUES', 'ADVERTISEMENTS', 'SMART_TV', 'PRIVACY_POLICY', 'ACCOUNT_DELETIONS'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="btn btn-sm"
            style={{
              background: activeTab === tab ? 'var(--accent-primary)' : 'var(--btn-secondary-bg)',
              color: activeTab === tab ? 'var(--text-on-accent)' : 'var(--text-muted)',
              border: activeTab === tab ? 'none' : '1px solid var(--border-color)',
              fontWeight: 700,
              flexShrink: 0
            }}
          >
            {tab === 'FEATURE_TOGGLES' ? '🎛️ PLATFORM TOGGLES' : tab === 'BRANDING' ? '🎨 SOFTWARE BRANDING' : tab === 'SPLASH' ? '✨ SPLASH SCREEN' : tab === 'DATABASE' ? '🗄️ DATABASE' : tab === 'USER_PROFILES' ? `👤 USER PROFILES (${users.length})` : tab === 'TOURNAMENT_ANALYTICS' ? '🏆 TOURNAMENT VIEWS' : tab === 'APP_UPDATES' ? '📱 APP UPDATES' : tab === 'ADVERTISEMENTS' ? 'STADIUM ADS' : tab === 'SMART_TV' ? '📺 SMART TV' : tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* ── FEATURE_TOGGLES Tab ── */}
      {activeTab === 'FEATURE_TOGGLES' && (
        <FeatureTogglesPanel />
      )}

      {/* ── BRANDING Tab ── */}
      {activeTab === 'BRANDING' && (
        <BrandingSettingsPanel />
      )}

      {/* ── SPLASH Tab ── */}
      {activeTab === 'SPLASH' && (
        <SplashScreenManager />
      )}

      {/* ── DATABASE Tab ── */}
      {activeTab === 'DATABASE' && (
        <DatabaseExplorerPanel />
      )}

      {/* ── USER_PROFILES Tab ── */}
      {activeTab === 'USER_PROFILES' && (
        <UserProfilesPanel users={users} />
      )}

      {/* ── TOURNAMENT_ANALYTICS Tab ── */}
      {activeTab === 'TOURNAMENT_ANALYTICS' && (
        <TournamentAnalyticsPanel />
      )}

      {/* ── APP_UPDATES Tab ── */}
      {activeTab === 'APP_UPDATES' && (
        <AppUpdateManagementPanel />
      )}

      {/* ── OVERVIEW Tab ── */}
      {activeTab === 'OVERVIEW' && (
        <div className="glass-panel" style={{ padding: 'clamp(1rem, 2.5vw, 1.5rem)' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Platform Recent Bookings</h3>
          <div className="table-responsive">
            <table className="data-table" style={{ minWidth: 600 }}>
              <thead>
                <tr>
                  <th>Booking #</th>
                  <th>User</th>
                  <th>Venue</th>
                  <th>Court</th>
                  <th>Amount</th>
                  <th>Commission</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentBookings.map((b) => (
                  <tr key={b.id} style={trStyle}>
                    <td style={tdBoldStyle}>{b.bookingNumber}</td>
                    <td style={tdStyle}>{b.userName}</td>
                    <td style={tdStyle}>{b.venueName}</td>
                    <td style={tdStyle}>{b.courtName}</td>
                    <td style={{ ...tdStyle, fontWeight: 700 }}>₹{b.finalAmount}</td>
                    <td style={{ ...tdStyle, color: 'var(--accent-primary)', fontWeight: 700 }}>₹{b.commission}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── USERS Tab ── */}
      {activeTab === 'USERS' && (
        <div className="glass-panel" style={{ padding: 'clamp(1rem, 2.5vw, 1.5rem)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', margin: '0 0 0.25rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={20} color="var(--accent-primary)" /> Registered Platform Users ({users.length})
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Real-time user insights, mandatory phone numbers, registration timestamps, and last active logins.
              </p>
            </div>
            <span style={{ fontSize: '0.8rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(16,185,129,0.1)', padding: '0.35rem 0.75rem', borderRadius: '999px', border: '1px solid rgba(16,185,129,0.25)', fontWeight: 600 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }} />
              Live Real-Time Sync Active
            </span>
          </div>

          <div className="table-responsive">
            <table className="data-table" style={{ minWidth: 850 }}>
              <thead>
                <tr>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Phone Number</th>
                  <th>Registered At</th>
                  <th>Last Login</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={trStyle}>
                    <td style={tdBoldStyle}>{u.fullName || 'Anonymous'}</td>
                    <td style={tdStyle}>{u.email}</td>
                    <td style={{ ...tdStyle, color: u.phone && u.phone !== 'N/A' ? 'var(--text-heading)' : 'var(--text-muted)' }}>
                      {u.phone && u.phone !== 'N/A' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                          <Phone size={13} color="var(--accent-primary)" /> {u.phone}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>Not provided</span>
                      )}
                    </td>
                    <td style={{ ...tdStyle, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {u.createdAt ? new Date(u.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                    </td>
                    <td style={{ ...tdStyle, fontSize: '0.82rem' }}>
                      {u.lastLoginAt ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#34d399', fontWeight: 600 }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                          {new Date(u.lastLoginAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-dim)' }}>Never</span>
                      )}
                    </td>
                    <td style={tdStyle}><span className="badge badge-info">{u.role}</span></td>
                    <td style={tdStyle}>
                      <span className={`badge ${u.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>{u.status}</span>
                    </td>
                    <td style={tdStyle}>
                      <button
                        onClick={() => handleToggleUserStatus(u.id, u.status)}
                        className={`btn btn-sm ${u.status === 'ACTIVE' ? 'btn-danger' : 'btn-primary'}`}
                      >
                        {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── VENUES Tab ── */}
      {activeTab === 'VENUES' && (
        <div className="glass-panel" style={{ padding: 'clamp(1rem, 2.5vw, 1.5rem)' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Venue Approvals &amp; Listings</h3>
          <div className="table-responsive">
            <table className="data-table" style={{ minWidth: 550 }}>
              <thead>
                <tr>
                  <th>Venue Name</th>
                  <th>City</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {venues.map((v) => (
                  <tr key={v.id} style={trStyle}>
                    <td style={tdBoldStyle}>{v.name}</td>
                    <td style={tdStyle}>{v.city}</td>
                    <td style={tdStyle}>{v.ownerName} <span style={{ color: 'var(--text-dim)', fontSize: '0.82rem' }}>({v.ownerEmail})</span></td>
                    <td style={tdStyle}>
                      <span className={`badge ${v.status === 'APPROVED' ? 'badge-success' : 'badge-warning'}`}>{v.status}</span>
                    </td>
                    <td style={tdStyle}>
                      <button
                        onClick={() => handleToggleVenueStatus(v.id, v.status)}
                        className={`btn btn-sm ${v.status === 'APPROVED' ? 'btn-danger' : 'btn-primary'}`}
                      >
                        {v.status === 'APPROVED' ? 'Revoke' : 'Approve'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── STADIUM ADS Tab ── */}
      {activeTab === 'ADVERTISEMENTS' && (
        <AdManagementPanel />
      )}

      {/* ── SMART TV MODE Tab ── */}
      {activeTab === 'SMART_TV' && (
        <TVDisplayManagementPanel />
      )}

      {/* ── PRIVACY POLICY Tab ── */}
      {activeTab === 'PRIVACY_POLICY' && (
        <PrivacyPolicyManagementPanel />
      )}

      {/* ── ACCOUNT DELETIONS Tab ── */}
      {activeTab === 'ACCOUNT_DELETIONS' && (
        <AccountDeletionManagementPanel />
      )}
    </div>
  );
};

export default AdminDashboardPage;
