import React from 'react';
import { HardDrive, Download, ShieldCheck, Clock } from 'lucide-react';
import { S3Snapshot } from '../backend/mockData';

interface S3ExplorerProps {
  snapshots: S3Snapshot[];
}

export const S3Explorer: React.FC<S3ExplorerProps> = ({ snapshots }) => {
  const handleDownload = (id: string) => {
    alert(`Initiating download for backup snapshot archive: ${id}.tar.gz from S3 replication node.`);
  };

  return (
    <div className="glass-panel glowing-cyan" style={{ display: 'flex', flexDirection: 'column', gap: '16px', minHeight: '450px' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <HardDrive size={18} color="var(--aws-orange)" />
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>AWS S3 Snapshot Explorer</h2>
        </div>
        <span style={{ fontSize: '11px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>s3://chronos-incident-backups</span>
      </div>

      <p style={{ fontSize: '11.5px', color: '#9ca3af', lineHeight: '1.4' }}>
        AWS Lambda automatically triggers CockroachDB backups to Amazon S3 buckets before the SRE agent executes service failovers or node adjustments.
      </p>

      {/* Grid of files */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', color: '#6b7280' }}>
              <th style={{ padding: '8px 4px', fontWeight: 600 }}>Archive Name</th>
              <th style={{ padding: '8px 4px', fontWeight: 600 }}>Size</th>
              <th style={{ padding: '8px 4px', fontWeight: 600 }}>Related Incident</th>
              <th style={{ padding: '8px 4px', fontWeight: 600 }}>Recovery Time</th>
              <th style={{ padding: '8px 4px', fontWeight: 600 }}>Retention</th>
              <th style={{ padding: '8px 4px', fontWeight: 600, textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {snapshots.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '20px 0', textAlign: 'center', color: '#4b5563', fontStyle: 'italic' }}>
                  No backup archives stored in S3 bucket...
                </td>
              </tr>
            ) : (
              snapshots.map((snap) => (
                <tr 
                  key={snap.id} 
                  style={{ 
                    borderBottom: '1px solid rgba(255,255,255,0.03)',
                    color: '#e5e7eb',
                    transition: 'background 0.2s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <td style={{ padding: '12px 4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontWeight: 'bold', color: '#f3f4f6' }}>{snap.id}.tar.gz</span>
                    <span style={{ fontSize: '9.5px', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <Clock size={9} />
                      {snap.timestamp}
                    </span>
                  </td>
                  <td style={{ padding: '12px 4px' }}>{snap.size}</td>
                  <td style={{ padding: '12px 4px' }}>
                    <span style={{ fontSize: '10px', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                      {snap.relatedIncident}
                    </span>
                  </td>
                  <td style={{ padding: '12px 4px' }}>{snap.recoveryTimeMs}ms</td>
                  <td style={{ padding: '12px 4px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#10b981' }}>
                      <ShieldCheck size={11} />
                      {snap.retention}
                    </span>
                  </td>
                  <td style={{ padding: '12px 4px', textAlign: 'center' }}>
                    <button 
                      onClick={() => handleDownload(snap.id)}
                      style={{ 
                        background: 'rgba(255, 153, 0, 0.1)', 
                        border: '1px solid rgba(255, 153, 0, 0.2)', 
                        color: 'var(--aws-orange)', 
                        borderRadius: '4px', 
                        padding: '4px 8px', 
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '10px',
                        fontWeight: 'bold'
                      }}
                    >
                      <Download size={10} />
                      GET
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
