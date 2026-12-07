# 11 — Development Roadmap

| Phase | Nama | Hasil utama | Aksi owner | Gerbang lulus |
|---|---|---|---|---|
| 00 | Master Blueprint & Architecture | 16 deliverable ini, kontrak + adapter + skema tervalidasi, prototype | Review & setujui blueprint | Laporan PHASE-00-REPORT, keputusan owner |
| 01 | Dashboard Core Engine | Worker + D1 + migrasi + auth Access + Overview/Studios/Agents (data fixture), CI/CD | Buat API token Cloudflare (izin minimal) + aktifkan Zero Trust Free + simpan sebagai secret | Deploy hidup di workers.dev, login OTP owner berhasil, orang lain ditolak, tes CI hijau |
| 02 | GeoKaizen Integration | Pull adapter produksi (read-only), Studio Management, Production Center, System health | Buat token GitHub read-only untuk `geokaizen-engine` | Data HQ = data GeoKaizen (selisih 0 untuk agent/task/run), GeoKaizen tidak berubah (0 commit dari HQ) |
| 03 | Virtual AI Office | Denah 2D, lantai per studio, CEO Room, Meeting Room, klik agent → detail, animasi dari status aktual | — | Tidak ada animasi kerja tanpa run terbuka (tes otomatis) |
| 04 | Master Command Center | Composer, antrian, routing (pull model + adapter inbox GeoKaizen), approval high-risk, audit | Putuskan jalur perintah GeoKaizen (token tulis terbatas **atau** GeoKaizen menarik perintah) | Perintah `check` sampai & dibalas end-to-end, tercatat audit |
| 05 | Financial & Analytics | Revenue/biaya per studio/agent, langganan, profit, tren, perbandingan studio, rekomendasi berbasis aturan | Isi data langganan/pendapatan yang belum otomatis | Semua angka berlabel kualitas data; tidak ada profit tanpa revenue actual |
| 06 | Notification & Automation | Inbox, approval, Telegram (critical + harian), aturan alert, dedupe | Buat bot Telegram baru, kirim /start | Alert studio offline masuk < 10 menit (uji simulasi) |
| 07 | Cloud Deployment | Hardening produksi: limit, observability, dokumen operasi | — | 7 hari berjalan tanpa intervensi, cron sukses ≥ 99% |
| 08 | Security, Backup & Recovery | Secret scan CI, rotasi kunci, ekspor terenkripsi, uji restore | Putuskan lokasi backup | Uji restore lulus, pentest ringan (akses tanpa login ditolak) |
| 09 | Final Validation | Uji penerimaan semua modul, studio dummy kedua via kontrak push | — | Semua kriteria di `14-acceptance-criteria.md` PASS |

Prinsip urutan: data dulu (01–02), lalu visual (03), baru kendali (04), uang & alert (05–06), operasi & keamanan (07–09).
Studio baru bisa didaftarkan sejak Phase 02 (kontrak sudah final di Phase 00).
