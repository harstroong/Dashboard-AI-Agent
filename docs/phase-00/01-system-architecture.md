# 01 — System Architecture (revisi 8 Des 2026)

Inti konseptual ada di `16-universal-studio-connector.md`. Dokumen ini memetakan konsep ke komponen teknis.

## 1. Diagram komponen
```
                       BRAND A (GeoKaizen)                       BRAND B..N (nanti)
          repo · Actions · Managed Agents · console Worker      repo · n8n · API · DB · gateway
             │ webhook          │ API              │ HCP           │ webhook / API / HCP push
             ▼                  ▼                  ▼               ▼
┌──────────────────────────── Cloudflare (akun owner) ─────────────────────────────┐
│ Worker `harstroong-hq`                                                           │
│  ├─ /hooks/github   /hooks/anthropic   /hooks/n8n   /hooks/hcp/:brand  ← EVENT GATEWAY
│  │    verifikasi signature → webhook_deliveries (idempoten) → normalisasi HCP    │
│  ├─ /api/v1/*  owner API (Cloudflare Access JWT)                                 │
│  ├─ static assets: web app                                                       │
│  ├─ scheduled() cron */5: rekonsiliasi adapter (poll), uji koneksi, jadwal       │
│  │    terlewat, status engine, command dispatcher, notifier, rollup              │
│  └─ modul: registry · connectors/* · status · commands · comms · finance · audit │
│ D1 `harstroong_hq`: registry, connections, events, runs, tasks, commands,        │
│    ceo_messages, executive_reports, finance, notifications, audit                │
│ Cloudflare Access (OTP owner) · Worker secrets (MASTER_KEY, GitHub App key, ...) │
└──────────────────────────────────────────────────────────────────────────────────┘
             │ Telegram (notifikasi)        │ (opsional) Harstroong MCP → Claude Chat
GitHub Actions repo dashboard-ai-agent: CI + deploy + backup
```

## 2. Komponen
| Komponen | Teknologi | Tanggung jawab |
|---|---|---|
| Event Gateway | Route `/hooks/*` di Worker | Satu pintu semua event masuk: verifikasi HMAC (GitHub `X-Hub-Signature-256`, Managed Agents `whsec_`, HCP), simpan delivery, normalisasi ke HCP event |
| Central Registry | D1: `studios`, `agents`, `connections`, `agent_runtime_ids`, `discovery_reports` | Satu daftar brand, CEO, agent, koneksi adapter, pemetaan ID runtime |
| Connectors | Modul `connector/*` (discovery, probes/adapters) | Discovery repo, adapter runtime/state/command/CEO per brand |
| Status Engine | Cron + event | Status agent dari bukti E2/E3; menyimpan sumber + level + waktu bukti |
| Command Router | `commands`, `command_permissions`, `approvals` | Izin per brand, approval, kirim lewat adapter command, ack/result, kedaluwarsa |
| Comms Hub | `ceo_messages`, `executive_reports` | Thread owner↔CEO, laporan eksekutif brand & ringkasan lintas brand |
| Health Monitor | `connection_checks`, `heartbeats` | Uji koneksi berkala, deteksi jadwal terlewat, brand offline |
| Owner API + Web | Hono + React (static assets) | 10 modul dashboard (sitemap `03`) |
| Auth | Cloudflare Access + JWT check; HMAC per brand; GitHub App | Owner-only UI; mesin terverifikasi |
| Notifier | Telegram Bot API | Critical langsung, ringkasan harian |
| Audit | `audit_log` append-only | Semua perintah, perubahan koneksi, login, kegagalan |

## 3. Alur data utama
**A. Webhook runtime (E3)** — contoh GitHub: job `ai-studio` mulai → GitHub mengirim `workflow_job` ke `/hooks/github` →
verifikasi signature App → cari brand dari `repository.full_name` → event `workflow.started` + peran workflow dari
registry (mis. agent-runtime) → Status Engine. Managed Agents: `session.status_run_started` → `/hooks/anthropic` →
ambil detail sesi (`GET /v1/sessions/{id}`) → petakan `agent` → `agent_runtime_ids` → agent `working` (E3).

**B. Rekonsiliasi polling (E2)** — cron tiap 5 menit per koneksi: GitHub `actions/runs?created>=cursor`, Managed Agents
`GET /v1/sessions?statuses=running`, n8n `/executions?status=running`, endpoint status brand. Mengisi celah webhook
yang hilang dan memperbarui `cursor`.

**C. Snapshot state (E1)** — `repo-state-snapshot` membaca file status brand (antrian, biaya, produksi) saat sha
berubah. Tidak pernah mengubah status menjadi `working`.

**D. Perintah & CEO** — owner → `commands` (cek `command_permissions`; risiko tinggi → approval) → adapter command
brand (gateway HCP / inbox / n8n webhook) → `command.ack` → `command.result`. Pesan ke CEO = command `ceo.message`;
balasan = event `ceo.reply` dari kanal CEO brand.

**E. Onboarding brand** — 7 langkah Add New Brand (`16`, §4): akses → discovery → rencana adapter → validasi →
registrasi → monitoring.

## 4. Desain hemat free tier (terverifikasi)
| Batas free | Strategi |
|---|---|
| 100.000 request/hari Worker | Webhook + polling + UI tetap < 10% (estimasi di `10`) |
| CPU 10 ms/invocation | Verifikasi HMAC & normalisasi ringan; pekerjaan berat dipecah per koneksi per cron |
| 5 Cron Trigger/akun (1 dipakai console GeoKaizen) | HQ pakai 1 cron, dispatch job berdasarkan menit |
| 50 subrequest/invocation | Round-robin koneksi saat brand banyak (~8–10 brand per siklus) |
| D1: 5 jt baca / 100 rb tulis per hari | Simpan diff & event ringkas; event detail 90 hari |

## 5. Alternatif yang ditolak
| Alternatif | Alasan |
|---|---|
| Menggabungkan repo / memindahkan agent ke HQ | Dilarang brief; merusak independensi brand |
| Hanya membaca file status di repo | Tidak membuktikan aktivitas (terbukti saat audit GeoKaizen) |
| Hanya webhook tanpa polling | Delivery bisa hilang; GitHub tidak mengirim ulang otomatis |
| Supabase / VPS / n8n self-host untuk HQ | Pause free tier / biaya / perawatan |
