# Chronos SRE Agent 🪳 ⚡ ☁️

https://nimble-starship-6ab9b5.netlify.app/

**CockroachDB × AWS Hackathon — Autonomous Site Reliability Engineering (SRE) Agent with Persistent, Globally Distributed Agentic Memory.**

Chronos is an autonomous SRE Agent built for cloud-native applications. It acts as an always-on incident responder, running in response to system alerts to diagnose outages, execute mitigations, backup cluster snapshots, and record postmortem findings. 

Chronos uses **CockroachDB** as its system of record for agentic memory—storing structured database schemas, incident timelines, and query embeddings to perform long-term recall. By utilizing CockroachDB's distributed PostgreSQL engine and vector indexing alongside **AWS services**, Chronos demonstrates production-ready, zero-downtime agent memory at scale.

---

## 🏗️ Architecture Overview

The system diagram outlines the interaction between Amazon Web Services, CockroachDB, and the Chronos Agent framework:

```mermaid
graph TD
    Alert[System Alert / Outage Trigger] -->|Invokes Event| Lambda[AWS Lambda Serverless Run]
    
    subgraph AWS Environment
        Lambda -->|Spawns| AgentContainer[Chronos Agent Container]
        AgentContainer <-->|Prompt & Reasoning API| Bedrock[Amazon Bedrock / Claude 3.5]
        AgentContainer -->|Archive Log Snapshot| S3[(Amazon S3 Backup Bucket)]
    end

    subgraph CockroachDB Cloud
        AgentContainer <-->|ccloud CLI Control Plane| CCloudApi[ccloud Ops Admin API]
        AgentContainer <-->|SQL Transaction & pgvector Query| CRDB[(CockroachDB Distributed Cluster)]
        CRDB <-->|Distributed Vector Indexing| CRDBVector[pgvector Embedding Tables]
    end

    AgentContainer -->|1. Vector Search for Similar Incidents| CRDB
    AgentContainer -->|2. Scale / Restart nodes via CLI| CCloudApi
    AgentContainer -->|3. Save backup state| S3
    AgentContainer -->|4. Record Postmortem Embedding| CRDB
```

---

## 🪳 CockroachDB Integrations

Chronos utilizes three core CockroachDB tools:

1. **Distributed Vector Indexing (pgvector)**:
   - Chronos vectorizes historical incident titles, descriptions, and postmortems (1536-dimensional embeddings, simulated via Cosine Similarity in the demo).
   - When a new alert arrives, the agent queries the CockroachDB cluster using the pgvector `<=>` operator (Cosine Distance) to search for similar past incidents. This allows the agent to immediately retrieve successful remediation workflows (RAG).
   
2. **ccloud CLI (Agent-Ready)**:
   - When database telemetry indicates connection saturation or node outages, the agent executes administrative cluster changes using the `ccloud` CLI.
   - For example: Scaling database clusters (`ccloud cluster scale --nodes 6`) and performing node restarts (`ccloud cluster node restart`).
   
3. **CockroachDB Cloud Managed MCP Server**:
   - The agent interfaces with the CockroachDB cluster through a Model Context Protocol (MCP) server endpoint (`https://cockroachlabs.cloud/mcp`), enabling direct schema checks, query plan analysis, and query optimization tools.

---

## ☁️ AWS Services

1. **Amazon Bedrock**:
   - Serves as the cognitive planning and decision-making engine (e.g. Claude 3.5 Sonnet). Bedrock determines whether to execute node restarts, scale database clusters, or rebuild vector indexes.
2. **AWS Lambda**:
   - Hosts the serverless execution environment that launches the agent container on alert triggers, keeping operations cost-efficient and event-driven.
3. **Amazon S3**:
   - Stores raw incident timeline journals and database backups created by the `ccloud` CLI prior to executing critical database repair commands.

---

## 🖥️ Interactive Dashboard Demo

The project includes a premium glassmorphism dark-theme React dashboard showcasing the agent in action.

- **Alert Simulation Center**: Trigger simulated production outages:
  - *Database Connection Saturation* (agent scales CockroachDB nodes using `ccloud`).
  - *Vector Search Latency Spike* (agent rebuilds distributed vector index).
  - *Under-replicated Ranges* (agent backs up cluster to S3 and restarts faulty nodes).
- **Agent Mind-Map & Terminal**: Displays the real-time thought loops, CLI actions, and Bedrock calls.
- **SQL Transaction Logger**: Shows the exact PostgreSQL queries (with syntax highlighting) running against the CockroachDB database behind the scenes.
- **Node Telemetry Monitor**: Visualizes CPU load, active connections out of total capacity, and query volumes.

---

## ⚙️ Installation & Running the Dashboard

### Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)

### Setup Instructions

1. Clone this repository (or navigate to its directory).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Launch the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
# chronos-sre-agent
