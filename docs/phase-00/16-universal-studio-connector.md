# 16 — Universal Studio Connector (inti arsitektur, revisi 8 Des 2026)

Harstroong **menghubungkan** sistem AI yang sudah berjalan di banyak repository. Tidak memindahkan repo, tidak membuat
ulang agent, tidak mengambil alih CEO brand. Setiap brand tetap berjalan normal walaupun Harstroong mati.

## 1. Prinsip bukti: repo ≠ aktivitas
Repository hanya membuktikan **konfigurasi**. Status "aktif" wajib berasal dari **runtime** yang sebenarnya.

| Level bukti | Sumber | Contoh | Boleh menampilkan `working`? |
|---|---|---|---|
| E0 config | Isi repo (workflow, `agents.json`, prompt) | "Ada 8 agent dan 9 workflow" | Tidak |
| E1 snapshot | File status yang ditulis brand (`data.json`, `STATUS.md`) | "Task X blocked per 01:08" | Tidak (hanya *last known*) |
| E2 poll runtime | API runtime dibaca berkala (≤ 5 menit) | GitHub Actions run `in_progress`, sesi Managed Agents `running`, eksekusi n8n `running` | Ya, ditandai "≤5 mnt" |
| E3 webhook runtime | Runtime mengirim event saat terjadi | `workflow_job` in_progress, `session.status_run_started` | Ya, real-time |

Setiap status di dashboard menampilkan **sumber + level bukti + waktu bukti**. Webhook selalu dipasangkan dengan
rekonsiliasi polling, karena webhook bisa hilang (GitHub tidak mengirim ulang otomatis delivery yang gagal).

## 2. Lapisan arsitektur
```
┌──────────── BRAND (milik brand, tidak diubah HQ) ────────────┐
│ Repo · CEO agent · agent · workflow · runtime · console/API   │
└───┬───────────────┬───────────────┬───────────────┬──────────┘
    │ webhook (E3)  │ API read (E2) │ file (E0/E1)  │ kanal perintah/CEO resmi brand
┌───▼───────────────▼───────────────▼───────────────▼──────────┐
│ CONNECTORS (modular, satu instance per brand × adapter)      │
│ discovery · runtime · state · command · ceo_channel · finance │
└───┬──────────────────────────────────────────────────────────┘
┌───▼──────────────────── HARSTROONG CORE ─────────────────────┐
│ Event Gateway (1 pintu: verifikasi tanda tangan, normalisasi  │
│   ke HCP event, idempoten, simpan delivery)                   │
│ Central Registry (brand, CEO, agent, koneksi, ID runtime)     │
│ Status Engine (status dari bukti E2/E3 + freshness)           │
│ Command Router (izin, approval, audit, pengiriman, ack)       │
│ Comms Hub (thread owner↔CEO, laporan eksekutif)               │
│ Health Monitor (uji koneksi, jadwal terlewat, heartbeat)      │
│ Notifier (Telegram)                                           │
└───┬──────────────────────────────────────────────────────────┘
    Web dashboard · Telegram · (opsional) Harstroong MCP untuk Claude Chat
```
Runtime HQ: Cloudflare Worker + D1 + 1 Cron (lihat `01-system-architecture.md`).

## 3. Katalog adapter
| Adapter | Peran | Bukti | Cara terhubung | Perubahan di brand |
|---|---|---|---|---|
| `github-repo` | discovery | E0 | GitHub App / token read-only (Contents, Metadata) | Tidak ada |
| `github-actions` | runtime | E2 + E3 | API `actions/runs`, `jobs` (poll) + webhook `workflow_run`/`workflow_job` | Tidak ada (izin App/webhook = setting) |
| `claude-managed-agents` | runtime, finance | E2 + E3 | API `GET /v1/sessions` (filter status) + webhook sesi dari Console | Tidak ada (setting Console + API key terpisah) |
| `n8n` | runtime, command | E2 (+E3 bila brand menambah node) | API `/api/v1/executions` (n8n berbayar/self-host) | Opsional: node webhook ke HQ |
| `http-api` | runtime/state | E2 | Endpoint status milik brand, mapping JSON → HCP | Tidak ada bila endpoint sudah ada |
| `database` | state/finance | E1/E2 | Query read-only ke view/REST (Supabase/Postgres/D1) | Opsional: view khusus |
| `repo-state-snapshot` | state | E1 | Baca file status di repo | Tidak ada |
| `brand-gateway` | command, ceo_channel, runtime | E2/E3 | Endpoint HCP di console/API brand, auth HMAC | **Ya** (kecil, izin owner) |
| `git-inbox` | command | — | Tulis file inbox via GitHub Contents API | Tidak ada kode, tapi butuh token **tulis** (risiko tinggi) |
| `hcp-push` | semua | E3 | Brand mengirim event HCP ke `/hooks/hcp/:brand` | Ya (untuk brand baru) |

