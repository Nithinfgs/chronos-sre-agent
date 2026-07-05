import { Incident, initialIncidents, RegionState, initialRegions, S3Snapshot, initialS3Snapshots } from './mockData';

// Cosine similarity utility
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export interface SqlLog {
  timestamp: string;
  query: string;
  params?: string;
  durationMs: number;
  rowsAffected: number;
}

export class CockroachDBClient {
  private incidents: Incident[] = [...initialIncidents];
  private regions: RegionState[] = [...initialRegions];
  private s3Snapshots: S3Snapshot[] = [...initialS3Snapshots];
  private sqlLogs: SqlLog[] = [];
  private onLogCallbacks: ((log: SqlLog) => void)[] = [];

  constructor() {}

  public subscribeToLogs(callback: (log: SqlLog) => void) {
    this.onLogCallbacks.push(callback);
    return () => {
      this.onLogCallbacks = this.onLogCallbacks.filter(cb => cb !== callback);
    };
  }

  public logQuery(query: string, params?: string, rowsAffected = 0) {
    const log: SqlLog = {
      timestamp: new Date().toISOString(),
      query: query.trim(),
      params,
      durationMs: Math.floor(Math.random() * 12) + 2, // Realistic low latency
      rowsAffected
    };
    this.sqlLogs.push(log);
    this.onLogCallbacks.forEach(cb => cb(log));
  }

