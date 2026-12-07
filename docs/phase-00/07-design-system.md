# 07 — UI/UX Design System "HQ Dark"

Karakter: premium enterprise, dark mode, hitam–charcoal–electric blue, minimalis-futuristik, tenang (tidak ramai).
Sumber identitas: logo Harstroong (huruf H dengan aksen garis biru + bingkai sudut biru).

## 1. Warna (token)
| Token | Hex | Pakai untuk |
|---|---|---|
| `bg.base` | `#07090D` | Latar aplikasi |
| `bg.surface` | `#0E1218` | Sidebar, kartu |
| `bg.raised` | `#151A23` | Kartu hover, panel, input |
| `border.subtle` | `#232B38` | Garis pembatas |
| `text.primary` | `#F3F6FA` | Teks utama |
| `text.secondary` | `#A9B4C4` | Label, meta (kontras ≥ 4.5:1 di `bg.surface`) |
| `brand.blue` | `#2F8CFF` | Aksi utama, nav aktif, fokus |
| `brand.cyan` | `#5CC8FF` | Aksen logo, highlight data |
| `status.working` | `#22C55E` | Bekerja (bukti run) |
| `status.idle` | `#94A3B8` | Idle |
| `status.queued` | `#3B82F6` | Antri |
| `status.blocked` | `#F59E0B` | Blocked / perlu keputusan |
| `status.error` | `#EF4444` | Error |
| `status.offline` | `#4B5563` | Offline / unknown |
| `quality.actual` | `#22C55E` | Badge ACTUAL |
| `quality.estimate` | `#F59E0B` | Badge ESTIMASI |
| `quality.unavailable` | `#64748B` | Badge BELUM ADA DATA |

Status selalu memakai **warna + teks/ikon** (tidak mengandalkan warna saja).

## 2. Tipografi
- Judul & angka besar: **Space Grotesk** 600–700 (geometris, selaras logo).
- Teks UI: **Inter** 400–600. Angka tabel: `font-variant-numeric: tabular-nums`.
- Skala: 12 / 13 / 14 (body) / 16 / 20 / 24 / 32 / 40 (KPI). Line-height 1.4 body, 1.15 judul.
- Label section: 11–12 px, uppercase, letter-spacing 0.08em, `text.secondary`.

## 3. Ruang, bentuk, efek
- Grid 4 px; padding kartu 20–24; gap 16. Radius: 8 (kontrol), 12 (kartu), 16 (panel besar).
- Bayangan minimal; elevasi dengan perbedaan warna surface + border 1 px.
- Glow biru tipis hanya untuk fokus/elemen aktif (tidak dekoratif).

## 4. Komponen inti
| Komponen | Aturan |
|---|---|
| Sidebar | 248 px, logo + 10 modul (ikon garis 20 px + label), item aktif = latar `bg.raised` + garis kiri biru 2 px |
| KPI card | Label kecil, angka Space Grotesk 32–40, sub-info + badge kualitas data |
| Status pill | Titik warna + teks status; radius penuh; 12 px semibold |
| Data quality badge | `ACTUAL` / `ESTIMASI` / `BELUM ADA DATA` — wajib pada setiap angka keuangan |
| Tabel | Header sticky, baris 48 px, angka rata kanan, scroll horizontal di HP |
| Agent avatar | Lingkaran inisial, warna stabil dari hash `studio:key`, ring status |
| Virtual Office | Denah 2D top-down modern: lantai per studio, CEO Room, Meeting Room; karakter + meja; penanda status di atas kepala |
| Command composer | Target (studio/agent) → tipe → prioritas → pesan → pratinjau risiko → kirim (konfirmasi untuk risk tinggi) |
| Empty state | Jelaskan kenapa kosong + aksi berikutnya (mis. "Belum ada data pendapatan dari studio") |

## 5. Responsif
- ≥1280: sidebar + konten 12 kolom. 768–1279: sidebar ikon saja. <768: bottom tab 5 item, kartu 1–2 kolom,
  Virtual Office dapat di-scroll/zoom, tabel jadi kartu.
- Target sentuh ≥ 44 px, kontras teks ≥ 4.5:1, fokus keyboard terlihat, `prefers-reduced-motion` mematikan animasi kantor.

## 6. Prototype
Prototype interaktif Phase 00 memakai token di atas: lihat `15-prototype.md`.
