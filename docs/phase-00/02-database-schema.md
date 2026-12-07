# 02 — Database Schema (Cloudflare D1)

File migrasi: [`0001_init.sql`](../../db/migrations/0001_init.sql) + [`0002_connector.sql`](../../db/migrations/0002_connector.sql)
· Tes: `python3 db/test_schema.py` (27 tabel, constraint status/kualitas data/level bukti, foreign key, audit append-only lulus).

Tambahan revisi 2: `connections`, `connection_checks`, `discovery_reports`, `agent_runtime_ids`, `webhook_deliveries`,
`ceo_messages`, `executive_reports`, `command_permissions`; kolom `studios.ceo_agent_id`, `studios.onboarding_state`,
`agents.status_source/status_evidence/status_evidence_at/is_ceo`.

## Konvensi
- Waktu: ISO-8601 UTC (`TEXT`). Tampilan dikonversi ke WIB di UI.
- Uang: `INTEGER` micro-USD (1 USD = 1.000.000) supaya penjumlahan tidak meleset karena float.
- Setiap angka keuangan/metrik punya `data_quality` = `actual` | `estimate` | `unavailable`.
- ID agent = `<studio_slug>:<agent_key>` (mis. `geokaizen:selena`) → unik lintas studio tanpa ID internal studio.

## Relasi (ERD ringkas)
```
studios 1─* agents 1─* runs *─* (run_agents)
   │  1─* studio_credentials        agents 1─* tasks
   │  1─* events, heartbeats        studios 1─* commands 1─0..1 approvals
   │  1─* production_items          commands 1─* tasks (origin='hq')
   │  1─* cost_entries, revenue_entries, subscriptions, studio_metrics, daily_rollups
   └  1─* notifications             audit_log (append-only, berdiri sendiri)
```

## Tabel per kelompok
| Kelompok | Tabel | Isi utama |
|---|---|---|
| Registry | `studios`, `studio_credentials`, `agents` | Studio (mode integrasi, adapter, interval heartbeat, `max_run_minutes`), kredensial terenkripsi, agent hasil sinkron |
| Ingestion | `events`, `heartbeats`, `runs`, `run_agents` | Event mentah idempoten, denyut studio, sesi kerja agent + biaya per agent |
| Kerja | `tasks`, `commands`, `approvals` | Antrian tugas (dari studio / HQ), perintah owner + status routing, persetujuan |
| Produksi | `production_items` | Item konten per studio: tahap, QC, jadwal, publikasi |
| Keuangan | `cost_entries`, `revenue_entries`, `subscriptions` | Biaya per studio/agent/provider, pendapatan per stream, langganan (wajib `approved_by`) |
| Operasional | `notifications`, `audit_log`, `daily_rollups`, `studio_metrics`, `settings` | Alert + dedupe, jejak audit, ringkasan harian, KPI bebas per studio, konfigurasi |

## Aturan turunan status agent (dijalankan cron, bukan disimpan manual)
```
if studio.status == 'paused'                       -> paused
elif studio.status == 'offline'                    -> offline
elif run terbuka (started, belum finished) dan umur < studio.max_run_minutes -> working
elif run terakhir gagal & tidak ada run sukses sesudahnya (24 jam)          -> error
elif ada task 'blocked' milik agent                -> blocked
elif ada task 'todo'/'in_progress' milik agent     -> queued
elif studio.status == 'online'                     -> idle
else                                               -> unknown
```
Run terbuka yang melewati `max_run_minutes` tanpa `run.finished` ditandai `unknown` + notifikasi warning (bukan dianggap
masih bekerja).

## Retensi & ukuran
- `events`: detail 90 hari, lalu diringkas ke `daily_rollups` dan dihapus (job harian).
- `audit_log`, `commands`, `approvals`, keuangan: disimpan permanen (kecil).
- Estimasi 1 studio aktif: < 20 MB/tahun → jauh di bawah batas 500 MB per database D1 free.
