# 14 — Acceptance Criteria

Setiap kriteria harus dibuktikan (tes otomatis, log, atau tangkapan layar), bukan klaim.

## Phase 00 (fase ini)
| # | Kriteria | Bukti |
|---|---|---|
| 00.1 | 16 deliverable tersedia di repo | `docs/phase-00/`, README |
| 00.2 | Skema DB valid & constraint bekerja | `python3 db/test_schema.py` |
| 00.3 | Kontrak studio/event/command valid; adapter GeoKaizen menghasilkan snapshot valid | `node contracts/test/validate.mjs` |
| 00.4 | Aturan "tanpa bukti → bukan working" teruji | tes status di `validate.mjs` |
| 00.5 | Tidak ada perubahan di GeoKaizen | 0 commit/push ke `geokaizen-engine` dari sesi ini |
| 00.6 | Tidak ada secret / data operasional di repo publik | scan sebelum commit |
| 00.7 | Prototype interaktif dengan data aktual | Link canvas di `15-prototype.md` |

## Phase 01–09 (ringkas)
| Phase | Kriteria utama |
|---|---|
| 01 | URL HQ hanya bisa dibuka email owner (uji: browser lain tanpa login → ditolak, API tanpa JWT → 401). CI hijau. Migrasi D1 sukses. |
| 02 | Agent/task/run/produksi di HQ cocok 100% dengan `data.json` GeoKaizen pada waktu yang sama. Studio offline terdeteksi ≤ 15 menit saat sumber dimatikan (simulasi). 0 commit HQ ke GeoKaizen. |
| 03 | Virtual Office menampilkan 8 agent + CEO Room + Meeting Room; animasi kerja hanya muncul bila ada run terbuka (tes unit + uji manual); berfungsi di HP. |
| 04 | Perintah `check` ke GeoKaizen: dibuat → dikirim → di-ack → hasil kembali, semuanya di audit log. Perintah high-risk tidak terkirim tanpa approval. |
| 05 | Semua angka keuangan berlabel ACTUAL/ESTIMASI/BELUM ADA DATA; profit bersih tidak dihitung saat revenue unavailable; total biaya = Σ ledger studio. |
| 06 | Alert critical masuk Telegram ≤ 10 menit; notifikasi duplikat tidak terkirim ulang; approve/reject tercatat. |
| 07 | 7 hari tanpa intervensi; cron sukses ≥ 99%; pemakaian < 50% batas free. |
| 08 | Secret scan di CI aktif; rotasi kunci studio berhasil tanpa downtime; uji restore D1 lulus. |
| 09 | Studio dummy kedua terhubung lewat kontrak push **tanpa** mengubah kode core; semua kriteria di atas PASS. |
