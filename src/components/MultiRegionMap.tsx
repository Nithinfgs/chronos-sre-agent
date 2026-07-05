import React from 'react';
import { Compass } from 'lucide-react';
import { RegionState } from '../backend/mockData';

interface MultiRegionMapProps {
  regions: RegionState[];
}

export const MultiRegionMap: React.FC<MultiRegionMapProps> = ({ regions }) => {
  const findRegion = (name: string) => regions.find(r => r.name === name);

  const us = findRegion('us-east-1');
  const eu = findRegion('eu-west-1');
  const ap = findRegion('ap-northeast-1');

  const usStatus = us?.status || 'HEALTHY';
  const euStatus = eu?.status || 'HEALTHY';
  const apStatus = ap?.status || 'HEALTHY';

  // SVG Positions
  const posUS = { x: 70, y: 80 };
  const posEU = { x: 230, y: 55 };
  const posAP = { x: 390, y: 90 };

  return (
    <div className="glass-panel glowing-cyan" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Compass size={18} color="var(--neon-cyan)" />
          <h2 style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '-0.01em' }}>CockroachDB Multi-Region Consensus</h2>
        </div>
        <div style={{ display: 'flex', gap: '8px', fontSize: '10px', fontFamily: 'var(--font-mono)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-success)' }} />
            Quorum Active
          </span>
        </div>
      </div>

      {/* SVG Map Canvas */}
      <div style={{ position: 'relative', width: '100%', height: '170px', background: 'rgba(0,0,0,0.4)', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.03)' }}>
        
        {/* Animated Map Grid Background */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(rgba(37, 99, 235, 0.08) 1px, transparent 0)',
          backgroundSize: '16px 16px',
          opacity: 0.8
        }} />

        <svg width="100%" height="100%" viewBox="0 0 460 170" style={{ position: 'relative', zIndex: 1 }}>
          {/* Connection Lines (Replication Streams) */}
          {/* US <-> EU */}
          <line 
            x1={posUS.x} y1={posUS.y} x2={posEU.x} y2={posEU.y} 
            stroke={usStatus === 'DOWN' || euStatus === 'DOWN' ? '#3f1523' : '#1e3a8a'} 
            strokeWidth="2" 
          />
          {usStatus !== 'DOWN' && euStatus !== 'DOWN' && (
            <line 
              x1={posUS.x} y1={posUS.y} x2={posEU.x} y2={posEU.y} 
              stroke="var(--neon-cyan)" 
              strokeWidth="2" 
              strokeDasharray="8,12" 
              style={{ animation: 'dashUS_EU 12s linear infinite' }}
            />
          )}

          {/* EU <-> AP */}
          <line 
            x1={posEU.x} y1={posEU.y} x2={posAP.x} y2={posAP.y} 
            stroke={euStatus === 'DOWN' || apStatus === 'DOWN' ? '#3f1523' : '#1e3a8a'} 
            strokeWidth="2" 
          />
          {euStatus !== 'DOWN' && apStatus !== 'DOWN' && (
            <line 
              x1={posEU.x} y1={posEU.y} x2={posAP.x} y2={posAP.y} 
              stroke="var(--neon-cyan)" 
              strokeWidth="2" 
              strokeDasharray="8,12" 
              style={{ animation: 'dashEU_AP 10s linear infinite' }}
            />
          )}

          {/* AP <-> US */}
          <line 
            x1={posAP.x} y1={posAP.y} x2={posUS.x} y2={posUS.y} 
            stroke={apStatus === 'DOWN' || usStatus === 'DOWN' ? '#3f1523' : '#1e3a8a'} 
            strokeWidth="2" 
          />
          {apStatus !== 'DOWN' && usStatus !== 'DOWN' && (
            <line 
              x1={posAP.x} y1={posAP.y} x2={posUS.x} y2={posUS.y} 
              stroke="var(--neon-cyan)" 
              strokeWidth="2" 
              strokeDasharray="8,12" 
              style={{ animation: 'dashAP_US 14s linear infinite' }}
            />
          )}

          {/* Latency markers */}
          {usStatus !== 'DOWN' && euStatus !== 'DOWN' && (
            <g transform={`translate(${(posUS.x+posEU.x)/2 - 15}, ${(posUS.y+posEU.y)/2 - 5})`}>
              <rect width="30" height="12" rx="4" fill="#090d16" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <text x="15" y="9" fill="#9ca3af" fontSize="7" fontFamily="var(--font-mono)" textAnchor="middle">78ms</text>
            </g>
          )}
          {euStatus !== 'DOWN' && apStatus !== 'DOWN' && (
            <g transform={`translate(${(posEU.x+posAP.x)/2 - 15}, ${(posEU.y+posAP.y)/2 - 5})`}>
              <rect width="30" height="12" rx="4" fill="#090d16" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <text x="15" y="9" fill="#9ca3af" fontSize="7" fontFamily="var(--font-mono)" textAnchor="middle">145ms</text>
            </g>
          )}
          {apStatus !== 'DOWN' && usStatus !== 'DOWN' && (
            <g transform={`translate(${(posAP.x+posUS.x)/2 - 15}, ${(posAP.y+posUS.y)/2 - 5})`}>
              <rect width="30" height="12" rx="4" fill="#090d16" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <text x="15" y="9" fill="#9ca3af" fontSize="7" fontFamily="var(--font-mono)" textAnchor="middle">160ms</text>
            </g>
          )}

          {/* Region Nodes */}
          {/* US Node */}
          <g transform={`translate(${posUS.x}, ${posUS.y})`}>
            <circle r={usStatus === 'DOWN' ? '12' : '15'} fill="#05070c" stroke={usStatus === 'DOWN' ? 'var(--color-error)' : usStatus === 'DEGRADED' ? 'var(--color-warning)' : 'var(--neon-cyan)'} strokeWidth="2.5" />
            {usStatus === 'HEALTHY' && <circle r="22" fill="none" stroke="var(--neon-cyan)" strokeWidth="1" opacity="0.25" className="ping-ring" />}
            <text y="4" fill="#fff" fontSize="8.5" fontWeight="bold" fontFamily="var(--font-sans)" textAnchor="middle">US</text>
          </g>

          {/* EU Node */}
          <g transform={`translate(${posEU.x}, ${posEU.y})`}>
            <circle r="15" fill="#05070c" stroke={euStatus === 'DOWN' ? 'var(--color-error)' : euStatus === 'DEGRADED' ? 'var(--color-warning)' : 'var(--neon-cyan)'} strokeWidth="2.5" />
            {euStatus === 'HEALTHY' && <circle r="22" fill="none" stroke="var(--neon-cyan)" strokeWidth="1" opacity="0.25" className="ping-ring" />}
            <text y="4" fill="#fff" fontSize="8.5" fontWeight="bold" fontFamily="var(--font-sans)" textAnchor="middle">EU</text>
          </g>

          {/* AP Node */}
          <g transform={`translate(${posAP.x}, ${posAP.y})`}>
            <circle r="15" fill="#05070c" stroke={apStatus === 'DOWN' ? 'var(--color-error)' : apStatus === 'DEGRADED' ? 'var(--color-warning)' : 'var(--neon-cyan)'} strokeWidth="2.5" />
            {apStatus === 'HEALTHY' && <circle r="22" fill="none" stroke="var(--neon-cyan)" strokeWidth="1" opacity="0.25" className="ping-ring" />}
            <text y="4" fill="#fff" fontSize="8.5" fontWeight="bold" fontFamily="var(--font-sans)" textAnchor="middle">AP</text>
          </g>
        </svg>

        {/* Global style inject for dashboard animations */}
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes dashUS_EU { to { stroke-dashoffset: -200; } }
          @keyframes dashEU_AP { to { stroke-dashoffset: -200; } }
          @keyframes dashAP_US { to { stroke-dashoffset: 200; } }
          @keyframes ping {
            0% { transform: scale(0.6); opacity: 0.6; }
            100% { transform: scale(1.4); opacity: 0; }
          }
          .ping-ring {
            transform-origin: center;
            animation: ping 2.5s ease-out infinite;
          }
        `}} />
      </div>

      {/* Latency Heatmaps Details */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
        {regions.map(r => {
          const isDown = r.status === 'DOWN';
          const isDegraded = r.status === 'DEGRADED';
          
          return (
            <div 
              key={r.name} 
              style={{ 
                background: 'rgba(255,255,255,0.01)', 
                border: '1px solid rgba(255,255,255,0.04)',
                borderRadius: '6px',
                padding: '10px',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#e5e7eb' }}>{r.name}</span>
                <span 
                  style={{ 
                    width: '6px', 
                    height: '6px', 
                    borderRadius: '50%', 
                    background: isDown ? 'var(--color-error)' : isDegraded ? 'var(--color-warning)' : 'var(--color-success)' 
                  }} 
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10px', color: '#9ca3af' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Latency:</span>
                  <strong style={{ color: isDown ? 'var(--color-error)' : '#fff' }}>
                    {isDown ? 'N/A' : `${r.latencyMs}ms`}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Consensus:</span>
                  <strong style={{ color: r.isQuorumLeader ? 'var(--neon-cyan)' : '#fff' }}>
                    {isDown ? 'OFFLINE' : r.isQuorumLeader ? 'LEADER' : 'REPLICA'}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Live Replicas:</span>
                  <strong>{isDown ? 0 : r.nodes.filter(n => n.status !== 'DOWN').length}</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
