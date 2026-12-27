'use client';
import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import axios from 'axios';
import DigitalPassCard from '../../../../components/passes/DigitalPassCard';

export default function PublicSharedPassPage() {
  const params = useParams();
  const token = params?.token;
  const [pass, setPass] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    axios
      .get(`/api/passes/share/${encodeURIComponent(token)}`)
      .then((res) => {
        if (res.data?.success && res.data.data) {
          setPass(res.data.data);
        } else {
          setError('Pass not found or link is invalid.');
        }
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to load pass.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div style={{ minHeight: '100vh', background: '#020617', color: '#f8fafc', padding: '2rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: '480px' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#10b981', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            ScoreAvenue Digital Pass
          </div>
          <h1 style={{ margin: '0.25rem 0 0', fontSize: '1.35rem', fontWeight: 800 }}>
            Official Event &amp; Tournament Pass
          </h1>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
            Loading pass details...
          </div>
        )}

        {!loading && error && (
          <div style={{ padding: '1.5rem', borderRadius: '14px', background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', textAlign: 'center' }}>
            {error}
          </div>
        )}

        {!loading && !error && pass && (
          <DigitalPassCard pass={pass} showActions />
        )}
      </div>
    </div>
  );
}

