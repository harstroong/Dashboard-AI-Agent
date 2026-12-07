# 04 — Studio Integration Standard (v1)

Tujuan: brand apa pun bisa terhubung ke HQ **tanpa mengubah core engine HQ**. Core hanya mengenal kontrak HCP; perbedaan
antar brand diserap oleh adapter (lihat `16-universal-studio-connector.md`).

Skema mesin-baca (JSON Schema 2020-12): [`contracts/schemas/`](../../contracts/schemas/) — `studio-snapshot.v1.json`,
`event.v1.json`, `command.v1.json`, `brand-manifest.v1.json`. Contoh: [`contracts/examples/`](../../contracts/examples/). Tes: `node contracts/test/validate.mjs`.

## 1. Harstroong Connector Protocol (HCP v1)
HCP = bahasa bersama antara HQ dan brand: **event** (`event.v1`), **snapshot** (`studio-snapshot.v1`), **command**
(`command.v1`), dan **manifest** opsional `harstroong.yaml` (`brand-manifest.v1`). Brand bisa terhubung dengan tiga cara,
dan boleh kombinasi:

| Cara | Kapan | Perubahan di brand |
|---|---|---|
| **Adapter runtime** (HQ membaca/menerima event dari runtime brand: GitHub Actions, Managed Agents, n8n, API, DB) | Brand existing yang tidak boleh diganggu | Tidak ada / hanya setting (pasang GitHub App, daftarkan webhook) |
| **Brand gateway** (endpoint HCP di console/API milik brand) | Perlu perintah & kanal CEO dua arah yang aman | Kecil, dengan izin owner |
| **HCP push** (brand mengirim event ke `/hooks/hcp/:brand`) | Brand baru yang dibangun dengan standar ini | Ya, sejak awal |

## 2. Level kepatuhan (berbasis bukti)
| Level | Wajib | Hasil di HQ |
|---|---|---|
| L1 Terdaftar | Discovery (E0) + snapshot state (E1) | Direktori, agent, task, produksi, biaya *last known* |
| L2 Live | Adapter runtime E2 (poll) | Status `working`/`idle` dari runtime, heartbeat, error, jadwal terlewat |
| L3 Real-time | Webhook runtime E3 + rekonsiliasi | Status dalam hitungan detik, Virtual Office hidup |
| L4 Terkendali | Kanal command + CEO (gateway/push) dengan ack | Command Center, pause/resume, chat CEO, laporan eksekutif |
| L5 Finansial | Biaya & pendapatan dengan `data_quality` | Financial Center lengkap |

## 3. Registrasi studio (tanpa ubah kode)
1. Owner: Studios → *Add New Studio* (push) atau *Register Existing Studio* (pull).
2. Isi: `key` (slug), nama, mode, interval heartbeat, `max_run_minutes`, lantai Virtual Office.
3. HQ membuat `STUDIO-NNN`, kunci HMAC (ditampilkan **sekali**), mencatat audit.
4. Pull: pilih adapter yang sudah ada di repo + simpan token read-only (terenkripsi). Studio jenis baru yang butuh
   adapter baru = menambah 1 file `adapters/<nama>.mjs` + tes; core tidak berubah.
5. Studio mengirim snapshot pertama → HQ membuat agent dari isi snapshot (agent **tidak** dibuat manual di HQ).

## 4. Autentikasi push
Header wajib di setiap request studio:
```
X-HQ-Studio:    <studio key>
X-HQ-Key-Id:    <key id>
X-HQ-Timestamp: <unix detik>
X-HQ-Signature: hex(HMAC_SHA256(secret, "<timestamp>.<raw body>"))
```
Ditolak bila: tanda tangan salah, |timestamp − now| > 300 dtk, kunci dicabut/kedaluwarsa, body > 1 MB, skema tidak valid.
Event idempoten: `event_id` yang sama diterima ulang → `200 duplicate` tanpa efek.

## 5. Aturan isi (keamanan & kejujuran data)
- Jangan kirim secret, token, URL console privat, isi chat lengkap, atau data pribadi. `summary` maks 500 karakter.
- Setiap angka uang/metrik wajib `data_quality`. Tidak ada angka → `null` + `unavailable`, jangan ditebak.
- Jangan kirim `run.started` untuk pekerjaan yang belum benar-benar mulai (dasar animasi "bekerja" di Virtual Office).
- Waktu dalam ISO-8601 dengan zona (`Z` atau `+07:00`).

## 6. Versi kontrak
`contract` di setiap payload (`hq.studio-snapshot/v1`, `hq.event/v1`, `hq.command/v1`). Perubahan yang merusak →
`v2` dengan masa transisi; HQ menerima v1 dan v2 bersamaan minimal 90 hari.
