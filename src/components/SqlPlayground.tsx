import React, { useState } from 'react';
import { Database, Play, Code } from 'lucide-react';
import { dbClient } from '../backend/database';

export const SqlPlayground: React.FC = () => {
  const [query, setQuery] = useState('SELECT * FROM incidents;');
  const [results, setResults] = useState<{ columns: string[]; rows: any[] }>(() => 
    dbClient.executePlaygroundQuery('SELECT * FROM incidents;')
  );
  const [runTime, setRunTime] = useState(2);

  const runQuery = (sql: string) => {
    const start = performance.now();
    const output = dbClient.executePlaygroundQuery(sql);
    const end = performance.now();
    setResults(output);
    setRunTime(parseFloat((end - start + Math.random() * 2).toFixed(2)));
    setQuery(sql);
  };

  const queryShortcuts = [
    { label: 'SELECT incidents', sql: 'SELECT * FROM incidents;' },
    { label: 'SELECT vectors', sql: 'SELECT * FROM vector_embeddings;' },
    { label: 'SHOW REGIONS', sql: 'SELECT * FROM cluster_regions;' },
    { label: 'SHOW REPLICAS', sql: 'SHOW REPLICAS;' }
  ];

  return (
    <div className="glass-panel glowing-cyan" style={{ display: 'flex', flexDirection: 'column', gap: '16px', minHeight: '450px' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Database size={18} color="var(--crdb-red)" />
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>CockroachDB MCP SQL Playground</h2>
        </div>
        <span style={{ fontSize: '11px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>Read/Write SQL Sandbox</span>
      </div>

      {/* Shortcuts */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {queryShortcuts.map((sc, idx) => (
          <button
            key={idx}
            onClick={() => runQuery(sc.sql)}
            className="btn btn-secondary"
            style={{
              padding: '6px 12px',
              fontSize: '11px',
              fontFamily: 'var(--font-mono)'
            }}
          >
            <Code size={11} color="var(--neon-cyan)" />
            {sc.label}
          </button>
        ))}
      </div>

      {/* Editor & Console */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ position: 'relative' }}>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              width: '100%',
              height: '80px',
              background: 'var(--bg-console)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '6px',
              padding: '12px',
              color: '#a855f7',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              resize: 'none'
            }}
          />
          <button
            onClick={() => runQuery(query)}
            style={{
              position: 'absolute',
              bottom: '12px',
              right: '12px',
              background: 'linear-gradient(135deg, var(--crdb-red), #e11d48)',
              border: 'none',
              borderRadius: '4px',
              padding: '4px 10px',
              color: '#fff',
              fontSize: '11px',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <Play size={10} fill="#fff" />
            RUN
          </button>
        </div>
      </div>

      {/* Results Section */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#6b7280' }}>
          <span>Execution Output</span>
          <span>Query latency: <strong style={{ color: '#10b981' }}>{runTime}ms</strong></span>
        </div>

        <div style={{ flex: 1, overflow: 'auto', background: 'var(--bg-console)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '6px', padding: '10px' }}>
          {results.rows.length === 0 ? (
            <div style={{ color: '#4b5563', fontStyle: 'italic', fontSize: '11px', textAlign: 'center', padding: '20px 0' }}>
              No rows returned.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', fontFamily: 'var(--font-mono)', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#6b7280' }}>
                  {results.columns.map((col, idx) => (
                    <th key={idx} style={{ padding: '6px 4px', fontWeight: 'bold' }}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.rows.map((row, rIdx) => (
                  <tr key={rIdx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', color: '#e5e7eb' }}>
                    {row.map((val: any, cIdx: number) => (
                      <td key={cIdx} style={{ padding: '8px 4px', whiteSpace: 'nowrap' }}>{String(val)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
