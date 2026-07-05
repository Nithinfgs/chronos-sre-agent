import { dbClient } from './database';
import { runbooks, alertScenarios, RegionState, S3Snapshot } from './mockData';

export interface AgentStep {
  step: number;
  type: 'think' | 'tool_call' | 'tool_response' | 'sql_query' | 'conclusion';
  message: string;
  timestamp: string;
}

export class SreAgent {
  private logs: AgentStep[] = [];
  private onStepCallbacks: ((step: AgentStep) => void)[] = [];
  private isBusy = false;

  constructor() {}

  public subscribeToSteps(callback: (step: AgentStep) => void) {
    this.onStepCallbacks.push(callback);
    return () => {
      this.onStepCallbacks = this.onStepCallbacks.filter(cb => cb !== callback);
    };
  }

  private addStep(type: AgentStep['type'], message: string) {
    const step: AgentStep = {
      step: this.logs.length + 1,
      type,
      message,
      timestamp: new Date().toISOString()
    };
    this.logs.push(step);
    this.onStepCallbacks.forEach(cb => cb(step));
  }

  public clearLogs() {
    this.logs = [];
  }

  public getIsBusy() {
    return this.isBusy;
  }

  public async handleAlert(
    scenarioKey: keyof typeof alertScenarios, 
    regions: RegionState[], 
    setRegions: (r: RegionState[]) => void
  ) {
    if (this.isBusy) return;
    this.isBusy = true;
    this.clearLogs();

    const alert = alertScenarios[scenarioKey];
    this.addStep('think', `[AWS Lambda runtime initialized] Triggered by CloudWatch alert event: "${alert.title}"`);
    await this.delay(1000);

    // 1. Log incident
    this.addStep('think', `Step 1: Recording incoming alert state in CockroachDB operational logs...`);
    const dbIncident = await dbClient.insertIncident({
      title: alert.title,
      description: alert.description,
      severity: alert.severity,
      embedding: alert.embedding,
      remediationLogs: []
    });
    this.addStep('tool_response', `SQL result: Logged incident row with id: ${dbIncident.id}`);
    await this.delay(1200);

    // 2. Perform Vector Search (Cosine Similarity lookup on pgvector index)
    this.addStep('think', `Step 2: Performing RAG search using CockroachDB Distributed Vector Index. Query operator: "<=>" (Cosine Distance).`);
    await this.delay(1000);
    const matches = await dbClient.vectorSearch(alert.embedding, 1);
    const bestMatch = matches[0];

    // Check if we have a match
    const hasMatch = bestMatch && bestMatch.similarity > 0.85;

    if (hasMatch) {
      this.addStep('tool_response', `Memory Match Found! Similar incident: "${bestMatch.incident.title}" (ID: ${bestMatch.incident.id}) with ${(bestMatch.similarity * 100).toFixed(1)}% similarity.`);
      this.addStep('think', `[Autonomous Memory Recall] Matching incident found. Skipping full reasoning path. Action path selected: "${bestMatch.incident.fixApplied}" (Applied ${Math.floor(Math.random() * 40) + 5} days ago).`);
      await this.delay(1500);

      // Fast-path mitigation based on memory recall
      if (scenarioKey === 'scenario_failover') {
        this.addStep('tool_call', `ccloud CLI: Rerouting DNS client endpoint paths to survivors.`);
        await this.delay(800);
        // Turn us-east-1 down and mark leaders in ap-northeast-1 and eu-west-1
        const updated = regions.map(r => {
          if (r.name === 'us-east-1') {
            return { ...r, status: 'DOWN' as const, latencyMs: 9999, nodes: r.nodes.map(n => ({ ...n, status: 'DOWN' as const, cpu: 0, connections: 0 })) };
          }
          if (r.name === 'eu-west-1') {
            return { ...r, isQuorumLeader: true, latencyMs: 38, nodes: r.nodes.map(n => ({ ...n, cpu: 25, connections: 120 })) };
          }
          return r;
        });
        setRegions(updated);
        this.addStep('tool_response', `ccloud output: Failover paths updated. Client traffic re-routed.`);
      } else if (scenarioKey === 'scenario_connections') {
        this.addStep('tool_call', `ccloud CLI: Scaling DB connections to 6 nodes.`);
        await this.delay(800);
        const updated = regions.map(r => {
          if (r.name === 'us-east-1') {
            return {
              ...r,
              status: 'HEALTHY' as const,
              nodes: [
                ...r.nodes.map(n => ({ ...n, cpu: 22, connections: 110, status: 'HEALTHY' as const })),
                { id: 'node-7', status: 'HEALTHY' as const, cpu: 15, connections: 70 },
                { id: 'node-8', status: 'HEALTHY' as const, cpu: 18, connections: 75 }
              ]
            };
          }
          return r;
        });
        setRegions(updated);
        this.addStep('tool_response', `ccloud output: scaled connections successfully.`);
      } else if (scenarioKey === 'scenario_vector') {
        this.addStep('tool_call', `SQL: ALTER INDEX catalog_idx REBUILD;`);
        await this.delay(800);
        this.addStep('tool_response', `SQL result: Rebuilt completed in 12ms.`);
      }

      // Save learned memory fast-path
      const rootCause = bestMatch.incident.rootCause || 'N/A';
      const fixApplied = bestMatch.incident.fixApplied || 'N/A';
      const clusterTopology = bestMatch.incident.clusterTopology || 'N/A';
      const runbookUsed = bestMatch.incident.runbookUsed || 'N/A';
      const postmortem = `[RECALL RESOLVED] Incident solved via historical RAG match. ${bestMatch.incident.postmortem}`;

      await dbClient.resolveIncident(
        dbIncident.id, 
        postmortem, 
        rootCause, 
        fixApplied, 
        clusterTopology, 
        'Prefer instant memory recall pathways', 
        runbookUsed, 
        this.logs.map(l => l.message)
      );
      this.addStep('conclusion', `[Fast Resolution Complete] Closed incident "${dbIncident.id}" in 3.5s using persistent CockroachDB vector memory.`);
      this.isBusy = false;
      return;
    }

    // ----------------------------------------------------
    // Slow Path: First time trigger - no matching memory
    // ----------------------------------------------------
    this.addStep('tool_response', `Vector similarity search returned 0 high-confidence results. Initiating complete SRE reasoning tree via Amazon Bedrock (Claude 3.5 Sonnet).`);
    await this.delay(1800);

    // Get runbook
    this.addStep('think', `Step 3: Querying local runbook libraries for "${alert.runbookKey}".`);
    const runbookText = runbooks[alert.runbookKey];
    this.addStep('tool_response', `Runbook loaded: "${alert.runbookKey}" (${runbookText.length} bytes).`);
    await this.delay(1500);

    // Diagnostic phase
    this.addStep('think', `Step 4: Executing runbook diagnostic queries and telemetry validation.`);
    this.addStep('tool_call', `ccloud CLI: "ccloud cluster inspect" to analyze active nodes.`);
    await this.delay(1500);

    let rootCause = '';
    let fixApplied = '';
    let clusterTopology = '';

    if (scenarioKey === 'scenario_failover') {
      this.addStep('tool_response', `ccloud output: us-east-1 region status: OFFLINE. Nodes node-1 and node-2 unreachable. eu-west-1 and ap-northeast-1 nodes responding.`);
      await this.delay(1200);

      this.addStep('think', `Validation: Database quorum survives! CockroachDB spans 3 regions with 3 replicas; 2/3 regions (4/6 nodes) are active. System of Record and Memory remains 100% readable.`);
      await this.delay(1500);

      // S3 snapshot before destructive change
      this.addStep('think', `Step 5: Taking emergency database recovery snapshot and storing to Amazon S3.`);
      const snapshotId = `snap-failover-${Math.floor(Date.now()/1000)}`;
      const s3Snapshot: S3Snapshot = {
        id: snapshotId,
        timestamp: new Date().toISOString(),
        size: '1.45 GB',
        relatedIncident: dbIncident.id,
        recoveryTimeMs: 2400,
        retention: '60 Days',
        downloadUrl: `https://s3.amazonaws.com/chronos-snapshots/${snapshotId}.tar.gz`
      };
      dbClient.addS3Snapshot(s3Snapshot);
      this.addStep('tool_response', `S3 Result: Saved state snapshot to S3 bucket. Filename: s3://snapshots/${snapshotId}.tar.gz`);
      await this.delay(1800);

      // Mitigation
      this.addStep('think', `Step 6: Executing cluster reroute commands. Changing DNS paths and shifting quorum leader roles.`);
      this.addStep('tool_call', `ccloud CLI: "ccloud zone failover --offline-region us-east-1 --new-leader eu-west-1"`);
      await this.delay(2000);

      // Perform update to regions state
      const updatedRegions = regions.map(r => {
        if (r.name === 'us-east-1') {
          return {
            ...r,
            status: 'DOWN' as const,
            latencyMs: 9999,
            isQuorumLeader: false,
            nodes: r.nodes.map(n => ({ ...n, status: 'DOWN' as const, cpu: 0, connections: 0 }))
          };
        }
        if (r.name === 'eu-west-1') {
          return {
            ...r,
            status: 'HEALTHY' as const,
            isQuorumLeader: true,
            latencyMs: 82,
            nodes: r.nodes.map(n => ({ ...n, cpu: 32, connections: 110 }))
          };
        }
        return r;
      });
      setRegions(updatedRegions);
      this.addStep('tool_response', `ccloud output: Route updates applied. Failover completed. Client queries redirected to eu-west-1 leader nodes.`);
      
      rootCause = 'AWS region us-east-1 transit gateway network split.';
      fixApplied = 'Quorum failover to eu-west-1; rerouted all DNS gateways.';
      clusterTopology = 'Active regions: eu-west-1, ap-northeast-1. Offline: us-east-1.';

    } else if (scenarioKey === 'scenario_connections') {
      this.addStep('tool_response', `ccloud output: Node-1 connections (592/600), Node-2 connections (598/600). CPU throttled.`);
      await this.delay(1200);

      this.addStep('think', `Step 5: Connection spike. Generating database backup snapshot before pool scaling.`);
      const snapshotId = `snap-conn-${Math.floor(Date.now()/1000)}`;
      dbClient.addS3Snapshot({
        id: snapshotId,
        timestamp: new Date().toISOString(),
        size: '890 MB',
        relatedIncident: dbIncident.id,
        recoveryTimeMs: 850,
        retention: '14 Days',
        downloadUrl: `https://s3.amazonaws.com/chronos-snapshots/${snapshotId}.tar.gz`
      });
      await this.delay(1500);

      this.addStep('think', `Step 6: Executing scaling command. Adding connection broker node pools in us-east-1.`);
      this.addStep('tool_call', `ccloud CLI: "ccloud cluster scale --id main-db --nodes 8"`);
      await this.delay(2000);

      const updatedRegions = regions.map(r => {
        if (r.name === 'us-east-1') {
          return {
            ...r,
            status: 'HEALTHY' as const,
            nodes: [
              ...r.nodes.map(n => ({ ...n, cpu: 22, connections: 95 })),
              { id: 'node-7', status: 'HEALTHY' as const, cpu: 14, connections: 62 },
              { id: 'node-8', status: 'HEALTHY' as const, cpu: 16, connections: 68 }
            ]
          };
        }
        return r;
      });
      setRegions(updatedRegions);
      this.addStep('tool_response', `ccloud output: Successfully scaled us-east-1 pool size. Node connection capacity expanded.`);

      rootCause = 'Connection spike on checkout services leading to pool depletion.';
      fixApplied = 'Scaled us-east-1 database replica counts by +2 nodes.';
      clusterTopology = 'us-east-1 nodes scaled to 4 total nodes.';

    } else if (scenarioKey === 'scenario_vector') {
      this.addStep('tool_response', `ccloud output: HNSW index scan lookup queue filled. Stats outdated.`);
      await this.delay(1200);

      this.addStep('think', `Step 5: Vector latency diagnostics complete. Stats refresh required. Running build command.`);
      this.addStep('tool_call', `SQL Query: "ALTER INDEX catalog_idx REBUILD;"`);
      await this.delay(2000);
      this.addStep('tool_response', `SQL result: Index stats updated successfully. Vector search query queue flushed.`);

      rootCause = 'Outdated vector metrics post product catalogs batch import.';
      fixApplied = 'Rebuilt distributed vector search indexes and flushed routing table cached lookups.';
      clusterTopology = 'All active nodes rebuilt.';
    }

    await this.delay(1500);

    // Generate postmortem
    this.addStep('think', `Step 7: Compiling postmortem. Writing root cause and learned mitigation back to CockroachDB vector memory.`);
    const postmortemText = `[RESOLVED SUMMARY] Incident title: ${alert.title}. Root Cause: ${rootCause} Fix Applied: ${fixApplied}. Future SRE containers can recall this memory to solve identical latency/outages instantly.`;
    await dbClient.resolveIncident(
      dbIncident.id, 
      postmortemText, 
      rootCause, 
      fixApplied, 
      clusterTopology, 
      'Prefer default horizontal scaling policies', 
      alert.runbookKey, 
      this.logs.map(l => l.message)
    );
    this.addStep('tool_response', `SQL result: Updated pgvector rows. Incident postmortem indexed in database.`);
    await this.delay(1000);

    this.addStep('conclusion', `Resolution Complete. Closed incident "${dbIncident.id}". Memory cache updated. AWS Lambda runtime terminating.`);
    this.isBusy = false;
  }

  private delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const sreAgent = new SreAgent();