  // pgvector Cosine similarity search RAG
  public async vectorSearch(queryEmbedding: number[], limit = 2): Promise<{ incident: Incident; similarity: number }[]> {
    const sql = `
      SELECT id, title, description, root_cause, fix_applied, cluster_topology, 
             1 - (embedding <=> $1::vector) AS similarity 
      FROM incidents 
      ORDER BY similarity DESC 
      LIMIT $2;
    `;
    this.logQuery(sql, `[${queryEmbedding.map(n => n.toFixed(2)).join(',')}], ${limit}`);
    await new Promise(resolve => setTimeout(resolve, 150));

    return this.incidents
      .map(inc => {
        const similarity = cosineSimilarity(queryEmbedding, inc.embedding);
        return { incident: inc, similarity };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }

  // Insert incident details (operational logging)
  public async insertIncident(incident: Omit<Incident, 'id' | 'status' | 'triggerTime'>): Promise<Incident> {
    const newInc: Incident = {
      ...incident,
      id: `inc-${Math.floor(100 + Math.random() * 900)}`,
      status: 'active',
      triggerTime: new Date().toISOString()
    };
    this.incidents.push(newInc);

    const sql = `
      INSERT INTO incidents (id, title, description, severity, status, trigger_time, embedding, root_cause, fix_applied, cluster_topology, user_preferences, runbook_used)
      VALUES ($1, $2, $3, $4, $5, $6, $7::vector, $8, $9, $10, $11, $12)
      RETURNING id, title;
    `;
    this.logQuery(sql, `${newInc.id}, "${newInc.title}", "${newInc.severity}", [${newInc.embedding.join(',')}]`);
    return newInc;
  }

  // Complete recovery state - records the postmortem and learned metadata
  public async resolveIncident(
    id: string, 
    postmortem: string, 
    rootCause: string, 
    fixApplied: string, 
    clusterTopology: string, 
    userPreferences: string, 
    runbookUsed: string, 
    logs: string[]
  ): Promise<void> {
    const idx = this.incidents.findIndex(i => i.id === id);
    if (idx !== -1) {
      this.incidents[idx] = {
        ...this.incidents[idx],
        status: 'resolved',
        resolvedTime: new Date().toISOString(),
        remediationLogs: logs,
        postmortem,
        rootCause,
        fixApplied,
        clusterTopology,
        userPreferences,
        runbookUsed
      };

      const sql = `
        UPDATE incidents 
        SET status = 'resolved', resolved_time = $2, postmortem = $3, 
            root_cause = $4, fix_applied = $5, cluster_topology = $6, 
            user_preferences = $7, runbook_used = $8, remediation_logs = $9
        WHERE id = $1;
      `;
      this.logQuery(
        sql, 
        `${id}, ${this.incidents[idx].resolvedTime}, "${postmortem.substring(0, 30)}...", "${rootCause}", "${fixApplied}"`, 
        1
      );
    }
  }

  // Regions Accessors
  public async getRegions(): Promise<RegionState[]> {
    const sql = `SELECT * FROM cluster_regions ORDER BY latency_ms ASC;`;
    this.logQuery(sql);
    return this.regions;
  }

  public updateRegionState(name: string, status: RegionState['status'], nodes: RegionState['nodes']) {
    this.regions = this.regions.map(r => {
      if (r.name === name) {
        return { 
          ...r, 
          status, 
          nodes, 
          latencyMs: status === 'DOWN' ? 9999 : status === 'DEGRADED' ? r.latencyMs * 3 : r.latencyMs 
        };
      }
      return r;
    });

    const sql = `
      UPDATE cluster_regions 
      SET status = $2, nodes = $3, latency_ms = $4
      WHERE region_name = $1;
    `;
    this.logQuery(sql, `${name}, ${status}, [Nodes dataset]`, 1);
  }

  // S3 snapshots simulator
  public getS3Snapshots(): S3Snapshot[] {
    return this.s3Snapshots;
  }

  public addS3Snapshot(snapshot: S3Snapshot) {
    this.s3Snapshots.push(snapshot);
    const sql = `
      INSERT INTO s3_snapshots (id, timestamp, size, related_incident, recovery_time_ms, retention, download_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7);
    `;
    this.logQuery(sql, `${snapshot.id}, "${snapshot.size}", "${snapshot.relatedIncident}"`, 1);
  }

  public async getAllIncidents(): Promise<Incident[]> {
    const sql = `SELECT * FROM incidents ORDER BY trigger_time DESC;`;
    this.logQuery(sql);
    return this.incidents;
  }

  // Evaluator for SQL Playground queries
  public executePlaygroundQuery(queryText: string): { columns: string[]; rows: any[] } {
    const clean = queryText.toUpperCase().trim();
    this.logQuery(queryText);

    if (clean.includes('FROM INCIDENTS')) {
      return {
        columns: ['id', 'title', 'severity', 'status', 'root_cause', 'fix_applied', 'runbook_used'],
        rows: this.incidents.map(i => [i.id, i.title, i.severity, i.status, i.rootCause || 'N/A', i.fixApplied || 'N/A', i.runbookUsed || 'N/A'])
      };
    }

    if (clean.includes('FROM VECTOR_EMBEDDINGS') || clean.includes('SELECT VECTORS')) {
      return {
        columns: ['id', 'title', 'embedding_vector', 'postmortem'],
        rows: this.incidents.map(i => [i.id, i.title, `[${i.embedding.slice(0, 3).map(n=>n.toFixed(2)).join(',')},...]`, i.postmortem ? i.postmortem.substring(0, 40) + '...' : 'N/A'])
      };
    }

    if (clean.includes('FROM CLUSTER_REGIONS') || clean.includes('SHOW REGIONS')) {
      return {
        columns: ['region_name', 'display_name', 'status', 'latency_ms', 'leader'],
        rows: this.regions.map(r => [r.name, r.displayName, r.status, `${r.latencyMs}ms`, r.isQuorumLeader ? 'LEADER' : 'REPLICA'])
      };
    }

    if (clean.includes('FROM CLUSTER_REPLICAS') || clean.includes('SHOW REPLICAS')) {
      const rows: any[] = [];
      this.regions.forEach(r => {
        r.nodes.forEach(n => {
          rows.push([n.id, r.name, n.status, `${n.cpu}%`, `${n.connections}/600`]);
        });
      });
      return {
        columns: ['node_id', 'region', 'status', 'cpu_usage', 'connections'],
        rows
      };
    }

    if (clean.includes('FROM S3_SNAPSHOTS')) {
      return {
        columns: ['id', 'timestamp', 'size', 'related_incident', 'retention'],
        rows: this.s3Snapshots.map(s => [s.id, s.timestamp, s.size, s.relatedIncident, s.retention])
      };
    }

    // Default error / empty helper response
    return {
      columns: ['error_message', 'sql_state'],
      rows: [['Query parsing succeeded. No matches found. Try SELECT * FROM incidents; or click shortcuts.', '00000']]
    };
  }
}

export const dbClient = new CockroachDBClient();
