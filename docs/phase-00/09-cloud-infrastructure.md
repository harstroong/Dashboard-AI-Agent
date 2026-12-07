# 09 — Cloud Infrastructure Plan

## 1. Sumber daya
| Sumber daya | Nama | Plan | Catatan |
|---|---|---|---|
| Cloudflare Worker | `harstroong-hq` | Workers Free | API + static assets web app + `scheduled()` |
| Cloudflare D1 | `harstroong_hq` | Free | 1 database (batas free 10 DB/akun, 500 MB/DB) |
| Cron Trigger | `*/5 * * * *` | Free | 1 dari 5 slot per akun. Slot terpakai yang diketahui: 1 (console GeoKaizen) |
| Cloudflare Access | aplikasi `Harstroong HQ` | Zero Trust Free (≤50 user) | OTP email owner; path `/api/v1/ingest/*`, `/api/v1/studio/*`, `/api/v1/health` = bypass (dijaga HMAC) |
| Domain | `*.workers.dev` (v1) | gratis | Opsi domain sendiri nanti (berbayar, izin owner) |
| Telegram Bot | bot baru `Harstroong HQ` | gratis | Terpisah dari bot GeoKaizen |
| GitHub Actions | repo ini | gratis (repo publik) | CI tes, deploy, backup terjadwal |
| GitHub App `Harstroong HQ` | dibuat owner, dipasang per repo brand | gratis | Akses read-only + webhook terpusat ke `/hooks/github` |
| Webhook Managed Agents | Console Anthropic, per workspace brand | gratis | Event sesi ke `/hooks/anthropic` |

**Akun Cloudflare:** memakai akun yang sama dengan console GeoKaizen (sudah ada) — tidak perlu akun/langganan baru.
Worker HQ dan Worker GeoKaizen tetap terpisah (independen).

## 2. Lingkungan
| Env | Tujuan | Data |
|---|---|---|
| `local` | `wrangler dev` + D1 lokal | Fixture sintetis |
| `production` | Worker + D1 produksi | Data asli |
Tidak ada staging terpisah di v1 (hemat batas free); setiap deploy wajib lulus tes + migrasi diuji di D1 lokal dulu.

## 3. Pipeline deploy (GitHub Actions)
```
push ke main ──► job test: npm test (kontrak, adapter, status, skema SQL) + secret scan + build web
              └► job deploy (hanya bila test lulus, branch main):
                   wrangler d1 migrations apply harstroong_hq --remote
                   wrangler deploy
                   smoke test: GET /api/v1/health == ok
```
Secret repo: `CLOUDFLARE_API_TOKEN` (izin minimal: Workers Scripts Edit, D1 Edit, Account read), `CLOUDFLARE_ACCOUNT_ID`.
Secret Worker diisi sekali lewat `wrangler secret put` (bukan dari repo).

## 4. Jadwal cron (1 trigger, dispatch berdasarkan menit WIB)
| Setiap | Job |
|---|---|
| 5 menit | pull adapter (skip bila sha sama), heartbeat check, turunkan status agent, dispatch perintah, kirim notifikasi critical |
| 00:05 WIB | rollup harian, pembersihan event > 90 hari |
| 07:00 WIB | ringkasan harian ke Telegram |
| Minggu 03:00 WIB | cek kedaluwarsa token & kunci (peringatan 14 hari sebelum) |

## 5. Backup & recovery
| Lapisan | Mekanisme | RPO / RTO |
|---|---|---|
| D1 Time Travel | Bawaan D1 (free: 7 hari) — restore ke titik waktu | RPO menit, RTO < 30 menit |
| Ekspor mingguan | GitHub Actions: `wrangler d1 export` → enkripsi (AES-256, kunci di secret) → disimpan di lokasi privat (keputusan Phase 08: repo privat backup atau R2) | RPO 7 hari |
| Rebuild dari sumber | Data status/run/produksi dapat ditarik ulang dari studio; yang tidak bisa dibangun ulang: perintah, audit, entri keuangan manual | — |
| Kode & skema | Git (repo ini) | — |

Uji restore wajib di Phase 08 (restore ke D1 lokal + bandingkan jumlah baris).

## 6. Observability
Workers Logs (free, retensi 3 hari) · tabel `heartbeats` & `settings.last_cron_at` · halaman System Administration
menampilkan: cron terakhir, durasi, error pull per studio, pemakaian request/D1 harian vs batas free.
