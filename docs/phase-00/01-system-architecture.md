# 01 — System Architecture

## 1. Diagram komponen
```
┌──────────────────────────── Cloudflare (akun owner) ────────────────────────────┐
│                                                                                 │
│  Cloudflare Access (OTP email owner) ──► Worker `harstroong-hq`                 │
│                                          ├─ Static assets: web app (SPA)        │
│                                          ├─ /api/v1/*  (Hono router)            │
│                                          │   ├─ owner API (wajib JWT Access)    │
│                                          │   └─ studio API (HMAC per studio)    │
│                                          ├─ scheduled(): Cron */5 menit         │
│                                          │   ├─ pull adapters (per studio)      │
│                                          │   ├─ heartbeat & status deriver      │
│                                          │   ├─ command dispatcher              │
│                                          │   ├─ notifier (Telegram)             │
│                                          │   └─ rollup harian 00:05 WIB         │
│                                          └─ bindings: D1 `hq`, secrets          │
│  D1 `harstroong_hq` (SQLite) — registry, events, runs, tasks, commands,         │
│                                 finance, notifications, audit                   │
└─────────────────────────────────────────────────────────────────────────────────┘
        ▲ pull (GitHub API, token read-only)        ▲ push (HTTPS + HMAC)
        │                                           │
  STUDIO-001 GeoKaizen (repo privat, Actions,   STUDIO-00N (kontrak standar)
  Managed Agents, console Worker sendiri)
        ▲
  GitHub Actions repo dashboard-ai-agent: CI (tes) + deploy (wrangler) + backup terjadwal
```

## 2. Komponen dan tanggung jawab
| Komponen | Teknologi | Tanggung jawab |
|---|---|---|
| Frontend | React + Vite + TypeScript, disajikan sebagai Workers static assets | 10 modul UI, polling API 30 dtk, responsif desktop/HP |
| API gateway | Worker + Hono | Routing, auth (Access JWT / HMAC), validasi skema, rate limit sederhana, versi `/api/v1` |
| Backend services | Modul TS di Worker yang sama | registry, ingestion, status deriver, tasks, commands, finance, notifier, audit |
| Central database | Cloudflare D1 | Sumber kebenaran HQ (lihat `02-database-schema.md`) |
| Studio registry | Tabel `studios` + `studio_credentials` | Daftar studio, mode integrasi, interval heartbeat, adapter |
| Agent registry | Tabel `agents` | Agent per studio (nama, jabatan, model, avatar, budget) — **disinkron dari studio**, bukan dibuat HQ |
| Event ingestion | `POST /api/v1/ingest/*` + pull adapters | Terima/ambil snapshot & event, idempoten (`event_id` unik) |
| Heartbeat monitoring | Cron + tabel `heartbeats` | Studio offline bila tidak melapor > 3× interval → notifikasi |
| Task management | Tabel `tasks` | Cermin antrian studio + tugas yang dibuat dari Command Center |
| Command routing | Tabel `commands` + dispatcher | Pull model (studio ambil) atau adapter push (GeoKaizen inbox) |
| Authentication | Cloudflare Access + JWT check; HMAC studio | Owner-only UI; mesin studio pakai kunci per studio |
| Audit logs | Tabel `audit_log` (append-only) | Semua perintah, perubahan konfigurasi, login, kegagalan ingest |
| Notification service | Tabel `notifications` + Telegram Bot API | Critical langsung, ringkasan harian 07:00 WIB |
| Financial tracking | `cost_entries`, `revenue_entries`, `subscriptions` | Biaya/pendapatan per studio & agent dengan label kualitas data |
| Cloud deployment | GitHub Actions → `wrangler deploy` | Deploy setelah tes lulus; migrasi D1 lewat `wrangler d1 migrations apply` |
| Backup & recovery | D1 Time Travel (7 hari, free) + ekspor terenkripsi mingguan | Pemulihan titik waktu; data turunan bisa dibangun ulang dari studio |

## 3. Alur data utama
**A. Pull (GeoKaizen, tahap awal)** — Cron */5 → adapter `geokaizen` membaca `studio/ai/dashboard/data.json` di branch
Master Control via GitHub Contents API (token fine-grained *read-only*, 1 repo) → map ke *Studio Snapshot v1* →
validasi skema → diff dengan state DB → tulis perubahan + event turunan → heartbeat studio = waktu `generated_at` snapshot.
Hemat CPU: lewati bila `ETag`/`sha` file sama dengan sebelumnya (respons 304 / sha identik).

**B. Push (studio baru / GeoKaizen tahap lanjut)** — Studio mengirim `POST /api/v1/ingest/events` (array event) dan/atau
`/ingest/snapshot`, header `X-HQ-Studio`, `X-HQ-Timestamp`, `X-HQ-Signature` (HMAC-SHA256). Ditolak bila timestamp
> 5 menit atau `event_id` sudah ada (idempoten).

**C. Perintah** — Owner membuat perintah di Command Center → `commands` (status `pending`, perlu konfirmasi bila
`risk=high`) → audit → dispatcher: *pull model*: studio memanggil `GET /api/v1/studio/commands` lalu `ack` & `result`;
*adapter push*: untuk GeoKaizen ditulis sebagai file inbox di branch Master Control (mekanisme yang sudah dipakai console
GeoKaizen). Hasil kembali sebagai event `command.result`.

**D. Notifikasi** — Status deriver membuat `notifications` (critical: studio offline, run error, budget ≥ 80%, perintah
gagal) → Telegram langsung; non-critical masuk ringkasan harian.

## 4. Desain hemat free tier
| Batas free (terverifikasi) | Strategi |
|---|---|
| 100.000 request/hari Worker | Polling UI 30 dtk ≈ 2.880 req/hari per tab terbuka; aset statis tidak dihitung |
| CPU 10 ms per invocation | Pull hanya bila sha berubah; diff ringan; rollup dipecah per studio per run |
| 5 Cron Trigger per akun (1 sudah dipakai console GeoKaizen) | HQ cukup **1** cron `*/5`; job harian dipilih berdasarkan menit |
| 50 subrequest per invocation | Maks ~10 studio per run cron; lebih dari itu → round-robin |
| D1: 5 jt baris dibaca & 100 rb ditulis per hari, 500 MB/DB | Tulis hanya diff; event lama diringkas ke `daily_rollups` setelah 90 hari |

Bila batas mendekati (pantau di System Administration), opsi naik: Workers Paid $5/bulan (butuh izin owner).

## 5. Kenapa bukan alternatif lain
| Alternatif | Alasan tidak dipilih untuk v1 |
|---|---|
| Supabase (Postgres) | Free plan di-pause bila aktivitas DB rendah 7 hari; vendor tambahan; HQ sudah butuh Worker untuk cron |
| Hanya GitHub Actions + file JSON (pola console GeoKaizen) | Jadwal Actions tidak presisi (terbukti di GeoKaizen), tidak ada query/riwayat, repo HQ publik |
| n8n self-host | Perlu server/biaya; n8n tetap bisa jadi *sumber* event lewat kontrak push |
| VPS | Biaya bulanan + perawatan server |
