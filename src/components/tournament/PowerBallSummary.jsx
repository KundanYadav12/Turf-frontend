'use client';
import React from 'react';
import { Zap } from 'lucide-react';
import { formatPowerBallSummary, getPowerBallExampleRows } from '../../utils/powerBall';

/**
 * Plain-language Power Ball summary + optional example table.
 * Used both inside the Create/Edit form and on public tournament rules/detail cards.
 */
export default function PowerBallSummary({ config, showExampleTable = false, title = 'Power ball rules' }) {
  if (!config || !config.enabled) return null;

  const summaryText = formatPowerBallSummary(config);
  const rows = showExampleTable ? getPowerBallExampleRows(config) : [];

  return (
    <div
      role="region"
      aria-label={title}
      style={{
        background: 'rgba(245, 158, 11, 0.08)',
        border: '1px solid rgba(245, 158, 11, 0.35)',
        borderRadius: '10px',
        padding: '0.9rem 1rem',
        color: 'var(--text-main, #0f172a)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.4rem' }}>
        <Zap size={16} color="#d97706" aria-hidden="true" />
        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#b45309' }}>
          {title}
        </span>
      </div>
      <p style={{ margin: 0, fontSize: '0.875rem', lineHeight: 1.5, color: 'var(--text-secondary, #334155)' }}>
        {summaryText}
      </p>

      {showExampleTable && rows.length > 0 && (
        <div style={{ marginTop: '0.75rem', overflowX: 'auto' }}>
          <table
            aria-label="Power ball outcome examples"
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.8rem',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(245, 158, 11, 0.25)', textAlign: 'left' }}>
                <th style={{ padding: '0.35rem 0.5rem', fontWeight: 700, color: '#92400e' }}>Outcome</th>
                <th style={{ padding: '0.35rem 0.5rem', fontWeight: 700, color: '#92400e' }}>Team</th>
                <th style={{ padding: '0.35rem 0.5rem', fontWeight: 700, color: '#92400e' }}>Batter</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.outcome} style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.15)' }}>
                  <td style={{ padding: '0.35rem 0.5rem', fontWeight: 600 }}>{row.outcome}</td>
                  <td style={{ padding: '0.35rem 0.5rem', fontWeight: 700, color: row.team.startsWith('−') ? '#dc2626' : '#059669' }}>
                    {row.team}
                  </td>
                  <td style={{ padding: '0.35rem 0.5rem', color: 'var(--text-secondary, #475569)' }}>{row.batter}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

