import { useState, useEffect } from 'react';
import { RefreshCw, Play, Brain, Cpu, ShieldAlert, Database } from 'lucide-react';
import { Header } from './components/Header';
import { Console } from './components/Console';
import { MemoryExplorer } from './components/MemoryExplorer';
import { PromptDebugger } from './components/PromptDebugger';
import { S3Explorer } from './components/S3Explorer';
import { SqlPlayground } from './components/SqlPlayground';
import { MultiRegionMap } from './components/MultiRegionMap';

import { dbClient, SqlLog } from './backend/database';
import { sreAgent, AgentStep } from './backend/agent';
import { 
  Incident, 
  RegionState, 
  initialRegions, 
  alertScenarios, 
  S3Snapshot 
} from './backend/mockData';

function App() {
  const [regions, setRegions] = useState<RegionState[]>(initialRegions);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [agentSteps, setAgentSteps] = useState<AgentStep[]>([]);
  const [sqlLogs, setSqlLogs] = useState<SqlLog[]>([]);
  const [activeAlertKey, setActiveAlertKey] = useState<keyof typeof alertScenarios | null>(null);
  const [agentBusy, setAgentBusy] = useState(false);
  const [activeSearchVector, setActiveSearchVector] = useState<number[] | undefined>(undefined);
  const [searchResults, setSearchResults] = useState<{ incident: Incident; similarity: number }[]>([]);
  const [s3Snapshots, setS3Snapshots] = useState<S3Snapshot[]>([]);

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<'agent' | 'sql' | 'prompt' | 's3'>('agent');

  // Initialize DB and fetch incidents
  useEffect(() => {
    const initData = async () => {
      const allInc = await dbClient.getAllIncidents();
      setIncidents(allInc);
      setS3Snapshots(dbClient.getS3Snapshots());
    };
    initData();

    // Subscribe to database SQL queries
    const unsubscribeSql = dbClient.subscribeToLogs((log) => {
      setSqlLogs(prev => [...prev, log]);
    });

    // Subscribe to SRE agent steps
    const unsubscribeSteps = sreAgent.subscribeToSteps((step) => {
      setAgentSteps(prev => [...prev, step]);

      // Detect vector search triggers in agent logs to show embeddings in MemoryExplorer
      if (step.message.includes('vector_search') || step.message.includes('RAG search using CockroachDB')) {
        const scenario = alertScenarios[activeAlertKey as keyof typeof alertScenarios];
        if (scenario) {
          setActiveSearchVector(scenario.embedding);
          dbClient.vectorSearch(scenario.embedding, 1).then(res => {
            setSearchResults(res);
          });
        }
      }
    });

    return () => {
      unsubscribeSql();
      unsubscribeSteps();
    };
  }, [activeAlertKey]);

  // Handle triggering a simulated incident alert
  const triggerIncident = async (key: keyof typeof alertScenarios) => {
    if (agentBusy) return;
    setAgentBusy(true);
    setActiveAlertKey(key);
    setActiveSearchVector(undefined);
    setSearchResults([]);
    
    // Switch to agent workspace to watch execution
    setActiveTab('agent');

    // 1. Instantly degrade telemetry of corresponding region
    const degraded = regions.map(r => {
      if (key === 'scenario_failover' && r.name === 'us-east-1') {
        return {
          ...r,
          status: 'DEGRADED' as const,
          latencyMs: 140,
          nodes: r.nodes.map(n => ({ ...n, cpu: 95, connections: 520, status: 'WARNING' as const }))
        };
      }
      if (key === 'scenario_connections' && r.name === 'us-east-1') {
        return {
          ...r,
          status: 'DEGRADED' as const,
          nodes: r.nodes.map(n => ({ ...n, cpu: 89, connections: 596, status: 'WARNING' as const }))
        };
      }
      if (key === 'scenario_vector') {
        return {
          ...r,
          status: 'DEGRADED' as const,
          nodes: r.nodes.map(n => ({ ...n, cpu: 75, status: 'WARNING' as const }))
        };
      }
      return r;
    });
    setRegions(degraded);
    dbClient.updateRegionState(
      key === 'scenario_failover' || key === 'scenario_connections' ? 'us-east-1' : 'eu-west-1', 
      'DEGRADED', 
      degraded[0].nodes
    );

    // 2. Start SRE Agent mitigation loop
    await sreAgent.handleAlert(key, degraded, setRegions);
    
    // 3. Update list of incidents with newly generated postmortems
    const updatedIncidents = await dbClient.getAllIncidents();
    setIncidents(updatedIncidents);
    setS3Snapshots([...dbClient.getS3Snapshots()]);
    setAgentBusy(false);
  };

  // Reset demo simulation state
  const resetSimulation = () => {
    window.location.reload();
  };

  const isSystemDegraded = regions.some(r => r.status !== 'HEALTHY');

  return (
    <div className="main-layout">
      {/* Header bar */}
      <Header isSystemDegraded={isSystemDegraded} agentActive={agentBusy} />

      {/* Positioning Statement Banner */}
      <div 
        style={{ 
          background: 'linear-gradient(90deg, rgba(212, 93, 67, 0.08) 0%, rgba(84, 133, 163, 0.04) 100%)', 
          border: '1px solid #2D2D2D', 
          borderRadius: '8px', 
          padding: '12px 20px', 
          marginBottom: '20px', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.4)'
        }}
      >
        <Brain size={18} color="var(--neon-cyan)" />
        <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#8C867E', letterSpacing: '0.01em' }}>
          💡 Key Concept: <span style={{ color: '#E5DFD5' }}>This isn't a monitoring dashboard. It is an AI SRE engineer whose memory survives outages.</span>
        </span>
      </div>

      {/* Main Grid Section */}
      <div className="dashboard-grid">
        {/* Left Column: Alerts & Telemetry */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Simulation Control Center */}
          <div className="glass-panel glowing-red" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldAlert size={18} color="var(--crdb-red)" />
                <h2 style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '-0.01em' }}>Alert Simulation Center</h2>
              </div>
              <button 
                onClick={resetSimulation}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: '#8C867E', 
                  cursor: 'pointer', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '4px',
                  fontSize: '11px',
                  fontWeight: 600
                }}
              >
                <RefreshCw size={11} /> RESET ALL
              </button>
            </div>

            <p style={{ fontSize: '11.5px', color: '#8C867E', lineHeight: '1.4' }}>
              Trigger a regional failover alert. Once resolved, **trigger it a second time** to see the agent fetch the resolution vector and execute remediation instantly.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {Object.entries(alertScenarios).map(([key, scenario]) => {
                const isSelected = activeAlertKey === key;
                return (
                  <button
                    key={key}
                    onClick={() => triggerIncident(key as keyof typeof alertScenarios)}
                    disabled={agentBusy}
                    className="btn btn-secondary"
                    style={{
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      textAlign: 'left',
                      borderColor: isSelected ? 'var(--crdb-red)' : '#2D2D2D',
                      background: isSelected ? 'rgba(212, 93, 67, 0.04)' : '#141414'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '85%' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 'bold', color: '#E5DFD5' }}>{scenario.title}</span>
                      <span style={{ fontSize: '10.5px', color: '#8C867E', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {scenario.description}
                      </span>
                    </div>
                    {isSelected && agentBusy ? (
                      <span className="pulse-glow-red" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--crdb-red)' }} />
                    ) : (
                      <Play size={12} color="#8C867E" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real-time Telemetry panel */}
          <MultiRegionMap regions={regions} />
        </div>

        {/* Right Column: Tab selector content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Main Workspace Navigation Bar */}
          <div style={{ display: 'flex', borderBottom: '1px solid #2D2D2D', paddingBottom: '2px', gap: '8px' }}>
            <button
              onClick={() => setActiveTab('agent')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: `2.5px solid ${activeTab === 'agent' ? 'var(--neon-cyan)' : 'transparent'}`,
                color: activeTab === 'agent' ? '#E5DFD5' : '#8C867E',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 650,
                cursor: 'pointer',
                transition: 'color 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Cpu size={14} />
              AGENT WORKSPACE
            </button>
            
            <button
              onClick={() => setActiveTab('sql')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: `2.5px solid ${activeTab === 'sql' ? 'var(--neon-cyan)' : 'transparent'}`,
                color: activeTab === 'sql' ? '#E5DFD5' : '#8C867E',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 650,
                cursor: 'pointer',
                transition: 'color 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Database size={14} />
              SQL PLAYGROUND
            </button>

            <button
              onClick={() => setActiveTab('prompt')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: `2.5px solid ${activeTab === 'prompt' ? 'var(--neon-cyan)' : 'transparent'}`,
                color: activeTab === 'prompt' ? '#E5DFD5' : '#8C867E',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 650,
                cursor: 'pointer',
                transition: 'color 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Brain size={14} />
              RAG PROMPT DEBUGGER
            </button>

            <button
              onClick={() => setActiveTab('s3')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: `2.5px solid ${activeTab === 's3' ? 'var(--neon-cyan)' : 'transparent'}`,
                color: activeTab === 's3' ? '#E5DFD5' : '#8C867E',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 650,
                cursor: 'pointer',
                transition: 'color 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Database size={14} />
              S3 SNAPSHOTS ({s3Snapshots.length})
            </button>
          </div>

          {/* Active Tab View Panels */}
          {activeTab === 'agent' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }} className="agent-panels-grid">
                <style dangerouslySetInnerHTML={{ __html: `
                  @media (min-width: 1200px) {
                    .agent-panels-grid { grid-template-columns: 1fr 420px !important; }
                  }
                `}} />
                
                {/* Centerpiece Vector memory Explorer */}
                <MemoryExplorer 
                  incidents={incidents} 
                  activeSearchVector={activeSearchVector} 
                  searchResults={searchResults} 
                />

                {/* SRE Agent Logic output logs timeline console */}
                <Console agentSteps={agentSteps} sqlLogs={sqlLogs} />
              </div>
            </div>
          )}

          {activeTab === 'sql' && <SqlPlayground />}

          {activeTab === 'prompt' && (
            <PromptDebugger 
              activeAlertKey={activeAlertKey} 
              regions={regions} 
              searchResults={searchResults} 
              isBusy={agentBusy} 
            />
          )}

          {activeTab === 's3' && <S3Explorer snapshots={s3Snapshots} />}

        </div>
      </div>
    </div>
  );
}

export default App;
