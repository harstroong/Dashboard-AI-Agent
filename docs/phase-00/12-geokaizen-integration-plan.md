# 12 — GeoKaizen Integration Plan (STUDIO-001)

Versi publik (tanpa angka operasional, ID resource, atau URL internal). Hasil audit lengkap dengan angka ada di
dokumen privat proyek, bukan di repo ini.

## 1. Hasil audit read-only (8 Des 2026)
Metode: clone dangkal + baca file di repo privat `harstroong/geokaizen-engine` (branch default dan branch Master Control
`kategori00-studio-control`). **Tidak ada** commit, push, workflow dispatch, atau perubahan setting.

| Aspek | Temuan (terverifikasi dari repo) |
|---|---|
| Agent (8) | Selena — CEO/Studio Director · Morgan — Head of Research · Wagner — Head of Growth · Oz — Head of Production · Karadec — Head of QC (veto) · Ava — Distribution & Community · Daphne — Head of Analytics · Elliot — Revenue & Cost |
| Model | Opus 5.5 (Selena, Wagner), Fable 5.2 (Morgan, fallback Opus), Sonnet 5.5 (Oz, Karadec, Daphne), Haiku 5.5 (Ava, Elliot) |
| Runtime agent | Claude Managed Agents, dipicu GitHub Actions; event/jadwal, **tidak ada agent yang menyala terus** |
| Orkestrator | `studio/ai/aistudio.py` (+ modul `ai_*.py`) di branch Master Control; budget gate berlapis (sesi, harian, siklus, per agent) |
| Workflow | `ai-studio` (push inbox), `ai-publisher` (cron 4×/hari, default branch), `ava-facebook` (wake file), `archive-ingest/transfer/reuse`, `studio-sync` (cron 6 jam + event), `studio-trigger` |
| "Database" | File JSON/Markdown di Git: `studio/ai/state/*`, `studio/ai/dashboard/data.json`, `studio/registry.json`, `scan.json`; memori agent "The Archive" (memory store Managed Agents) |
| Dashboard yang ada | `studio/ai/dashboard/data.json` + `DASHBOARD.md` (dibuat `ai_dashboard.py`) dan console Cloudflare Worker milik GeoKaizen (password, chat Selena, pause/resume) |
| Jalur perintah yang ada | File JSON ke `studio/ai/inbox/` di branch Master Control → memicu workflow `ai-studio` (dipakai console & Telegram) |
| Integrasi | Anthropic (Managed Agents), YouTube Data/Analytics API, Facebook Graph (publish, insight, komentar), Instagram (validasi, publish OFF), Telegram, Cloudflare Worker (console + webhook Meta + cron 5 menit), ElevenLabs (VO engine), Firecrawl (opsional), referensi workflow n8n (tidak disentuh) |
| Kesegaran data | `data.json` diperbarui saat workflow studio jalan (beberapa kali/hari), **bukan** real-time |
| Status saat audit | Tidak ada agent yang sedang menjalankan sesi; beberapa task berstatus blocked menunggu keputusan owner; integrasi analytics Facebook melaporkan error auth |
| Temuan operasional | Checkpoint studio mencatat run terjadwal `ai-publisher` sempat tidak berjalan sesuai jadwal; studio sudah memasang watchdog di Worker-nya sendiri |
| Belum terverifikasi (UNKNOWN) | Isi tagihan riil di luar ledger orchestrator (mis. ElevenLabs, langganan), pendapatan (belum ada data), detail workflow n8n |

## 2. Strategi integrasi bertahap
| Tahap | Mode | Perubahan di GeoKaizen | Yang didapat HQ |
|---|---|---|---|
| **A (Phase 02)** | pull | **Nol** | Snapshot tiap ≤ 5 menit dari `data.json`: agent, task, run, produksi, biaya, metrik, integrasi → level kepatuhan L1 + L4 |
| B (opsional, izin owner) | hybrid | Tambah 1 langkah non-blocking di workflow `ai-studio`: kirim `run.started`/`run.finished` ke HQ (`continue-on-error`, timeout 5 dtk) | Status `working` real-time (L2) |
| C (Phase 04, izin owner) | hybrid | Tidak ada perubahan kode bila memakai inbox yang sudah ada; atau tambah langkah "tarik perintah HQ" (pull model) | Master Command Center (L3) |

Selama tahap A, Virtual Office menampilkan GeoKaizen **tanpa** animasi kerja kecuali `data.json` sendiri menunjukkan
run berstatus `running` — sesuai prinsip "tidak menampilkan kerja tanpa bukti".

## 3. Pemetaan data (adapter `adapters/geokaizen.mjs`, tervalidasi)
| `data.json` | Snapshot v1 |
|---|---|
| `studio.{phase,paused,reason,auto_publish,auto_reply,schedule_enabled}` | `studio.phase/paused/pause_reason/flags` |
| `agents[]` (key, name, title, model, effort, month_spend, budget, current, current_status, last) | `agents[]` |
| `runs[]` (run_id, kind, agent, status, cost_usd, agent_costs, started_at, reason, summary) | `runs[]` (console_url **dibuang**) |
| `queue[]` | `tasks[]`; task blocked yang menyebut Owner → `approvals[]` |
| `episodes[]` + `stock.holds` | `production[]` (uploaded → published, ditahan → held) |
| `budget`, `daily_cost` | `costs` (actual dari ledger orchestrator) |
| `analytics.youtube.channel` | `metrics[]` (subscribers, views_total, videos) |
| `stock.auth`, `analytics.facebook.status`, `studio.api_key` | `integrations[]` |
| `errors[]` | `errors[]` |
| (tidak ada) | `revenue` = `unavailable` |

Tes: fixture sintetis lulus di CI; data asli lulus validasi skema secara lokal (tidak di-commit).

## 4. Perintah yang diizinkan untuk GeoKaizen (Phase 04, usulan)
`check`, `notify`, `pause`, `resume`, `run` dengan `dry_run`, `qc` dengan `dry_run`, `chat` ke Selena (budget-gated oleh
studio). Tidak diizinkan dari HQ: publikasi, perubahan gerbang publikasi/budget, arsip/hapus release, deploy.

## 5. Jaminan "GeoKaizen tetap berjalan normal"
- Tahap A hanya **membaca** satu file lewat GitHub API dengan token read-only.
- Kegagalan HQ tidak berpengaruh ke GeoKaizen (tidak ada dependensi balik).
- Tahap B/C hanya dengan persetujuan owner per perubahan, diuji dulu di branch terpisah, mudah di-rollback.
- Rate GitHub API: 288 request/hari (≪ 5.000/jam).