Adapter baru = 1 modul + tes kontrak. Core tidak berubah.

## 4. Alur "Add New Brand" (7 langkah, terotomasi)
| # | Langkah | Yang dilakukan sistem | Lulus bila |
|---|---|---|---|
| 1 | Owner menambah sumber | Input: URL repo GitHub dan/atau endpoint integrasi (gateway, n8n, API) | Format valid |
| 2 | Verifikasi akses | GitHub: App terpasang / token bisa `GET repo` + `actions/runs`. Endpoint: ping bertanda tangan | Semua sumber menjawab 200 |
| 3 | Discovery | `connector/discovery/repo-discovery.mjs`: workflow + jadwal + nama secret, registry agent, provider, gateway, kanal perintah, export n8n, file status, `harstroong.yaml` | Laporan discovery tersimpan |
| 4 | Rencana adapter | Rekomendasi adapter + kredensial yang dibutuhkan + perubahan brand (biasanya **nol**) | Owner menyetujui rencana |
| 5 | Validasi koneksi | Uji tiap adapter: tarik run terakhir, list sesi, ping gateway, uji webhook (payload uji bertanda tangan) | Semua uji lulus; yang gagal ditandai, tidak diam-diam diabaikan |
| 6 | Registrasi | Brand, CEO, agent, pemetaan ID runtime (agent ↔ id Managed Agent / workflow / workflow n8n) masuk registry | Owner konfirmasi daftar agent & CEO |
| 7 | Monitoring aktif | Webhook diterima + cron rekonsiliasi + health check; status mulai tampil dengan level bukti | Bukti runtime pertama diterima |

Langkah 2–5 dapat diulang kapan saja ("Re-discover") tanpa mengganggu brand.

## 5. Komunikasi dua arah & CEO
- **HQ → brand:** `command` (HCP v1) masuk Command Router → cek `command_permissions` (tipe diizinkan, risiko,
  approval) → dikirim lewat adapter command brand → `command.ack` → `command.result`. Semua tercatat di audit.
- **CEO channel:** owner menulis ke CEO brand dari HQ → disimpan di `ceo_messages` → dikirim sebagai command
  `ceo.message` lewat **kanal CEO resmi brand** (bukan membuat agent baru). Balasan CEO kembali sebagai event
  `ceo.reply`. HQ tidak menjawab atas nama CEO.
- **Executive reporting:** laporan harian/mingguan buatan CEO brand diambil sebagai `report.published`; HQ menyusun
  ringkasan lintas brand berbasis aturan (opsional AI ber-budget).
- **Error reporting:** run gagal, sesi `terminated/budget_reached`, jadwal terlewat, koneksi putus → notifikasi.

## 6. Independensi brand (HQ boleh mati)
- HQ tidak pernah berada di jalur eksekusi brand. Perintah asinkron dan opsional; brand tidak menunggu HQ.
- Saat HQ pulih: rekonsiliasi dari cursor terakhir (list runs sejak waktu X, list sesi, cek delivery webhook gagal
  lewat API dan kirim ulang) → tidak ada celah status permanen.
- Kredensial HQ ke brand default **read-only**. Jalur tulis hanya lewat gateway brand atau token terbatas yang disetujui.

## 7. Akses GitHub: GitHub App "Harstroong HQ" (rekomendasi)
| Opsi | Kelebihan | Kekurangan |
|---|---|---|
| **GitHub App** (dipasang per repo brand) | Token instalasi berumur pendek, izin per repo (Actions read, Contents read, Metadata), webhook terpusat untuk semua repo terpasang, cabut = uninstall | Owner membuat App sekali; HQ menyimpan private key App |
| Fine-grained PAT per repo | Cepat | Kedaluwarsa manual, satu token per repo, webhook harus dipasang per repo |
Phase 01 memverifikasi App + webhook `workflow_run`/`workflow_job` end-to-end sebelum dipakai untuk GeoKaizen.

## 8. Bukti validasi Phase 00 (read-only ke GeoKaizen)
- Discovery menemukan 9 workflow (beserta jadwal & nama secret), registry 8 agent, 11 provider, 1 gateway Worker,
  kanal perintah inbox, 1 export n8n — tanpa menulis apa pun.
- Probe runtime GitHub Actions membaca run nyata dan mendeteksi **workflow terjadwal yang tidak pernah berjalan** serta
  **jadwal yang terlewat** — temuan yang tidak terlihat dari file status di repo.
- Perbandingan sumber: aktivitas agent komunitas tercatat di runtime (run workflow + ledger) sementara snapshot
  dashboard repo masih menunjukkan aktivitas lama → membuktikan perlunya adapter runtime.
- Tes offline: `connector/test/connector.test.mjs` (12/12).
