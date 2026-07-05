import { useState, useEffect, useRef } from 'react';
import { Terminal, Database as DbIcon, Clock } from 'lucide-react';
import { AgentStep } from '../backend/agent';
import { SqlLog } from '../backend/database';

interface ConsoleProps {
  agentSteps: AgentStep[];
  sqlLogs: SqlLog[];
}

export const Console: React.FC<ConsoleProps> = ({ agentSteps, sqlLogs }) => {
  const [activeTab, setActiveTab] = useState<'agent' | 'sql'>('agent');
  const agentConsoleEndRef = useRef<HTMLDivElement>(null);
  const sqlConsoleEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'agent') {
      agentConsoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      sqlConsoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [agentSteps, sqlLogs, activeTab]);

  const highlightSql = (sql: string) => {
    return sql
      .replace(/(SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|ORDER BY|LIMIT|SET|VALUES|ALTER INDEX|REBUILD|ON CONFLICT|DO UPDATE)/g, '<span style="color:#00e5ff;font-weight:bold;">$1</span>')
      .replace(/(VECTOR|vector|postmortem|incidents|cluster_metrics|crdb_internal\.ranges)/g, '<span style="color:#ff335f;">$1</span>')
      .replace(/(\$\d+|\d+)/g, '<span style="color:#a855f7;">$1</span>');
  };

  return (
    <div className="glass-panel glowing-cyan" style={{ display: 'flex', flexDirection: 'column', height: '420px', padding: '16px' }}>
      {/* Console Tab Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className={`btn ${activeTab === 'agent' ? 'btn-action' : 'btn-secondary'}`}
            onClick={() => setActiveTab('agent')}
            style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '6px' }}
          >
            <Terminal size={14} />
            AGENT WORKFLOW
          </button>
          <button 
            className={`btn ${activeTab === 'sql' ? 'btn-action' : 'btn-secondary'}`}
            onClick={() => setActiveTab('sql')}
            style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '6px' }}
          >
            <DbIcon size={14} />
            COCKROACHDB TRANSACTION LOGS ({sqlLogs.length})
          </button>
        </div>
        <div style={{ fontSize: '11px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>
          {activeTab === 'agent' ? 'Bedrock & S3 Stream' : 'pgvector Transaction Audit'}
        </div>
      </div>

      {/* Console Output Area */}
      <div className="console" style={{ flex: 1, minHeight: 0 }}>
        <div className="console-header">
          <div className="console-dots">
            <span className="console-dot red"></span>
            <span className="console-dot yellow"></span>
            <span className="console-dot green"></span>
          </div>
          <div>terminal_v1.0.3</div>
        </div>

        {activeTab === 'agent' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {agentSteps.length === 0 ? (
              <div style={{ color: '#4b5563', fontStyle: 'italic', padding: '20px 0', textAlign: 'center' }}>
                Waiting for alert execution trigger...
              </div>
            ) : (
              agentSteps.map((step, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '8px', lineHeight: '1.6' }}>
                  <span style={{ color: '#4b5563', flexShrink: 0 }}>[{step.timestamp.substring(11, 19)}]</span>
                  <div>
                    {step.type === 'think' && (
                      <span style={{ color: '#9ca3af' }}>
                        <span style={{ color: 'var(--aws-orange)', fontWeight: 'bold' }}>[THINK]</span> {step.message}
                      </span>
                    )}
                    {step.type === 'tool_call' && (
                      <span style={{ color: 'var(--neon-cyan)' }}>
                        <span style={{ color: '#0ea5e9', fontWeight: 'bold' }}>[TOOL CALL]</span> {step.message}
                      </span>
                    )}
                    {step.type === 'tool_response' && (
                      <span style={{ color: '#38bdf8' }}>
                        <span style={{ color: '#22d3ee', fontWeight: 'bold' }}>[TOOL RESP]</span> {step.message}
                      </span>
                    )}
                    {step.type === 'conclusion' && (
                      <span style={{ color: 'var(--color-success)', fontWeight: '500' }}>
                        <span style={{ color: 'var(--color-success)', fontWeight: 'bold' }}>[RESOLVED]</span> {step.message}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={agentConsoleEndRef} />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {sqlLogs.length === 0 ? (
              <div style={{ color: '#4b5563', fontStyle: 'italic', padding: '20px 0', textAlign: 'center' }}>
                No database query records yet...
              </div>
            ) : (
              sqlLogs.map((log, idx) => (
                <div key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280', fontSize: '11px', marginBottom: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={10} />
                      {log.timestamp.substring(11, 19)}
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <span>Latency: <strong style={{ color: '#10b981' }}>{log.durationMs}ms</strong></span>
                      {log.rowsAffected > 0 && <span>Rows: <strong style={{ color: '#3b82f6' }}>{log.rowsAffected}</strong></span>}
                    </div>
                  </div>
                  <pre 
                    style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0 }}
                    dangerouslySetInnerHTML={{ __html: highlightSql(log.query) }}
                  />
                  {log.params && (
                    <div style={{ color: '#4b5563', fontSize: '11px', marginTop: '2px', wordBreak: 'break-all' }}>
                      Params: {log.params}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={sqlConsoleEndRef} />
          </div>
        )}
      </div>
    </div>
  );
};
