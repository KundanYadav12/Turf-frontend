'use client';
import React, { useEffect, useState, useCallback } from 'react';
import { Database, RefreshCw, Search, Plus, Edit3, Trash2, X } from 'lucide-react';
import API from '../../services/api';

function formatCell(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'object') return JSON.stringify(val);
  const s = String(val);
  return s.length > 60 ? `${s.slice(0, 60)}…` : s;
}

export default function DatabaseExplorerPanel() {
  const [connection, setConnection] = useState(null);
  const [tables, setTables] = useState([]);
  const [tableFilter, setTableFilter] = useState('');
  const [loadingTables, setLoadingTables] = useState(true);

  const [selectedTable, setSelectedTable] = useState(null);
  const [columns, setColumns] = useState([]);
  const [primaryKey, setPrimaryKey] = useState('id');
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [rowSearch, setRowSearch] = useState('');
  const [loadingRows, setLoadingRows] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [isNewRow, setIsNewRow] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadTables = useCallback(async () => {
    setLoadingTables(true);
    try {
      const res = await API.get('/admin/database/tables');
      if (res?.data?.success && res.data.data) {
        setConnection(res.data.data.connection || null);
        setTables(res.data.data.tables || []);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err?.response?.data?.message || 'Failed to load database tables.' });
    } finally {
      setLoadingTables(false);
    }
  }, []);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  const loadRows = useCallback(async (tableName, page = 1, search = '') => {
    if (!tableName) return;
    setLoadingRows(true);
    try {
      const res = await API.get(`/admin/database/tables/${encodeURIComponent(tableName)}`, {
        params: { page, limit: 25, search }
      });
      if (res?.data?.success && res.data.data) {
        const d = res.data.data;
        setSelectedTable(d.tableName);
        setConnection(d.connection || connection);
        setColumns(d.columns || []);
        setPrimaryKey(d.primaryKey || 'id');
        setRows(d.rows || []);
        setPagination(d.pagination || { page: 1, totalPages: 1, total: 0 });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err?.response?.data?.message || 'Failed to load table rows.' });
    } finally {
      setLoadingRows(false);
    }
  }, [connection]);

  const openEdit = (row) => {
    const init = {};
    for (const col of columns) {
      const v = row[col.name];
      init[col.name] = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    }
    setEditingRow(row);
    setEditValues(init);
    setIsNewRow(false);
    setModalOpen(true);
  };

  const openNew = () => {
    const init = {};
    for (const col of columns) {
      if (!col.autoIncrement) init[col.name] = '';
    }
    setEditingRow(null);
    setEditValues(init);
    setIsNewRow(true);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!selectedTable) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (isNewRow) {
        await API.post(`/admin/database/tables/${encodeURIComponent(selectedTable)}/rows`, { row: editValues });
        setFeedback({ type: 'success', message: `Inserted new row into ${selectedTable}.` });
      } else {
        await API.put(`/admin/database/tables/${encodeURIComponent(selectedTable)}/rows`, {
          pkColumn: primaryKey,
          pkValue: editingRow[primaryKey],
          updates: editValues
        });
        setFeedback({ type: 'success', message: `Updated row in ${selectedTable}.` });
      }
      setModalOpen(false);
      loadRows(selectedTable, pagination.page, rowSearch);
      loadTables();
    } catch (err) {
      setFeedback({ type: 'error', message: err?.response?.data?.message || 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (!selectedTable) return;
    if (!window.confirm(`Delete row (${primaryKey}=${row[primaryKey]}) from "${selectedTable}"?`)) return;
    try {
      await API.delete(`/admin/database/tables/${encodeURIComponent(selectedTable)}/rows`, {
        data: { pkColumn: primaryKey, pkValue: row[primaryKey] }
      });
      setFeedback({ type: 'success', message: `Deleted row from ${selectedTable}.` });
      loadRows(selectedTable, pagination.page, rowSearch);
      loadTables();
    } catch (err) {
      setFeedback({ type: 'error', message: err?.response?.data?.message || 'Delete failed.' });
    }
  };

  const filteredTables = tables.filter(
    (t) => !tableFilter.trim() || t.name.toLowerCase().includes(tableFilter.trim().toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Connection Source Card */}
      <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 16, border: '1px solid #10b981' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database size={20} color="#10b981" />
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Database Source &amp; Connection</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadTables}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
        {connection && (
          <div style={{ marginTop: '0.65rem', fontSize: '0.88rem', display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
            <span><strong>Engine:</strong> {connection.engine}</span>
            <span><strong>Database:</strong> {connection.database}</span>
            <span><strong>Host:</strong> {connection.host}{connection.port ? `:${connection.port}` : ''}</span>
            <span><strong>Backend Config:</strong> <code>{connection.sourceConfig}</code> &amp; <code>{connection.envFile}</code></span>
          </div>
        )}
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 10,
            backgroundColor: feedback.type === 'error' ? '#fef2f2' : '#ecfdf5',
            border: `1px solid ${feedback.type === 'error' ? '#fca5a5' : '#6ee7b7'}`,
            color: feedback.type === 'error' ? '#991b1b' : '#065f46',
            fontWeight: 700,
            fontSize: '0.88rem'
          }}
        >
          {feedback.message}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 280px) 1fr', gap: '1.25rem', alignItems: 'start' }}>
        {/* Tables Sidebar */}
        <div className="glass-panel" style={{ padding: '1rem', borderRadius: 16 }}>
          <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem', fontWeight: 800 }}>Tables ({tables.length})</h4>
          <input
            className="form-input"
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
            placeholder="Filter tables..."
            style={{ marginBottom: '0.75rem' }}
          />
          {loadingTables ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading tables…</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: 520, overflowY: 'auto' }}>
              {filteredTables.map((t) => {
                const active = selectedTable === t.name;
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => { setRowSearch(''); loadRows(t.name, 1, ''); }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.55rem 0.75rem',
                      borderRadius: 10,
                      border: `1px solid ${active ? '#10b981' : 'var(--border-color)'}`,
                      background: active ? 'rgba(16,185,129,0.12)' : 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '0.84rem',
                      fontWeight: active ? 800 : 600
                    }}
                  >
                    <span>{t.name}</span>
                    <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 800 }}>{t.rowCount}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Rows Panel */}
        <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 16, overflow: 'hidden' }}>
          {!selectedTable ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
              Select a table on the left to inspect and edit its rows.
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Table: <code>{selectedTable}</code></h4>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {pagination.total} rows • Primary Key: <code>{primaryKey}</code>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    className="form-input"
                    value={rowSearch}
                    onChange={(e) => setRowSearch(e.target.value)}
                    placeholder="Search rows..."
                    style={{ width: 200 }}
                  />
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => loadRows(selectedTable, 1, rowSearch)}>
                    <Search size={14} /> Search
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
                    <Plus size={14} /> Add Row
                  </button>
                </div>
              </div>

              {loadingRows ? (
                <p style={{ color: 'var(--text-muted)' }}>Loading rows…</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table" style={{ width: '100%', fontSize: '0.82rem' }}>
                    <thead>
                      <tr>
                        <th>Actions</th>
                        {columns.map((c) => (
                          <th key={c.name} title={c.type}>{c.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, idx) => (
                        <tr key={`${r[primaryKey] ?? idx}`}>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(r)} style={{ marginRight: 4 }}>
                              <Edit3 size={13} /> Edit
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleDelete(r)} style={{ color: '#dc2626' }}>
                              <Trash2 size={13} />
                            </button>
                          </td>
                          {columns.map((c) => (
                            <td key={c.name}>{formatCell(r[c.name])}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => loadRows(selectedTable, pagination.page - 1, rowSearch)}
                >
                  Previous
                </button>
                <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadRows(selectedTable, pagination.page + 1, rowSearch)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 520, maxHeight: '85vh', overflowY: 'auto', backgroundColor: 'var(--bg-primary, #fff)', borderRadius: 16, padding: 20 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h4 style={{ margin: 0 }}>
                {isNewRow ? `Add Row to ${selectedTable}` : `Edit ${selectedTable} (${primaryKey}=${editingRow?.[primaryKey]})`}
              </h4>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {columns.map((col) => {
                if (col.readOnlyVirtual) return null;
                const readOnly = (!isNewRow && col.name === primaryKey) || (isNewRow && col.autoIncrement);
                if (isNewRow && col.autoIncrement) return null;
                return (
                  <div key={col.name}>
                    <label className="form-label">{col.name} ({col.type})</label>
                    <input
                      className="form-input"
                      disabled={readOnly}
                      value={editValues[col.name] ?? ''}
                      onChange={(e) => setEditValues((prev) => ({ ...prev, [col.name]: e.target.value }))}
                    />
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={handleSave}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

