# 13 — Risk Assessment

Skala: Kemungkinan (K) & Dampak (D) 1–5. Skor = K × D.

| # | Risiko | K | D | Skor | Mitigasi | Pemilik |
|---|---|---|---|---|---|---|
| R1 | Secret/data bocor karena repo HQ publik | 3 | 5 | 15 | Aturan repo publik, secret scan di CI, fixture sintetis, data hanya di D1. **Rekomendasi: pertimbangkan repo privat** (minutes Actions privat 2.000/bulan cukup) | Owner + Claude |
| R2 | Status "working" palsu / menyesatkan | 2 | 4 | 8 | Turunan status berbasis bukti + batas `max_run_minutes`; tes otomatis | Claude |
| R3 | Status dari file repo tertinggal dari runtime (terbukti saat audit) | 5 | 4 | 20 | Status hanya dari adapter runtime E2/E3; file repo = konteks *last known* | Claude |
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
| R14 | Webhook hilang/terlambat/tidak berurutan (GitHub tidak kirim ulang otomatis; webhook Managed Agents beta) | 4 | 3 | 12 | Selalu rekonsiliasi polling + cursor; idempoten per delivery; cek & kirim ulang delivery gagal via API | Claude |
| R15 | API key Anthropic untuk HQ tidak bisa dibatasi read-only | 3 | 4 | 12 | Key terpisah khusus HQ, allowlist GET di kode, spend limit workspace, rotasi; alternatif: status sesi lewat brand gateway | Owner |
| R16 | Pemetaan workflow/sesi → agent salah | 3 | 3 | 9 | Pemetaan dari ID agent platform (bukan nama workflow); discovery dikonfirmasi owner; `harstroong.yaml` untuk brand baru | Claude |
| R17 | Brand tanpa runtime yang bisa dibaca (mis. skrip di laptop) | 3 | 3 | 9 | Tandai `unknown`; tawarkan HCP push / gateway; jangan tampilkan status | Owner |
| R18 | Perubahan kecil di console brand (tahap 03) memengaruhi produksi | 2 | 4 | 8 | Endpoint terpisah, uji di preview, rollback, izin owner per perubahan | Claude |

Risiko tertinggi: **R1 (repo publik)**, **R14 (webhook hilang)**, **R15 (API key tidak read-only)** — R1 & R15 butuh keputusan owner.
