# 13 — Risk Assessment

Skala: Kemungkinan (K) & Dampak (D) 1–5. Skor = K × D.

| # | Risiko | K | D | Skor | Mitigasi | Pemilik |
|---|---|---|---|---|---|---|
| R1 | Secret/data bocor karena repo HQ publik | 3 | 5 | 15 | Aturan repo publik, secret scan di CI, fixture sintetis, data hanya di D1. **Rekomendasi: pertimbangkan repo privat** (minutes Actions privat 2.000/bulan cukup) | Owner + Claude |
| R2 | Status "working" palsu / menyesatkan | 2 | 4 | 8 | Turunan status berbasis bukti + batas `max_run_minutes`; tes otomatis | Claude |
| R3 | Data GeoKaizen tidak real-time (pull dari file yang diperbarui beberapa kali/hari) | 5 | 2 | 10 | Tampilkan "data per HH:MM"; tahap B (event push) bila owner setuju | Owner |
| R4 | Format `data.json` GeoKaizen berubah | 3 | 3 | 9 | Adapter versi + validasi skema; bila gagal → studio `degraded` + alert, data lama tetap tampil | Claude |
| R5 | Batas free Cloudflare (CPU 10 ms, 5 cron/akun, 50 subrequest) | 2 | 3 | 6 | Skip pull bila sha sama, 1 cron, round-robin studio; pantau pemakaian; opsi $5/bulan dengan izin | Claude |
| R6 | Cloudflare Access di `workers.dev` tidak sesuai harapan | 2 | 4 | 8 | Uji di Phase 01 hari pertama; cadangan: verifikasi JWT tetap wajib + domain sendiri (berbayar, izin) atau login GitHub OAuth di Worker | Claude |
| R7 | Token ke GeoKaizen dicuri | 1 | 5 | 5 | Read-only, 1 repo, kedaluwarsa 90 hari, terenkripsi; token tulis hanya bila disetujui, atau hindari via pull model | Owner |
| R8 | Perintah salah sampai ke studio | 2 | 4 | 8 | Allowlist, konfirmasi, approval high-risk, kedaluwarsa, audit, kill switch | Claude |
| R9 | Jadwal GitHub Actions tidak presisi / mati 60 hari (repo publik) | 4 | 2 | 8 | HQ tidak bergantung pada cron Actions (pakai Cloudflare Cron); Actions hanya CI & backup | Claude |
| R10 | Kehilangan data HQ | 1 | 4 | 4 | D1 Time Travel 7 hari + ekspor terenkripsi mingguan + rebuild dari studio | Claude |
| R11 | Biaya diam-diam naik | 1 | 3 | 3 | Free tier only; langganan wajib `approved_by`; alert pemakaian 80% batas | Owner |
| R12 | Satu orang (owner) = satu-satunya akses | 3 | 3 | 9 | Akses darurat: email cadangan di Access allowlist; dokumen pemulihan di Phase 08 | Owner |
| R13 | Konsol GeoKaizen dan HQ tumpang tindih / membingungkan | 3 | 2 | 6 | HQ = pusat pantau lintas studio; console studio tetap untuk operasi khusus studio; HQ menautkan ke console | Owner |

Risiko tertinggi: **R1 (repo publik)** dan **R3 (kesegaran data)** — keduanya butuh keputusan owner.
