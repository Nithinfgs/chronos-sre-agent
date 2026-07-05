export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  status: 'active' | 'mitigated' | 'resolved';
  triggerTime: string;
  resolvedTime?: string;
  embedding: number[];
  remediationLogs: string[];
  postmortem?: string;
  // Persistent memory details
  rootCause?: string;
  fixApplied?: string;
  clusterTopology?: string;
  userPreferences?: string;
  runbookUsed?: string;
}

export interface RegionState {
  name: string;
  displayName: string;
  status: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  latencyMs: number;
  nodes: { id: string; status: 'HEALTHY' | 'WARNING' | 'DOWN'; cpu: number; connections: number }[];
  isQuorumLeader: boolean;
}

export interface S3Snapshot {
  id: string;
  timestamp: string;
  size: string;
  relatedIncident: string;
  recoveryTimeMs: number;
  retention: string;
  downloadUrl: string;
}

export const initialRegions: RegionState[] = [
  {
    name: 'us-east-1',
    displayName: 'us-east-1 (N. Virginia)',
    status: 'HEALTHY',
    latencyMs: 12,
    isQuorumLeader: true,
    nodes: [
      { id: 'node-1', status: 'HEALTHY', cpu: 18, connections: 85 },
      { id: 'node-2', status: 'HEALTHY', cpu: 22, connections: 92 }
    ]
  },
  {
    name: 'eu-west-1',
    displayName: 'eu-west-1 (Ireland)',
    status: 'HEALTHY',
    latencyMs: 78,
    isQuorumLeader: false,
    nodes: [
      { id: 'node-3', status: 'HEALTHY', cpu: 14, connections: 60 },
      { id: 'node-4', status: 'HEALTHY', cpu: 16, connections: 65 }
    ]
  },
  {
    name: 'ap-northeast-1',
    displayName: 'ap-northeast-1 (Tokyo)',
    status: 'HEALTHY',
    latencyMs: 145,
    isQuorumLeader: false,
    nodes: [
      { id: 'node-5', status: 'HEALTHY', cpu: 10, connections: 45 },
      { id: 'node-6', status: 'HEALTHY', cpu: 12, connections: 48 }
    ]
  }
];

export const initialIncidents: Incident[] = [
  {
    id: 'inc-012',
    title: 'Checkout DB Connection Saturation',
    description: 'Active database connections to checkout cluster reached 98% of max capacity in us-east-1.',
    severity: 'CRITICAL',
    status: 'resolved',
    triggerTime: '2026-05-10T08:12:00Z',
    resolvedTime: '2026-05-10T08:24:15Z',
    embedding: [0.12, 0.85, -0.22, 0.90, 0.10],
    remediationLogs: [
      'CRITICAL: Connections saturated on us-east-1 nodes.',
      'ccloud CLI: Triggered scaling sequence.',
      'SUCCESS: Scaled us-east-1 pool by adding node replicas.'
    ],
    rootCause: 'Connection starvation due to pool leak in checkout microservice.',
    fixApplied: 'Scaled database connections dynamically by adding replicas & restart service pools.',
    clusterTopology: 'us-east-1 nodes (node-1, node-2)',
    userPreferences: 'Prefer vertical scale-out before network reroutes.',
    runbookUsed: 'Runbook: DB Connection Pool Exhaustion',
    postmortem: 'Checkout service experienced a connection spike. Remediation scaled the CockroachDB cluster dynamically, distributing connections.'
  },
  {
    id: 'inc-085',
    title: 'HNSW Distributed Vector Index Saturation',
    description: 'Semantic vector queries using pgvector operator <=> are averaging 1.4s execution time.',
    severity: 'WARNING',
    status: 'resolved',
    triggerTime: '2026-06-01T15:22:10Z',
    resolvedTime: '2026-06-01T15:31:40Z',
    embedding: [0.65, 0.10, 0.82, -0.12, 0.38],
    remediationLogs: [
      'WARNING: Vector index lookup latency high.',
      'SQL: Executing stats rebuild for catalog search index.',
      'SUCCESS: Latency returned to 8ms.'
    ],
    rootCause: 'HNSW vector statistics became stale after massive product catalog batch imports.',
    fixApplied: 'Rebuilt vector index stats using ALTER INDEX catalog_vector_idx REBUILD.',
    clusterTopology: 'All regional replicas synced.',
    userPreferences: 'Always schedule index maintenance outside peak traffic hours.',
    runbookUsed: 'Runbook: Vector Search Latency Spike',
    postmortem: 'Product search index stats became stale. Rebuilding vector index restored lightning fast lookups.'
  }
];

