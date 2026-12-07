# Harstroong — AI Headquarters

**One Command. Infinite Possibilities.**

Pusat kendali yang **menghubungkan** AI Agent yang sudah berjalan di banyak repository dan brand ke satu dashboard.
Tidak membuat ulang agent, tidak menggabungkan repo, tidak mengambil alih CEO brand. Status diambil dari runtime asli
(GitHub Actions, Claude Managed Agents, n8n, API brand) lewat Universal Studio Connector.

> Status: **Phase 00 — Master Blueprint & Architecture, revisi 2** (arsitektur integrasi aktual; belum ada deploy).

## Dokumen Phase 00

| # | Deliverable | File |
|---|---|---|
| 1 | Master Blueprint | [docs/phase-00/00-master-blueprint.md](docs/phase-00/00-master-blueprint.md) |
| 2 | System Architecture | [docs/phase-00/01-system-architecture.md](docs/phase-00/01-system-architecture.md) |
| 3 | Database Schema | [docs/phase-00/02-database-schema.md](docs/phase-00/02-database-schema.md) + [db/migrations/0001_init.sql](db/migrations/0001_init.sql) |
| 4 | Dashboard Sitemap | [docs/phase-00/03-dashboard-sitemap.md](docs/phase-00/03-dashboard-sitemap.md) |
| 5 | Studio Integration Standard | [docs/phase-00/04-studio-integration-standard.md](docs/phase-00/04-studio-integration-standard.md) + [contracts/](contracts/) |
| 6 | Agent Integration Standard | [docs/phase-00/05-agent-integration-standard.md](docs/phase-00/05-agent-integration-standard.md) |
| 7 | API Specification | [docs/phase-00/06-api-specification.md](docs/phase-00/06-api-specification.md) |
| 8 | UI/UX Design System | [docs/phase-00/07-design-system.md](docs/phase-00/07-design-system.md) |
| 9 | Security Architecture | [docs/phase-00/08-security-architecture.md](docs/phase-00/08-security-architecture.md) |
| 10 | Cloud Infrastructure Plan | [docs/phase-00/09-cloud-infrastructure.md](docs/phase-00/09-cloud-infrastructure.md) |
| 11 | Cost Estimation | [docs/phase-00/10-cost-estimation.md](docs/phase-00/10-cost-estimation.md) |
| 12 | Development Roadmap | [docs/phase-00/11-roadmap.md](docs/phase-00/11-roadmap.md) |
| 13 | GeoKaizen Integration Plan | [docs/phase-00/12-geokaizen-integration-plan.md](docs/phase-00/12-geokaizen-integration-plan.md) |
| 14 | Risk Assessment | [docs/phase-00/13-risk-assessment.md](docs/phase-00/13-risk-assessment.md) |
| 15 | Acceptance Criteria | [docs/phase-00/14-acceptance-criteria.md](docs/phase-00/14-acceptance-criteria.md) |
| 16 | Interactive Prototype | [docs/phase-00/15-prototype.md](docs/phase-00/15-prototype.md) |
| ★ | Universal Studio Connector (inti) | [docs/phase-00/16-universal-studio-connector.md](docs/phase-00/16-universal-studio-connector.md) + [connector/](connector/) |
| ★ | Evaluasi kemampuan platform | [docs/phase-00/17-capability-evaluation.md](docs/phase-00/17-capability-evaluation.md) |
| — | Laporan & self-audit | [docs/phase-00/PHASE-00-REPORT.md](docs/phase-00/PHASE-00-REPORT.md) |

## Aturan repo ini (repo PUBLIK)

Repo ini publik. Jangan pernah commit: secret/token/API key, data operasional studio (status, biaya, pendapatan,
analytics, chat), ID resource internal (agent/environment/vault), URL console internal, atau data pribadi. Semua itu
hidup di database dan secret store cloud, bukan di Git. Detail: [docs/phase-00/08-security-architecture.md](docs/phase-00/08-security-architecture.md).
