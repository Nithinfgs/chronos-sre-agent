import React from 'react';
import { Cpu, Terminal, Layers, ArrowDown } from 'lucide-react';
import { systemPromptTemplate, alertScenarios, RegionState, Incident } from '../backend/mockData';

interface PromptDebuggerProps {
  activeAlertKey: keyof typeof alertScenarios | null;
  regions: RegionState[];
  searchResults: { incident: Incident; similarity: number }[];
  isBusy: boolean;
}

export const PromptDebugger: React.FC<PromptDebuggerProps> = ({ activeAlertKey, regions, searchResults, isBusy }) => {
  const currentAlert = activeAlertKey ? alertScenarios[activeAlertKey] : null;
  const bestMatch = searchResults[0];

  // 1. Telemetry Assembler
  const telemetryDetails = regions.map(r => 
    `- Region ${r.displayName}: Status=${r.status}, Latency=${r.latencyMs}ms, Leader=${r.isQuorumLeader ? 'YES' : 'NO'}\n` +
    r.nodes.map(n => `  * Node ${n.id}: Status=${n.status}, CPU=${n.cpu}%, Connections=${n.connections}/600`).join('\n')
  ).join('\n');

  // 2. Memories Assembler
  const memoriesDetails = bestMatch && bestMatch.similarity > 0.85
    ? `Match ID: ${bestMatch.incident.id} (Similarity: ${(bestMatch.similarity * 100).toFixed(1)}%)\n` +
      `Root Cause: ${bestMatch.incident.rootCause}\n` +
      `Fix Applied: ${bestMatch.incident.fixApplied}\n` +
      `Resolution Postmortem: ${bestMatch.incident.postmortem}`
    : `No matching memory found above 85% similarity threshold.`;

  // 3. Assembled Prompt
  const assembledPrompt = systemPromptTemplate
    .replace('{{ALERT_DETAILS}}', currentAlert ? `${currentAlert.title}\nDetails: ${currentAlert.description}` : 'N/A')
    .replace('{{TELEMETRY_DETAILS}}', telemetryDetails)
    .replace('{{RETRIEVED_MEMORIES}}', memoriesDetails);

  // 4. Mock Bedrock response plan
  let bedrockResponse = '';
  if (currentAlert) {
    if (bestMatch && bestMatch.similarity > 0.85) {
      bedrockResponse = `### Bedrock Action Plan (Fast-Path Recall)\n` +
        `- Detected similarity: **${(bestMatch.similarity * 100).toFixed(1)}%** to incident **${bestMatch.incident.id}**.\n` +
        `- Skipping active diagnostic runs.\n` +
        `- Action: Applying cached remediation sequence.\n` +
        `- **Remediation**: Executing: "${bestMatch.incident.fixApplied}".`;
    } else {
      bedrockResponse = `### Bedrock Plan (Full Reasoning)\n` +
        `1. **Analyze Telemetry**: Reviewing region node performance maps.\n` +
        `2. **Identify Outage**: Detected fault status matching alert details.\n` +
        `3. **Runbook Trigger**: Activating "${currentAlert.runbookKey}" remediation sequence.\n` +
        `4. **Safety Check**: Creating database snapshot in AWS S3.\n` +
        `5. **Mitigate**: Executing ccloud recovery operations.\n` +
        `6. **Index**: Writing postmortem report back to CockroachDB vector storage.`;
    }
  } else {
    bedrockResponse = 'Waiting for alert simulation to assemble prompt reasoning...';
  }

  return (
    <div className="glass-panel glowing-cyan" style={{ display: 'flex', flexDirection: 'column', gap: '16px', minHeight: '450px' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Cpu size={18} color="var(--aws-orange)" />
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>Amazon Bedrock Prompt Assembly</h2>
        </div>
        <span style={{ fontSize: '11px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>RAG Flow Debugger</span>
      </div>

      <p style={{ fontSize: '11.5px', color: '#9ca3af', lineHeight: '1.4' }}>
        Observe Retrieval-Augmented Generation (RAG) in action. CockroachDB vector search memories are injected directly into the system prompt prior to Bedrock evaluation.
      </p>

      {/* RAG Components grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }} className="prompt-grid">
        <style dangerouslySetInnerHTML={{ __html: `
          @media (min-width: 992px) {
            .prompt-grid { grid-template-columns: 1fr 1fr !important; }
          }
        `}} />

        {/* Left Side: Merged Contexts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '6px', padding: '10px' }}>
            <div style={{ fontSize: '10.5px', color: 'var(--aws-orange)', fontWeight: 'bold', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Layers size={11} />
              1. Injected CockroachDB Memory (pgvector Match)
            </div>
            <pre style={{ margin: 0, fontSize: '10px', color: '#9ca3af', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)' }}>
              {memoriesDetails}
            </pre>
          </div>

          <div style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '6px', padding: '10px' }}>
            <div style={{ fontSize: '10.5px', color: 'var(--neon-cyan)', fontWeight: 'bold', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Layers size={11} />
              2. Injected Regional Telemetry Details
            </div>
            <pre style={{ margin: 0, fontSize: '9.5px', color: '#9ca3af', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)' }}>
              {telemetryDetails.substring(0, 300)}...
            </pre>
          </div>
        </div>

        {/* Right Side: Final Prompt and Output */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '140px' }}>
            <span style={{ fontSize: '10.5px', color: '#e5e7eb', fontWeight: 'bold', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Terminal size={11} />
              3. Final Assembled System Prompt
            </span>
            <textarea
              readOnly
              value={assembledPrompt}
              style={{
                flex: 1,
                background: '#05070c',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '6px',
                padding: '10px',
                color: '#6b7280',
                fontFamily: 'var(--font-mono)',
                fontSize: '9.5px',
                resize: 'none',
                minHeight: '110px'
              }}
            />
          </div>

          <ArrowDown size={14} color="#6b7280" style={{ alignSelf: 'center' }} />

          <div style={{ background: 'rgba(255, 153, 0, 0.04)', border: '1px dashed rgba(255, 153, 0, 0.2)', borderRadius: '6px', padding: '10px' }}>
            <div style={{ fontSize: '10.5px', color: 'var(--aws-orange)', fontWeight: 'bold', marginBottom: '4px' }}>
              4. Amazon Bedrock Output Plan
            </div>
            <div style={{ fontSize: '10.5px', color: '#f3f4f6', lineHeight: '1.5' }}>
              {isBusy && !assembledPrompt.includes('N/A') ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--aws-orange)' }}>
                  <span className="pulse-glow-cyan" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--aws-orange)' }} />
                  Bedrock evaluating prompt...
                </div>
              ) : (
                <div dangerouslySetInnerHTML={{ __html: bedrockResponse.replace(/\n/g, '<br/>') }} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
