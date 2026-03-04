# Clara AI Pipeline

> Zero-cost automation pipeline that transforms demo call transcripts into production-ready Retell AI agent configurations, with full versioning, diffing, and orchestration.

🔥 **Reviewers: Start Here!** We've built an interactive **Demo Dashboard** that visually simulates the entire pipeline running on the provided sample data, and lets you explore the generated v1/v2 JSON artifacts and semantic diffs in a beautiful UI.
See the **[Quick Start for Reviewers](#-quick-start-for-reviewers)** section below.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Clara AI Pipeline                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Pipeline A: Demo Call → Agent v1                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │  Ingest   │→ │ Extract  │→ │ Generate │→ │  Store   │→ Task     │
│  │ Transcript│  │ (Groq AI)│  │Agent Spec│  │ v1 JSON  │  Tracker  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘           │
│                                                                     │
│  Pipeline B: Onboarding → Agent v2                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │  Ingest   │→ │ Extract  │→ │Diff/Merge│→ │  Store   │→ Changelog│
│  │ Transcript│  │ (Groq AI)│  │ v1 → v2  │  │ v2 JSON  │           │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘           │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐       │
│  │  n8n Orchestrator (self-hosted via Docker)                │       │
│  │  Automates both pipelines with batch processing           │       │
│  └──────────────────────────────────────────────────────────┘       │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐       │
│  │  Bonus: Web Dashboard — Account viewer + diff viewer      │       │
│  └──────────────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────────────┘
```

## 📁 Project Structure

```
clara-ai-pipeline/
├── README.md                          # This file
├── package.json                       # Node.js project config
├── docker-compose.yml                 # n8n self-hosted setup
├── .env.example                       # Environment variables template
├── .gitignore
│
├── scripts/                           # Core pipeline scripts
│   ├── config.js                      # Shared config, logger, utilities
│   ├── ingest.js                      # Transcript ingestion (.txt/.json/.vtt)
│   ├── extract.js                     # LLM extraction via Groq (free)
│   ├── generate_prompt.js             # Template-based agent prompt builder
│   ├── generate_agent_spec.js         # Retell agent spec assembler
│   ├── diff_engine.js                 # v1→v2 diff and merge engine
│   ├── changelog.js                   # Changelog generator (MD + JSON)
│   ├── storage.js                     # Storage abstraction (local JSON)
│   ├── task_tracker.js                # Asana integration + local fallback
│   ├── batch_runner.js                # CLI batch orchestrator
│   ├── validate_outputs.js            # JSON schema validation
│   ├── validate_prompts.js            # Prompt quality checker
│   └── schemas/                       # JSON schemas for validation
│       ├── account_memo.schema.json
│       └── agent_spec.schema.json
│
├── data/                              # Input files
│   ├── demo_transcripts/              # Place demo call transcripts here
│   └── onboarding_transcripts/        # Place onboarding transcripts here
│
├── outputs/                           # Generated outputs
│   └── accounts/
│       └── <account_id>/
│           ├── v1/
│           │   ├── account_memo.json
│           │   └── agent_spec.json
│           └── v2/
│               ├── account_memo.json
│               ├── agent_spec.json
│               ├── changelog.md
│               └── changelog.json
│
├── workflows/                         # n8n workflow exports
│   ├── pipeline_a_demo.json
│   ├── pipeline_b_onboarding.json
│   └── full_batch_workflow.json
│
├── dashboard/                         # Bonus: Web dashboard
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── server.js
│
└── docs/
    └── retell_manual_import_guide.md  # Manual Retell import steps
```

## 🚀 Quick Start for Reviewers

The easiest way to evaluate this project is using the included **Interactive Web Dashboard**. It visually simulates the automated pipeline and provides a gorgeous UI to explore the generated outputs (JSON Specs, Memos, and Diffs) for the sample accounts.

### 1. Install & Run Dashboard

```bash
# 1. Install dependencies
npm install

# 2. Start the local server
node dashboard/server.js
```

### 3. Open the UI

Open your browser to: **http://localhost:3000**

1. Click the **"▶️ Run Demo Pipeline"** button in the top right.
2. Watch the simulated automation engine run through Phase A (Demo Ingestion) and Phase B (Onboarding Revisions) for 5 sample accounts.
3. Once complete, click through the accounts on the left sidebar to view their **Account Memos**, **Agent Specs**, and the **Diff Viewer** showing exactly what changed between v1 and v2.

---

## 💻 Manual Developer Setup (CLI & n8n)

If you want to run the raw scripts yourself or deploy the n8n workflows:

### 1. Configure Environment

```bash
cp .env.example .env
# Edit .env and add your Groq API key:
# GROQ_API_KEY=your_key_here
```

Get a free Groq API key at: https://console.groq.com/keys

### 2. Available CLI Commands

```bash
# Run Pipeline A (Demo → v1) for all transcripts in data/demo_transcripts/
npm run pipeline:a

# Run Pipeline B (Onboarding → v2) for all transcripts
npm run pipeline:b

# Run both sequentially
npm run pipeline:all

# Run JSON schema validations and prompt quality checks
npm test
```

## 🐳 n8n Setup (Docker)

### Start n8n

```bash
docker-compose up -d
# Open: http://localhost:5678
# Login: admin / claraadmin
```

### Import Workflows

1. Open n8n at `http://localhost:5678`
2. Go to **Workflows** → **Import from File**
3. Import `workflows/pipeline_a_demo.json`
4. Import `workflows/pipeline_b_onboarding.json`
5. Configure credentials (Groq API key, optional Asana token)

### Batch Processing

Import `workflows/full_batch_workflow.json` to process all 10 files automatically.

## 🤖 LLM Usage (Zero-Cost)

This pipeline uses **Groq** (https://groq.com) which provides generous free-tier API access:

- Model: `llama-3.3-70b-versatile` (or `mixtral-8x7b-32768`)
- Free tier: Supports the volume needed for this assignment
- No credit card required

The LLM is used **only** for extracting structured data from transcripts. The agent prompt is generated via **template-based logic** (no LLM needed) for full reproducibility.

## 🔑 Key Design Decisions

| Decision                          | Rationale                                                            |
| --------------------------------- | -------------------------------------------------------------------- |
| Template-based prompts            | Reproducible, deterministic, no LLM dependency for prompt generation |
| JSON Schema validation            | Ensures extraction quality, catches hallucination automatically      |
| Diff/merge engine                 | Clean v1→v2 transitions with full change tracking                    |
| Local JSON + Supabase abstraction | Works offline, can scale to cloud DB with one config change          |
| Idempotent batch processing       | Safe to re-run, no duplicate artifacts                               |
| Asana + local fallback            | Task tracking works even without Asana account                       |

## 📊 Output Format

### Account Memo JSON Fields

- `account_id`, `company_name`, `version`
- `business_hours` (days, start, end, timezone)
- `office_address`, `services_supported`
- `emergency_definition`, `emergency_routing_rules`
- `non_emergency_routing_rules`, `call_transfer_rules`
- `integration_constraints`
- `after_hours_flow_summary`, `office_hours_flow_summary`
- `questions_or_unknowns`, `notes`

### Agent Spec JSON Fields

- `agent_name`, `voice_style`, `system_prompt`
- `key_variables` (timezone, hours, address, routing)
- `tool_invocations` (internal, never exposed to caller)
- `call_transfer_protocol`, `fallback_protocol`
- `version`, `generated_at`

## ⚠️ Known Limitations

- Retell agent creation is manual (free tier may not support API creation)
- Audio transcription requires separate tool (Whisper) if transcripts not provided
- Groq rate limits may affect batch processing speed (handled with exponential backoff)
- Dashboard is read-only (no edit functionality)

## 🚀 What I Would Improve with Production Access

1. **Retell API integration** — programmatic agent creation and updates
2. **Supabase PostgreSQL** — full relational database with history tracking
3. **Whisper integration** — automatic audio → transcript pipeline
4. **Webhook triggers** — auto-process new recordings as they arrive
5. **Multi-tenant support** — handle multiple clients concurrently
6. **CI/CD pipeline** — automated testing and deployment
7. **Monitoring dashboard** — real-time processing metrics and alerts
8. **Prompt A/B testing** — compare different prompt versions on call quality
