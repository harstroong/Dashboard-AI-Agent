# 00 — Master Blueprint

**Proyek:** Harstroong — AI Headquarters · **Owner/CEO:** Hari · **Repo:** `harstroong/dashboard-ai-agent` (publik)
**Tagline:** One Command. Infinite Possibilities. · **Versi blueprint:** 1.0 (Phase 00, 8 Des 2026)

## 0. Revisi 8 Des 2026 — Master Architecture Correction
Tujuan utama dipertegas: Harstroong **menghubungkan AI Agent yang sudah berjalan di repository berbeda** ke satu
dashboard. Konsekuensi yang mengubah blueprint v1:
1. **Repo ≠ bukti aktivitas.** Status agent diambil dari runtime asli (GitHub Actions, Claude Managed Agents, n8n, API
   brand) lewat webhook + polling rekonsiliasi. File status di repo hanya konteks (*last known*).
2. **Universal Studio Connector** (adapter modular + discovery otomatis + alur Add New Brand 7 langkah) menjadi inti
   sistem. Detail: `16-universal-studio-connector.md`.
3. **Komunikasi dua arah & kanal CEO**: owner berbicara ke CEO tiap brand lewat kanal resmi brand; HQ tidak
   menggantikan CEO. Laporan eksekutif brand diagregasi.
4. **Satu Event Gateway & satu Central Registry**, protokol standar HCP v1 (event, command, manifest `harstroong.yaml`).
5. Evaluasi kemampuan Claude Chat/Artifacts/MCP/GitHub/n8n/API/webhook/cloud: `17-capability-evaluation.md`.
6. Urutan kerja: integrasi aktual dulu, tampilan dashboard belakangan (`11-roadmap.md`).

## 1. Apa yang dibangun
Satu dashboard cloud untuk memantau, mengelola, dan memberi instruksi ke semua AI Studio dan AI Agent milik owner.
Studio tetap jalan sendiri-sendiri; HQ hanya **membaca status** dan **mengirim perintah lewat jalur resmi studio**.

```
            Owner (browser / HP, login OTP)
                        │
        ┌───────────────▼────────────────┐
        │  HARSTROONG HQ (Cloudflare)    │   24/7, tidak butuh komputer owner
        │  Web app · API · DB · Cron     │
        └──┬────────────┬────────────┬───┘
   pull/push│     perintah│      notifikasi│
   ┌────────▼───┐ ┌──────▼─────┐ ┌──────▼─────┐
   │ STUDIO-001 │ │ STUDIO-002 │ │  Telegram  │
   │ GeoKaizen  │ │ (nanti)    │ │  owner     │
   └────────────┘ └────────────┘ └────────────┘
```

## 2. Prinsip yang mengikat desain
| Prinsip brief | Konsekuensi desain |
|---|---|
| Single dashboard, multiple studios | Studio & agent = data di registry (DB), bukan kode. Studio baru = registrasi + adapter/kontrak. |
| Studio tetap independen; jangan ganggu sistem berjalan | Integrasi GeoKaizen tahap awal **zero-touch** (pull read-only). Perubahan apa pun di GeoKaizen = opsional + izin owner. |
| Jangan buat ulang agent | HQ tidak punya agent sendiri; agent tetap milik studio. HQ hanya cermin + jalur perintah. |
| Data aktual, bukan simulasi | Status agent diturunkan dari bukti (event/run). Tanpa bukti → `idle`/`unknown`, bukan `working`. |
| 24/7 saat komputer owner mati | Semua runtime di Cloudflare (Worker + Cron + D1). Tidak ada komponen di laptop. |
| Utamakan infrastruktur yang ada; tanpa langganan baru | Cloudflare (akun sudah dipakai console GeoKaizen) + GitHub + Telegram. Semua free tier. |

## 3. Keputusan arsitektur utama (ringkas)
1. **Runtime:** 1 Cloudflare Worker `harstroong-hq` = API gateway + backend + penyaji web app (static assets).
2. **Database pusat:** Cloudflare D1 (SQLite serverless, free 5 GB/akun, 500 MB/DB). Supabase ditolak untuk v1 karena
   free plan di-pause setelah 7 hari aktivitas rendah dan menambah vendor kedua.
