# 11 — Development Roadmap (revisi 8 Des 2026: integrasi dulu, tampilan belakangan)

| Phase | Nama | Hasil utama | Aksi owner | Gerbang lulus |
|---|---|---|---|---|
| 00 | Master Blueprint & Architecture | Arsitektur connector, protokol HCP, discovery + probe runtime tervalidasi read-only ke GeoKaizen, skema, dokumen | Setujui arsitektur | Laporan PHASE-00-REPORT rev 2 |
| 01 | Connector Core | Worker + D1 + Access; Event Gateway (`/hooks/*` + verifikasi signature); Central Registry; GitHub App auth; adapter `github-repo` (discovery) + `github-actions` (runtime, webhook + poll); Health Monitor; alur Add New Brand langkah 1–7; UI minimal (daftar brand/koneksi/status + sumber bukti) | Buat GitHub App (panduan disiapkan), aktifkan Zero Trust Free, API token Cloudflare → GitHub secret | Webhook `workflow_job` dari repo uji tercatat < 10 dtk; rekonsiliasi menutup webhook yang sengaja dibuang; orang lain tidak bisa login |
| 02 | GeoKaizen Integration | Pasang App di `geokaizen-engine` (read-only); adapter `repo-state-snapshot`; adapter `claude-managed-agents` (webhook + `GET /v1/sessions`); pemetaan 8 agent ↔ ID runtime; deteksi jadwal terlewat | Pasang App; daftarkan webhook Managed Agents + API key terpisah khusus HQ | Status 8 agent dari bukti runtime; 0 commit HQ ke GeoKaizen; selisih HQ vs runtime = 0 pada uji acak |
| 03 | Command & CEO Channel | Command Router + izin + approval + audit; `brand-gateway` HCP (endpoint kecil di console GeoKaizen, izin owner) untuk perintah & chat Selena; laporan eksekutif | Setujui perubahan kecil di console GeoKaizen **atau** pilih jalur `git-inbox` | `check` & `ceo.message` end-to-end dengan ack + balasan Selena tercatat |
| 04 | Dashboard & Virtual Office | 10 modul UI di atas data nyata; Virtual Office 2D animasi dari E2/E3 | — | Tidak ada animasi kerja tanpa bukti (tes) |
| 05 | Financial & Analytics | Biaya/pendapatan per brand/agent, langganan, profit, perbandingan brand | Isi langganan/pendapatan manual yang belum otomatis | Semua angka berlabel kualitas data |
| 06 | Notification & Automation | Telegram critical + harian; aturan alert; (opsional) Harstroong MCP untuk Claude Chat | Bot Telegram baru | Alert ≤ 10 menit |
| 07 | Cloud Deployment hardening | Observability, limit, runbook | — | 7 hari tanpa intervensi |
| 08 | Security, Backup & Recovery | Rotasi kunci, uji restore, secret scan | Lokasi backup | Uji restore lulus |
| 09 | Final Validation | Brand kedua (dummy) via `harstroong.yaml` + HCP push tanpa ubah core | — | Semua kriteria `14` PASS |

Studio Phase 04 (UI) sengaja setelah data & kendali nyata ada, sesuai koreksi owner.
