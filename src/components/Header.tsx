import React from 'react';
import { Database, AlertTriangle, ShieldAlert, Cpu } from 'lucide-react';

interface HeaderProps {
  isSystemDegraded: boolean;
  agentActive: boolean;
}

export const Header: React.FC<HeaderProps> = ({ isSystemDegraded, agentActive }) => {
  return (
    <header className="glass-panel" style={{ padding: '16px 24px', marginBottom: '20px', borderRadius: '12px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div 
          style={{ 
            background: 'linear-gradient(135deg, var(--crdb-red), var(--aws-orange))', 
            width: '40px', 
            height: '40px', 
            borderRadius: '10px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(255, 51, 95, 0.2)'
          }}
        >
          <Database size={22} color="#070913" strokeWidth={2.5} />
        </div>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '-0.02em', background: 'linear-gradient(135deg, #E5DFD5, #8C867E)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            CHRONOS SRE AGENT
          </h1>
          <p style={{ fontSize: '11px', color: '#8C867E', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            CockroachDB & AWS Agentic Memory Engine
          </p>
        </div>
      </div>

      {/* Center status monitor */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12px', color: '#8C867E', fontWeight: 500 }}>System Status:</span>
          {isSystemDegraded ? (
            <span className="badge badge-warning pulse-glow-red">
              <AlertTriangle size={12} />
              DEGRADED
            </span>
          ) : (
            <span className="badge badge-success">
              <ShieldAlert size={12} />
              HEALTHY
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12px', color: '#8C867E', fontWeight: 500 }}>Agent Status:</span>
          {agentActive ? (
            <span className="badge badge-info pulse-glow-cyan" style={{ color: 'var(--neon-cyan)', borderColor: 'rgba(84, 133, 163, 0.2)' }}>
              <Cpu size={12} />
              EXECUTING
            </span>
          ) : (
            <span className="badge badge-secondary" style={{ background: '#2D2D2D', color: '#E5DFD5', border: '1px solid #3D3D3D' }}>
              STANDBY
            </span>
          )}
        </div>
      </div>

      {/* Tech badges */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '10px', background: 'rgba(255, 51, 95, 0.08)', color: 'var(--crdb-red)', border: '1px solid rgba(255, 51, 95, 0.15)', padding: '3px 8px', borderRadius: '4px', fontWeight: 600 }}>
          COCKROACHDB VECTOR INDEX
        </span>
        <span style={{ fontSize: '10px', background: 'rgba(0, 229, 255, 0.08)', color: 'var(--neon-cyan)', border: '1px solid rgba(0, 229, 255, 0.15)', padding: '3px 8px', borderRadius: '4px', fontWeight: 600 }}>
          CCLOUD CLI
        </span>
        <span style={{ fontSize: '10px', background: 'rgba(255, 153, 0, 0.08)', color: 'var(--aws-orange)', border: '1px solid rgba(255, 153, 0, 0.15)', padding: '3px 8px', borderRadius: '4px', fontWeight: 600 }}>
          AMAZON BEDROCK & S3
        </span>
      </div>
    </header>
  );
};
