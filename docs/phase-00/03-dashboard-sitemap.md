# 03 — Dashboard Sitemap

Sidebar kiri (desktop) / bottom bar + menu (HP). Semua rute di bawah `https://<hq-domain>/`, dilindungi Cloudflare Access.

| # | Modul | Rute | Halaman & isi | Phase |
|---|---|---|---|---|
| 01 | Executive Overview | `/` | Kartu: total studio, total agent, agent working/idle/blocked/error/offline, task aktif, approval pending, output produksi (7 hari), revenue, biaya, net profit (dengan label kualitas data). Feed "perlu perhatian". | 01 |
| 02 | Studio Management | `/studios` | Direktori studio, health (online/offline, heartbeat terakhir), performa ringkas | 01 |
| | | `/studios/new` | Wizard **Add New Brand** 7 langkah: sumber (repo/endpoint) → verifikasi akses → discovery → rencana adapter → validasi → registrasi → monitoring | 01 |
| | | `/studios/:id/connections` | Koneksi per adapter: status, level bukti, uji koneksi, cursor rekonsiliasi | 01 |
| | | `/studios/:id` | Profil studio: agent, task, produksi, biaya, integrasi | 01 |
| | | `/studios/:id/settings` | Interval heartbeat, `max_run_minutes`, adapter, rotasi kunci, arsip studio | 02 |
| 03 | AI Agent Management | `/agents` | Tabel semua agent lintas studio: avatar, jabatan, studio, model, status aktual, task sekarang, heartbeat terakhir, success rate 7 hari, biaya bulan ini | 01 |
| | | `/agents/:id` | Detail: riwayat task, riwayat run, error history, biaya per hari | 02 |
| 04 | Virtual AI Office | `/office` | Lantai per studio + CEO Room (Hari) + Meeting Room. Karakter per agent di mejanya; animasi hanya dari status aktual. Klik karakter → panel detail agent | 03 |
| | | `/office/:studio` | Lantai satu studio (deep link) | 03 |
| 05 | Master Command Center | `/command` | Composer instruksi (target brand/agent, tipe, prioritas), antrian, status routing + ack, pause/resume (bila diizinkan) | 03 |
| | | `/command/ceo/:brand` | Thread chat owner ↔ CEO brand + laporan eksekutif CEO | 03 |
| | | `/command/audit` | Audit trail semua instruksi (filter studio/agent/aktor/tanggal) | 04 |
| 06 | Production Center | `/production` | Pipeline (idea→script→production→QC→ready→scheduled→published), antrian, selesai, QC pass/fail, jadwal publikasi, riwayat | 02 |
| 07 | Financial Center | `/finance` | Revenue/biaya per studio & agent, API usage, langganan, profit harian/mingguan/bulanan; badge ACTUAL / ESTIMASI / BELUM ADA DATA | 05 |
| 08 | Notification & Approval | `/inbox` | Tab: Critical, Approval pending, Selesai, System, Budget. Tombol approve/reject (tercatat audit). Setelan Telegram | 06 |
| 09 | Analytics & Intelligence | `/analytics` | Performa harian/mingguan/bulanan, produktivitas agent, perbandingan studio, rekomendasi operasional (berbasis aturan; AI opsional & ber-budget) | 05 |
| 10 | System Administration | `/system` | Health integrasi (GitHub, n8n, Telegram, D1), pemakaian free tier, kredensial (hanya metadata), akses, backup & restore, versi deploy | 02–08 |

## Navigasi & pola
- Header: pemilih studio (All / per studio), indikator "data per HH:MM WIB", lonceng notifikasi.
- Setiap angka bisa diklik ke sumbernya (studio/run/entri keuangan) → prinsip "data aktual".
- HP: Overview, Office, Inbox, Command, Lainnya (5 tab bawah).
