# 10 — Cost Estimation

Semua angka batas di bawah dicek dari dokumentasi resmi Cloudflare, GitHub, dan Supabase pada 8 Des 2026. Pemakaian
HQ adalah **ESTIMASI** berdasarkan desain (1 studio, 1 owner).

## 1. Biaya bulanan v1
| Item | Plan | Biaya | Status |
|---|---|---|---|
| Cloudflare Workers | Free (100 rb request/hari, CPU 10 ms/invocation) | $0 | Terverifikasi |
| Cloudflare D1 | Free (5 jt baris dibaca/hari, 100 rb ditulis/hari, 5 GB/akun) | $0 | Terverifikasi |
| Cloudflare Access | Zero Trust Free (≤ 50 user) | $0 | Terverifikasi |
| GitHub Actions | Repo publik — runner standar gratis | $0 | Terverifikasi |
| Telegram Bot API | — | $0 | — |
| GitHub App + webhook | — | $0 | Fitur standar GitHub |
| Webhook & API baca Managed Agents | — | $0 token (bukan pemanggilan model) | ESTIMASI, dicek di Phase 02 |
| Token AI untuk HQ | Tidak dipakai di Phase 01–04 (logika berbasis aturan) | $0 | Keputusan desain |
| **Total infrastruktur HQ** | | **$0/bulan** | |

Biaya AI masing-masing studio tetap di budget studio tersebut (tidak berubah karena HQ).

## 2. Estimasi pemakaian vs batas free
| Sumber | Estimasi/hari | Batas free/hari | Sisa ruang |
|---|---|---|---|
| Request Worker (cron 288 + UI 2 tab × polling 30 dtk ≈ 5.760 + studio push ≈ 300) | ≈ 6.400 | 100.000 | ~94% |
| Baris D1 ditulis (diff snapshot + event + heartbeat) | ≈ 3.000–15.000 | 100.000 | ≥ 85% |
| Baris D1 dibaca (query UI ber-index + cron) | ≈ 0,5–1,5 jt | 5.000.000 | ≥ 70% |
| Penyimpanan D1 | < 20 MB/tahun/studio | 500 MB/DB | sangat lega |
| GitHub API (rekonsiliasi runs + snapshot per brand tiap 5 menit) | ≈ 600 per brand | 5.000/jam per instalasi App | lega |
| Webhook masuk (GitHub + Managed Agents) per brand aktif | ≈ 200–1.000 | termasuk dalam 100 rb request | lega |

Kapasitas kira-kira: ±8–10 studio aktif sebelum perlu desain ulang pembagian cron (batas 50 subrequest/invocation).

## 3. Opsi berbayar (hanya dengan persetujuan owner)
| Opsi | Kapan perlu | Biaya |
|---|---|---|
| Workers Paid | Request/CPU/D1 mendekati batas free, atau > 10 studio | $5/bulan (sudah termasuk kuota D1 jauh lebih besar) |
| Domain sendiri | Ingin URL `hq.<domain>` | ESTIMASI ±$10–15/tahun, cek harga saat beli |
| Fitur rekomendasi AI (Phase 05, opsional) | Ringkasan/insight otomatis | ESTIMASI < $2/bulan dengan model kecil + cap bulanan; default mati |

## 4. Biaya pengembangan
Dikerjakan lewat sesi Claude (paket owner yang sudah ada). Tidak ada vendor/kontraktor tambahan.