3. **Ingestion = Event Gateway tunggal** untuk webhook runtime (GitHub, Managed Agents, n8n), push HCP dari brand, dan
   hasil polling adapter. Semua dinormalisasi ke HCP event, idempoten, ditandai level bukti (E0–E3).
4. **Monitoring:** webhook real-time + 1 Cron Trigger tiap 5 menit untuk rekonsiliasi, uji koneksi, jadwal terlewat,
   heartbeat, alert, rollup harian.
5. **Perintah & CEO:** Command Router dengan matriks izin per brand, approval untuk risiko tinggi, audit. Jalur kirim
   utama = **brand gateway** (endpoint HCP di console/API brand, auth HMAC); `git-inbox` hanya bila disetujui owner.
   GitHub diakses lewat **GitHub App "Harstroong HQ"** (read-only, token pendek, webhook terpusat).
6. **Auth owner:** Cloudflare Access (OTP email, gratis ≤50 user) + verifikasi JWT Access di Worker.
7. **Notifikasi:** Bot Telegram baru khusus HQ (terpisah dari bot GeoKaizen).
8. **Keuangan:** setiap angka diberi label `actual` / `estimate` / `unavailable`. Profit bersih hanya dihitung bila
   pendapatan & biaya actual tersedia.

## 4. Pembagian peran: apa yang bisa dan tidak bisa
| Komponen | Bisa | Tidak bisa |
|---|---|---|
| Claude Chat / Artifacts | Perencanaan, dokumen, prototype visual interaktif (data statis/snapshot) | Proses background 24/7, cron, menyimpan secret, menerima webhook |
| Claude Code (sesi cloud) | Menulis kode, tes, commit/push, audit repo | Hidup terus; sesi berakhir setelah tugas. Bukan runtime produksi |
| Claude Managed Agents (dipakai GeoKaizen) | Sesi agent terjadwal/terpicu dengan budget cap | Tidak dikelola HQ secara langsung; tetap lewat orkestrator studio |
| GitHub Actions | CI/CD, job terjadwal (studio) | Jadwal tidak presisi; di repo publik jadwal mati setelah 60 hari tanpa aktivitas |
| Cloudflare Worker + Cron + D1 | API 24/7, cron 5 menit, DB, auth | CPU 10 ms/invocation & 5 cron/akun di free plan (perlu desain hemat) |

## 5. Lingkup 10 modul
Executive Overview · Studio Management · AI Agent Management · Virtual AI Office · Master Command Center ·
Production Center · Financial Center · Notification & Approval Center · Analytics & Intelligence · System Administration.
Rute & isi: `03-dashboard-sitemap.md`. Urutan pembangunan: `11-roadmap.md`.

## 6. Definisi status (dipakai di semua modul)
| Status | Arti | Bukti yang diwajibkan |
|---|---|---|
| `working` | Sedang menjalankan sesi | Event `run.started` tanpa `run.finished`, umur < `max_run_minutes` studio |
| `idle` | Sehat, tidak ada sesi | Studio online, tidak ada run terbuka |
| `queued` | Ada tugas menunggu | Task milik agent berstatus `todo` |
| `blocked` | Tugas tertahan | Task milik agent berstatus `blocked` |
| `error` | Run terakhir gagal | `run.finished` status gagal dan belum ada run sukses sesudahnya (24 jam) |
| `offline` | Studio tidak melapor | Heartbeat studio > 3× interval yang dijanjikan |
| `paused` | Studio dijeda owner | Flag `paused` dari studio |
| `unknown` | Data tidak cukup | Selain di atas |

## 7. Hal yang sengaja TIDAK dilakukan di Phase 00
Tidak ada deploy, tidak ada token baru, tidak ada perubahan pada GeoKaizen, tidak ada biaya. Semua isi folder ini
adalah rencana + kontrak + prototype yang sudah divalidasi secara offline.
