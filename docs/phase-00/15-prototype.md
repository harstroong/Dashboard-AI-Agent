# 15 — Interactive Dashboard Prototype

Prototype dibuat sebagai canvas desain interaktif di Claude (privat milik owner; tautan ada di laporan chat owner, tidak
ditulis di repo publik).

## Layar
| Artboard | Modul | Interaksi |
|---|---|---|
| 01 Executive Overview | Overview | Navigasi ke layar lain |
| 04 Virtual AI Office | Virtual Office | Klik karakter → panel detail agent; Floor 01 (GeoKaizen), CEO Office (Hari), Meeting Room, Floor 02 terkunci |
| 03 AI Agent Management | Agents | Klik baris → detail, success rate, riwayat run |
| 05 Master Command Center | Command | Pilih jenis perintah → pratinjau risiko & jalur (kirim nonaktif sampai Phase 04) |
| 07 Financial Center | Finance | Label ACTUAL / ESTIMASI / BELUM ADA DATA |
| Mobile Overview | Overview (HP 390×844) | — |

## Data
- Semua angka berasal dari **snapshot asli** GeoKaizen (`data.json` 8 Des 2026 01:08 WIB), dipetakan dengan adapter
  `adapters/geokaizen.mjs` dan status diturunkan dengan `adapters/status.mjs` (dihitung 04:40 WIB). Tidak ada angka
  karangan; yang tidak tersedia ditulis `BELUM ADA DATA`.
- Karena tidak ada run terbuka saat snapshot, **tidak ada agent yang digambar bekerja** (sesuai prinsip 5 & modul 04).
- Prototype bukan sistem live: data tidak diperbarui otomatis sampai Phase 01–02.

## Yang belum ada di prototype
Studio Management, Production Center, Notification & Approval, Analytics, System Administration (rute & isi ada di
`03-dashboard-sitemap.md`).