export const initialS3Snapshots: S3Snapshot[] = [
  {
    id: 'snap-crdb-20260601-1522',
    timestamp: '2026-06-01T15:23:02Z',
    size: '1.24 GB',
    relatedIncident: 'inc-085',
    recoveryTimeMs: 140,
    retention: '30 Days',
    downloadUrl: 'https://s3.amazonaws.com/chronos-snapshots/snap-crdb-20260601-1522.tar.gz'
  }
];

export const systemPromptTemplate = `
You are Chronos SRE Agent, an autonomous Site Reliability Engineer container.
You have tools to query CockroachDB, inspect logs, take S3 snapshots, and run ccloud CLI ops.
Your goal is to diagnose the alert and apply the most effective remediation.

INCOMING ALERT:
{{ALERT_DETAILS}}

CURRENT REGIONAL TELEMETRY:
{{TELEMETRY_DETAILS}}

RETRIEVED AGENTIC MEMORY FROM COCKROACHDB (pgvector search):
{{RETRIEVED_MEMORIES}}

INSTRUCTIONS:
1. Examine retrieved memories. If there is a high similarity match (similarity > 0.85), apply the EXACT remediation step recorded in the fix.
2. If no similar memory matches, retrieve the corresponding local SRE runbook and execute steps.
3. Before executing destructive operations (like node restarts), take a cluster snapshot and upload to S3.
4. Record your final resolution, root cause, and fix applied, and index them back to CockroachDB using pgvector embeddings for future recall.
`;

export const runbooks = {
  region_failover: `
# Runbook: Regional Outage & Failover
## Symptoms
- Entire AWS Region (e.g. us-east-1) goes offline.
- Client requests to primary regional endpoint timeout.

## Remediation Workflow
1. Verify database consensus quorum. CockroachDB spans us-east-1, eu-west-1, ap-northeast-1.
2. Since quorum survives, immediately instruct AWS Route53 or CloudFront to reroute application traffic to surviving regions (eu-west-1, ap-northeast-1).
3. Verify memory is fully accessible from surviving regions.
4. Take a recovery snapshot of surviving nodes to S3.
5. Initiate automated target recovery checks.
  `,
  connection_saturation: `
# Runbook: DB Connection Pool Exhaustion
## Symptoms
- Node connection limit breached. CPU usage spikes.

## Remediation Workflow
1. Run ccloud cluster inspect to determine bottleneck node.
2. Scale cluster nodes using "ccloud cluster scale --nodes +3".
3. Check and kill long running query operations.
  `,
  vector_latency: `
# Runbook: Vector Search Latency Spike
## Symptoms
- Vector queries (pgvector) slow down.

## Remediation Workflow
1. Rebuild index stats to update HNSW vector routing parameters.
2. Run "ALTER INDEX catalog_idx REBUILD;"
  `
};

export const alertScenarios = {
  scenario_failover: {
    id: 'alert-failover',
    title: 'AWS Region Outage — us-east-1 (N. Virginia) CRITICAL OUTAGE',
    description: 'AWS us-east-1 transit gateway failure. All nodes in N. Virginia are completely unreachable from client services.',
    severity: 'CRITICAL' as const,
    runbookKey: 'region_failover' as const,
    embedding: [-0.85, -0.15, 0.45, 0.72, -0.68]
  },
  scenario_connections: {
    id: 'alert-connections',
    title: 'Connection Exhaustion on us-east-1',
    description: 'Node-1 and Node-2 database connection pools saturated. Transaction dropouts occurring on checkout checkout-prod.',
    severity: 'CRITICAL' as const,
    runbookKey: 'connection_saturation' as const,
    embedding: [0.14, 0.83, -0.20, 0.88, 0.12]
  },
  scenario_vector: {
    id: 'alert-vector',
    title: 'pgvector Cosine Search Latency Spike',
    description: 'Product vector retrieval searches averaging 1.45s. Catalog retrieval queue bottlenecked.',
    severity: 'WARNING' as const,
    runbookKey: 'vector_latency' as const,
    embedding: [0.68, 0.12, 0.80, -0.15, 0.42]
  }
};
