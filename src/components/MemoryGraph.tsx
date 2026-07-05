import React from 'react';
import { Brain, Search, Sparkles, Code } from 'lucide-react';
import { Incident } from '../backend/mockData';

interface MemoryGraphProps {
  incidents: Incident[];
  activeSearchVector?: number[];
  searchResults: { incident: Incident; similarity: number }[];
}

export const MemoryGraph: React.FC<MemoryGraphProps> = ({ incidents, activeSearchVector, searchResults }) => {
  return (
    <div className="glass-panel glowing-red" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Brain size={18} color="var(--crdb-red)" />
          <h2 style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '-0.01em' }}>CockroachDB Vector Memory</h2>
        </div>
        <span style={{ fontSize: '11px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>Distributed pgvector Store</span>
      </div>

      {/* RAG / Similarity Showcase */}
      {activeSearchVector && searchResults.length > 0 && (
        <div style={{ background: 'rgba(255, 51, 95, 0.05)', border: '1px dashed rgba(255, 51, 95, 0.25)', borderRadius: '8px', padding: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--crdb-red)', fontWeight: 'bold', marginBottom: '8px' }}>
            <Search size={12} />
            ACTIVE VECTOR QUERY DETECTED
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div>
              <div style={{ fontSize: '10px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>Query Embedding Vector:</div>
              <div style={{ fontSize: '10.5px', fontFamily: 'var(--font-mono)', background: 'rgba(0,0,0,0.3)', padding: '4px 6px', borderRadius: '4px', overflowX: 'auto', whiteSpace: 'nowrap' }}>
                [{activeSearchVector.map(v => v.toFixed(3)).join(', ')}]
              </div>
            </div>

            {searchResults.map((result, idx) => (
              <div key={idx} style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#f3f4f6' }}>{result.incident.id} (Match)</span>
                  <span style={{ fontSize: '11px', color: 'var(--color-success)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Sparkles size={11} />
                    {(result.similarity * 100).toFixed(1)}% Match
                  </span>
                </div>
                
                {/* Visual Cosine similarity bar */}
                <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden', marginBottom: '6px' }}>
                  <div style={{ height: '100%', background: 'linear-gradient(to right, var(--crdb-red), var(--color-success))', width: `${result.similarity * 100}%` }} />
                </div>
                
                <p style={{ fontSize: '11px', color: '#9ca3af', lineHeight: '1.4' }}>
                  {result.incident.title}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Vector Math Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: '6px', fontSize: '11px', color: '#9ca3af', border: '1px solid rgba(255,255,255,0.03)' }}>
        <Code size={13} color="var(--neon-cyan)" />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px' }}>
          pgvector Operator: <span style={{ color: 'var(--neon-cyan)' }}>&lt;=&gt;</span> (Cosine Distance)
        </span>
      </div>

      {/* Memory Entries */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '220px', overflowY: 'auto', paddingRight: '4px' }}>
        <div style={{ fontSize: '11px', color: '#4b5563', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Database Memories ({incidents.filter(i => i.postmortem).length} entries)
        </div>
        {incidents.filter(i => i.postmortem).map((inc) => (
          <div 
            key={inc.id} 
            className="node-card"
            style={{ 
              borderColor: 'rgba(255, 51, 95, 0.08)',
              background: 'rgba(255, 51, 95, 0.01)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 'bold', color: '#e5e7eb' }}>{inc.title}</span>
              <span style={{ fontSize: '9px', background: 'rgba(255,255,255,0.05)', color: '#9ca3af', padding: '2px 4px', borderRadius: '3px', fontFamily: 'var(--font-mono)' }}>
                {inc.id}
              </span>
            </div>
            
            <p style={{ fontSize: '11px', color: '#6b7280', fontStyle: 'italic', marginBottom: '6px', lineHeight: '1.4' }}>
              {inc.postmortem?.substring(0, 100)}...
            </p>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {inc.embedding.slice(0, 3).map((val, vIdx) => (
                <span key={vIdx} style={{ fontSize: '9.5px', background: 'rgba(255,255,255,0.03)', color: '#9ca3af', border: '1px solid rgba(255,255,255,0.05)', padding: '1px 4px', borderRadius: '3px', fontFamily: 'var(--font-mono)' }}>
                  v{vIdx}:{val.toFixed(2)}
                </span>
              ))}
              <span style={{ fontSize: '9.5px', background: 'rgba(255,255,255,0.03)', color: '#9ca3af', padding: '1px 4px', borderRadius: '3px', fontFamily: 'var(--font-mono)' }}>
                ...
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
