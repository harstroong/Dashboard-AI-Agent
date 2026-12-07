# 14 — Acceptance Criteria

Setiap kriteria harus dibuktikan (tes otomatis, log, atau tangkapan layar), bukan klaim.

## Phase 00 (fase ini, revisi 2)
| # | Kriteria | Bukti |
|---|---|---|
| 00.1 | Arsitektur integrasi aktual (connector, event gateway, registry, HCP, CEO channel) terdokumentasi | `16`, `01`, `04` |
| 00.2 | Kemampuan & batasan platform dievaluasi dari sumber resmi | `17` |
| 00.3 | Discovery read-only berjalan pada repo GeoKaizen dan menemukan workflow, agent, provider, gateway, kanal perintah | `connector/discovery/` + hasil privat |
| 00.4 | Probe runtime membaca run nyata GeoKaizen dan mendeteksi jadwal terlewat | `connector/probes/` + hasil privat |
| 00.5 | Skema registry/koneksi/CEO/laporan valid | `python3 db/test_schema.py` (27 tabel) |
| 00.6 | Kontrak HCP (event, snapshot, command, manifest) valid | `node contracts/test/validate.mjs` |
| 00.7 | Tidak ada perubahan di GeoKaizen; tidak ada secret/data operasional di repo publik | 0 commit ke GeoKaizen; secret scan |

## Phase 01–09 (ringkas)
| Phase | Kriteria utama |
|---|---|
| 01 | Login hanya owner; webhook GitHub App terverifikasi & idempoten; rekonsiliasi menutup webhook yang dibuang; alur Add New Brand 1–7 lulus pada repo uji. |
| 02 | Status 8 agent GeoKaizen berasal dari bukti runtime (sesi/run) dengan sumber & waktu bukti; jadwal terlewat terdeteksi; 0 commit HQ ke GeoKaizen. |
| 03 | Virtual Office menampilkan 8 agent + CEO Room + Meeting Room; animasi kerja hanya muncul bila ada run terbuka (tes unit + uji manual); berfungsi di HP. |
| 03/04 | `check` dan `ceo.message` ke GeoKaizen end-to-end (ack + balasan Selena) di audit log; perintah high-risk tidak terkirim tanpa approval. |
| 05 | Semua angka keuangan berlabel ACTUAL/ESTIMASI/BELUM ADA DATA; profit bersih tidak dihitung saat revenue unavailable; total biaya = Σ ledger studio. |
| 06 | Alert critical masuk Telegram ≤ 10 menit; notifikasi duplikat tidak terkirim ulang; approve/reject tercatat. |
| 07 | 7 hari tanpa intervensi; cron sukses ≥ 99%; pemakaian < 50% batas free. |
| 08 | Secret scan di CI aktif; rotasi kunci studio berhasil tanpa downtime; uji restore D1 lulus. |
| 09 | Studio dummy kedua terhubung lewat kontrak push **tanpa** mengubah kode core; semua kriteria di atas PASS. |
