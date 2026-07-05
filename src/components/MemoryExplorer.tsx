import React, { useState } from 'react';
import { Brain, Search, Database, Layers, CheckCircle2, ChevronRight, Activity } from 'lucide-react';
import { Incident } from '../backend/mockData';

interface MemoryExplorerProps {
  incidents: Incident[];
  activeSearchVector?: number[];
  searchResults: { incident: Incident; similarity: number }[];
}

export const MemoryExplorer: React.FC<MemoryExplorerProps> = ({ incidents, activeSearchVector, searchResults }) => {
  const [selectedIncId, setSelectedIncId] = useState<string | null>(incidents[0]?.id || null);

  const activeIncident = incidents.find(i => i.id === selectedIncId) || incidents[0];
  const bestMatch = searchResults[0];

  return (
    <div className="glass-panel glowing-red" style={{ display: 'flex', flexDirection: 'column', gap: '20px', minHeight: '450px' }}>
      
      {/* Component Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '6px', background: 'rgba(255, 51, 95, 0.1)', borderRadius: '6px' }}>
            <Brain size={20} color="var(--crdb-red)" />
          </div>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>Long-Term Agentic Memory Explorer</h2>
            <p style={{ fontSize: '11px', color: '#6b7280' }}>Inspect persistent vector embeddings and remediation caches in CockroachDB</p>
          </div>
        </div>
        <span className="badge badge-info" style={{ color: 'var(--crdb-red)', borderColor: 'rgba(255, 51, 95, 0.2)', background: 'rgba(255, 51, 95, 0.05)' }}>
          System of Record
        </span>
      </div>

      {/* RAG Vector Search Banner (Updates during alert runs) */}
      {activeSearchVector && bestMatch && (
        <div style={{ background: 'rgba(16, 185, 129, 0.04)', border: '1px solid rgba(16, 185, 129, 0.15)', borderRadius: '8px', padding: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--color-success)', fontWeight: 'bold' }}>
              <Search size={14} />
              pgvector Distance Search Results
            </div>
            <span style={{ fontSize: '11px', color: 'var(--color-success)', fontWeight: 'bold', background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: '4px' }}>
              Cosine Similarity: {(bestMatch.similarity * 100).toFixed(1)}%
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '11px' }}>
            <div>
              <span style={{ color: '#6b7280' }}>Active Alert Vector:</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', background: '#05070c', padding: '4px', borderRadius: '4px', marginTop: '2px', overflowX: 'auto', whiteSpace: 'nowrap' }}>
                [{activeSearchVector.slice(0, 4).map(v => v.toFixed(3)).join(', ')}, ...]
              </div>
            </div>
            <div>
              <span style={{ color: '#6b7280' }}>Best Matching Memory ({bestMatch.incident.id}):</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', background: '#05070c', padding: '4px', borderRadius: '4px', marginTop: '2px', overflowX: 'auto', whiteSpace: 'nowrap' }}>
                [{bestMatch.incident.embedding.slice(0, 4).map(v => v.toFixed(3)).join(', ')}, ...]
              </div>
            </div>
          </div>

          <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#9ca3af' }}>
            <Activity size={12} color="var(--color-success)" />
            {bestMatch.similarity > 0.85 ? (
              <span><strong>Memory Recall Successful!</strong> Bypassing Bedrock planning flow. Applying cached fix immediately.</span>
            ) : (
              <span>Similarity below 85% threshold. Invoking full Bedrock reasoning loops.</span>
            )}
          </div>
        </div>
      )}

      {/* Main Core Layout: List on Left, Detail Viewer on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }} className="explorer-grid">
        <style dangerouslySetInnerHTML={{ __html: `
          @media (min-width: 768px) {
            .explorer-grid { grid-template-columns: 240px 1fr !important; }
          }
        `}} />

        {/* Left Side: Stored Memories Selection List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '320px', overflowY: 'auto', paddingRight: '4px' }}>
          <span style={{ fontSize: '10px', color: '#4b5563', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Stored Memories ({incidents.length})
          </span>
          {incidents.map((inc) => {
            const isSelected = inc.id === selectedIncId;
            return (
              <button
                key={inc.id}
                onClick={() => setSelectedIncId(inc.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px',
                  background: isSelected ? 'rgba(255, 51, 95, 0.05)' : 'rgba(255,255,255,0.01)',
                  border: `1px solid ${isSelected ? 'rgba(255, 51, 95, 0.25)' : 'rgba(255,255,255,0.04)'}`,
                  borderRadius: '6px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '85%' }}>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: isSelected ? 'var(--crdb-red)' : '#f3f4f6', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {inc.title}
                  </span>
                  <span style={{ fontSize: '9px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>{inc.id}</span>
                </div>
                <ChevronRight size={12} color={isSelected ? 'var(--crdb-red)' : '#4b5563'} />
              </button>
            );
          })}
        </div>

        {/* Right Side: Stored Memory Field Detailed Inspector */}
        {activeIncident ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '8px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '10px' }}>
              <div>
                <span style={{ fontSize: '9px', background: 'rgba(255,255,255,0.05)', color: '#9ca3af', padding: '2px 6px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                  {activeIncident.id}
                </span>
                <h3 style={{ fontSize: '13px', fontWeight: 'bold', color: '#fff', marginTop: '4px' }}>{activeIncident.title}</h3>
              </div>
              <span className={`badge ${activeIncident.status === 'resolved' ? 'badge-success' : 'badge-critical'}`} style={{ fontSize: '9.5px' }}>
                {activeIncident.status}
              </span>
            </div>

            {/* Structured details rows */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px', fontSize: '11px' }}>
                <span style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}><Layers size={11} /> Root Cause:</span>
                <span style={{ color: '#e5e7eb' }}>{activeIncident.rootCause || 'N/A'}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px', fontSize: '11px' }}>
                <span style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle2 size={11} /> Fix Applied:</span>
                <span style={{ color: 'var(--color-success)', fontWeight: '500' }}>{activeIncident.fixApplied || 'N/A'}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px', fontSize: '11px' }}>
                <span style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}><Database size={11} /> Cluster Target:</span>
                <span style={{ color: '#e5e7eb' }}>{activeIncident.clusterTopology || 'N/A'}</span>
              </div>

              {activeIncident.userPreferences && (
                <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px', fontSize: '11px' }}>
                  <span style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}><ChevronRight size={11} /> Preferences:</span>
                  <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>{activeIncident.userPreferences}</span>
                </div>
              )}
            </div>

            {/* Raw Embedding Visual representation */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '10px' }}>
              <span style={{ fontSize: '10px', color: '#6b7280', fontWeight: 'bold' }}>COCKROACHDB VECTOR EMBEDDING (1536 DIMENSIONS)</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                {activeIncident.embedding.map((val, vIdx) => (
                  <span key={vIdx} style={{ fontSize: '9.5px', background: 'rgba(255, 51, 95, 0.05)', color: 'var(--crdb-red)', border: '1px solid rgba(255, 51, 95, 0.15)', padding: '1px 5px', borderRadius: '3px', fontFamily: 'var(--font-mono)' }}>
                    v{vIdx}: {val.toFixed(3)}
                  </span>
                ))}
                <span style={{ fontSize: '9.5px', background: 'rgba(255,255,255,0.02)', color: '#6b7280', padding: '1px 5px', borderRadius: '3px', fontFamily: 'var(--font-mono)' }}>
                  ... 1532 dimensions cached
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4b5563', fontStyle: 'italic', fontSize: '12px' }}>
            Select a memory from the database list...
          </div>
        )}
      </div>
    </div>
  );
};
