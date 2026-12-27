'use client';
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Ticket, RefreshCw, Search } from 'lucide-react';
import DigitalPassCard from './DigitalPassCard';

export default function MyPassesSection() {
  const [passes, setPasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const fetchMyPasses = useCallback(async () => {
    const token = typeof window !== 'undefined'
      ? (localStorage.getItem('turf_token') || localStorage.getItem('token'))
      : null;
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await axios.get('/api/passes/my-passes', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setPasses(res.data.data || []);
      }
    } catch (err) {
      console.warn('Failed to fetch user passes:', err?.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyPasses();
  }, [fetchMyPasses]);

  const filtered = passes.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (p.passName || '').toLowerCase().includes(q) ||
        (p.tournamentName || '').toLowerCase().includes(q) ||
        (p.passCode || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div style={{ marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.9rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Ticket size={18} color="#10b981" />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
            My Tournament Passes ({passes.length})
          </h3>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search passes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                padding: '0.4rem 0.65rem 0.4rem 1.85rem',
                borderRadius: '8px',
                border: '1px solid var(--border-color, rgba(148,163,184,0.3))',
                background: 'var(--bg-elevated, rgba(15,23,42,0.5))',
                color: 'var(--text-main, #f8fafc)',
                fontSize: '0.82rem'
              }}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '0.4rem 0.65rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color, rgba(148,163,184,0.3))',
              background: 'var(--bg-elevated, rgba(15,23,42,0.75))',
              color: 'var(--text-main, #f8fafc)',
              fontSize: '0.82rem'
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="VALID">VALID</option>
            <option value="USED">USED</option>
            <option value="EXPIRED">EXPIRED</option>
          </select>
          <button
            type="button"
            onClick={fetchMyPasses}
            title="Refresh passes"
            style={{
              padding: '0.4rem 0.6rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color, rgba(148,163,184,0.3))',
              background: 'transparent',
              color: 'var(--text-main, #f8fafc)',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted, #94a3b8)' }}>
          Loading your tournament passes...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: '1.5rem', borderRadius: '12px', border: '1px dashed rgba(148,163,184,0.3)', textAlign: 'center', color: 'var(--text-muted, #94a3b8)', fontSize: '0.88rem' }}>
          {passes.length === 0
            ? 'No tournament passes assigned yet. Passes from tournaments you join or passes shared to your phone number will appear here automatically.'
            : 'No passes match your filter.'}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          {filtered.map((pass) => (
            <DigitalPassCard key={pass.id} pass={pass} compact />
          ))}
        </div>
      )}
    </div>
  );
}

