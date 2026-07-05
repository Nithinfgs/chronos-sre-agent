import React from 'react';
import { ArrowRight, Server, Cloud, Cpu, Database, Save, HardDrive } from 'lucide-react';
import { AgentStep } from '../backend/agent';

interface ArchitectureMapProps {
  currentStep?: AgentStep;
}

export const ArchitectureMap: React.FC<ArchitectureMapProps> = ({ currentStep }) => {
  const message = currentStep?.message.toLowerCase() || '';

  const isLambdaActive = message.includes('lambda') || message.includes('initialized');
  const isBedrockActive = message.includes('bedrock') || message.includes('claude');
  const isCcloudActive = message.includes('ccloud cli') || message.includes('scale') || message.includes('node restart');
  const isS3Active = message.includes('s3') || message.includes('backup');
  const isDbActive = message.includes('sql') || message.includes('database') || message.includes('vector');

  return (
    <div className="glass-panel glowing-cyan" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Cloud size={18} color="var(--neon-cyan)" />
          <h2 style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '-0.01em' }}>AWS & CockroachDB Infrastructure</h2>
        </div>
        <span style={{ fontSize: '11px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>Data Flow Visualizer</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px', padding: '10px 0' }}>
        {/* Core Trigger & SRE Controller Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '10px' }}>
          {/* AWS Lambda Node */}
          <div className={`infra-node aws ${isLambdaActive ? 'active' : ''}`}>
            <Cpu size={24} color={isLambdaActive ? 'var(--aws-orange)' : '#6b7280'} />
            <div style={{ fontSize: '12px', fontWeight: 'bold', marginTop: '6px', color: '#fff' }}>AWS Lambda</div>
            <div style={{ fontSize: '9px', color: '#9ca3af' }}>Serverless SRE Execution</div>
          </div>

          <ArrowRight size={16} color="#4b5563" />

          {/* SRE Agent Logic Container */}
          <div className={`infra-node ${isBedrockActive || isCcloudActive ? 'active' : ''}`}>
            <Server size={24} color={isBedrockActive || isCcloudActive ? 'var(--neon-cyan)' : '#6b7280'} />
            <div style={{ fontSize: '12px', fontWeight: 'bold', marginTop: '6px', color: '#fff' }}>Agent Container</div>
            <div style={{ fontSize: '9px', color: '#9ca3af' }}>Decision Loop & Tools</div>
          </div>
        </div>

        {/* Supporting Services Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginTop: '10px' }}>
          {/* Bedrock AI Node */}
          <div className={`infra-node aws ${isBedrockActive ? 'active' : ''}`}>
            <Cpu size={20} color={isBedrockActive ? 'var(--aws-orange)' : '#6b7280'} />
            <div style={{ fontSize: '10.5px', fontWeight: 'bold', marginTop: '4px', color: '#fff' }}>Amazon Bedrock</div>
            <div style={{ fontSize: '8.5px', color: '#6b7280' }}>Claude 3.5 LLM</div>
          </div>

          {/* Amazon S3 Backup Storage */}
          <div className={`infra-node aws ${isS3Active ? 'active' : ''}`}>
            <HardDrive size={20} color={isS3Active ? 'var(--aws-orange)' : '#6b7280'} />
            <div style={{ fontSize: '10.5px', fontWeight: 'bold', marginTop: '4px', color: '#fff' }}>Amazon S3</div>
            <div style={{ fontSize: '8.5px', color: '#6b7280' }}>Incident Backups</div>
          </div>

          {/* CockroachDB ccloud CLI Control Plane */}
          <div className={`infra-node ${isCcloudActive ? 'active' : ''}`}>
            <Save size={20} color={isCcloudActive ? 'var(--neon-cyan)' : '#6b7280'} />
            <div style={{ fontSize: '10.5px', fontWeight: 'bold', marginTop: '4px', color: '#fff' }}>ccloud CLI</div>
            <div style={{ fontSize: '8.5px', color: '#6b7280' }}>Cluster Ops API</div>
          </div>
        </div>

        {/* Database Layer (System of Record) */}
        <div className={`infra-node crdb ${isDbActive ? 'active' : ''}`} style={{ marginTop: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={24} color={isDbActive ? 'var(--crdb-red)' : '#6b7280'} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#fff' }}>CockroachDB Cloud Cluster</div>
              <div style={{ fontSize: '9px', color: '#9ca3af' }}>Persistent Memory, Vector Index & Operational Tables</div>
            </div>
          </div>
          {isDbActive && (
            <div 
              style={{ 
                position: 'absolute', 
                top: '-6px', 
                right: '12px', 
                fontSize: '8px', 
                background: 'var(--crdb-red)', 
                color: '#fff', 
                padding: '2px 6px', 
                borderRadius: '9999px',
                fontWeight: 'bold',
                letterSpacing: '0.05em'
              }}
            >
              QUERY RETRIEVAL / WRITE
            </div>
          )}
        </div>
      </div>

      {/* Info footer explaining memory resilience */}
      <div style={{ fontSize: '11px', color: '#6b7280', lineHeight: '1.4', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.03)' }}>
        <strong>Why CockroachDB?</strong> SRE memory must be globally resilient. If an availability zone drops, CockroachDB survives without data loss. Memory and vector search stay consistent instantly across replica groups.
      </div>
    </div>
  );
};
