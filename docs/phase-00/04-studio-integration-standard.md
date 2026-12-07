# 04 — Studio Integration Standard (v1)

Tujuan: studio apa pun bisa terhubung ke HQ **tanpa mengubah core engine HQ**. Core hanya mengenal kontrak; perbedaan
antar studio diserap oleh *mode integrasi* + *adapter* (bila pull).

Skema mesin-baca (JSON Schema 2020-12): [`contracts/schemas/`](../../contracts/schemas/) — `studio-snapshot.v1.json`,
`event.v1.json`, `command.v1.json`. Contoh: [`contracts/examples/`](../../contracts/examples/). Tes: `node contracts/test/validate.mjs`.

## 1. Tiga mode integrasi
| Mode | Kapan dipakai | Studio perlu apa | HQ perlu apa |
|---|---|---|---|
| **push** (default studio baru) | Studio dibangun baru / bisa menambah 1 langkah kirim | Kunci HMAC dari HQ; kirim event + snapshot | Tidak ada token ke studio |
| **pull** | Studio sudah jalan dan tidak boleh disentuh (GeoKaizen) | Sumber status yang bisa dibaca (file/endpoint) | Token *read-only* + adapter `adapters/<studio>.mjs` |
| **hybrid** | Pull untuk snapshot, push untuk event real-time (`run.started/finished`) | Langkah kirim event opsional | Keduanya |

## 2. Kewajiban minimum studio (level kepatuhan)
| Level | Wajib | Hasil di HQ |
|---|---|---|
| L1 Terpantau | Snapshot v1 (studio + agents) setiap ≤ `heartbeat_interval_sec` | Overview, direktori, status online/offline, agent idle/blocked/queued |
| L2 Live | L1 + event `run.started` & `run.finished` | Status `working` real-time, success rate, error history, Virtual Office animasi |
| L3 Terkendali | L2 + ambil perintah (`GET /studio/commands`) & kirim `command.ack/result` | Master Command Center, pause/resume |
| L4 Finansial | L1 + `costs` (dan `revenue` bila ada) dengan `data_quality` | Financial Center lengkap per studio/agent |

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
