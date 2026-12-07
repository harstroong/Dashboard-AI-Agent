# 08 — Security Architecture

## 1. Model ancaman (prioritas)
| Ancaman | Dampak | Kontrol utama |
|---|---|---|
| Kebocoran data/secret lewat repo publik | Akun/platform diambil alih, data bisnis terbuka | Aturan repo publik, scan secret di CI, data hanya di D1/secret store |
| Orang lain membuka dashboard | Melihat data & mengirim perintah | Cloudflare Access (OTP email owner) + verifikasi JWT di Worker |
| Pemalsuan event studio | Status/biaya palsu | HMAC per studio + timestamp ±5 menit + idempoten |
| Token HQ→studio dicuri | Perubahan di repo studio | Default *read-only*; tulis hanya untuk route `adapter_push` yang disetujui, cakupan 1 repo, kedaluwarsa ≤ 90 hari |
| Perintah berbahaya/salah | Publikasi/hapus/biaya tak sengaja | Allowlist tipe perintah per studio, `risk=high` wajib approval, kedaluwarsa perintah, audit |
| Penyalahgunaan biaya | Tagihan | Free tier saja; pemakaian dipantau; tidak ada fitur AI tanpa budget cap |

## 2. Kontrol per lapisan
**Identitas owner.** Cloudflare Access (Zero Trust Free, ≤50 user) dengan One-time PIN ke email owner; sesi 24 jam.
Worker tetap memverifikasi `Cf-Access-Jwt-Assertion` (signature, `aud`, issuer, email ∈ allowlist) → bila Access salah
konfigurasi, API tetap menolak. Opsi tambahan: login GitHub sebagai identity provider.

**Mesin studio.** Kunci HMAC per studio (`studio_credentials`), disimpan terenkripsi AES-256-GCM dengan `MASTER_KEY`
(Worker secret). Rotasi dari UI; kunci lama berlaku 24 jam masa transisi. Kunci tidak pernah dikirim ulang setelah dibuat.

**Secret.** Hanya di: Cloudflare Worker secrets (`MASTER_KEY`, `TELEGRAM_BOT_TOKEN`, `ACCESS_AUD`, token pull) dan GitHub
Actions secrets repo ini (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` untuk deploy). Tidak di kode, log, D1 plaintext,
prompt, atau dashboard. UI hanya menampilkan `key_id` + 4 karakter terakhir.

**Repo publik.** Larangan commit (secret, data operasional, ID internal, URL console). CI menjalankan secret scan
(pola token umum + daftar ID internal) dan gagal bila ada temuan. Fixture tes selalu sintetis.

**Data.** D1 terenkripsi at-rest oleh Cloudflare. Ringkasan run dipotong (≤ 500 karakter) dan tanpa isi chat. URL console
studio disimpan hanya bila owner mengizinkan; tidak pernah dikirim ke Telegram.

**Perintah.** Allowlist tipe per studio (GeoKaizen awal: `check`, `notify`, `pause`, `resume`, `run` read-only
(`dry_run`)). Hal yang **tidak pernah** dikirim dari HQ: publikasi konten, hapus file/release, perubahan budget/gerbang
publikasi, kredensial. Perubahan itu tetap di jalur studio dengan persetujuan owner.

**Audit.** `audit_log` append-only (trigger menolak UPDATE/DELETE): aktor, aksi, target, detail tanpa secret, hash IP.

**Header web.** CSP ketat (`default-src 'self'`), `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
`X-Content-Type-Options: nosniff`, cookie `Secure; HttpOnly; SameSite=Strict` (bila ada).

## 2b. Kredensial per adapter (prinsip: read-only, berumur pendek, bisa dicabut per brand)
| Adapter | Kredensial | Izin | Disimpan |
|---|---|---|---|
| GitHub (discovery, runtime, state) | GitHub App "Harstroong HQ" → token instalasi 1 jam | Actions: read, Contents: read, Metadata: read | Private key App = Worker secret |
| Webhook GitHub | Secret webhook App | Verifikasi `X-Hub-Signature-256` | Worker secret |
| Claude Managed Agents | API key **terpisah** khusus HQ di workspace brand | Key Anthropic tidak read-only → kode HQ hanya mengizinkan GET `sessions`/`agents` (allowlist), spend limit workspace | `studio_credentials` terenkripsi |
| Webhook Managed Agents | Signing secret `whsec_` | Verifikasi HMAC-SHA256 | terenkripsi |
| n8n | API key n8n (scope minimal bila tersedia) | executions/workflows read | terenkripsi |
| Brand gateway / HCP | HMAC per brand + `key_id` | sesuai `command_permissions` | terenkripsi |
| git-inbox (opsional) | Token Contents write | Tulis repo brand → **risiko tinggi**, hanya dengan izin owner | terenkripsi, kedaluwarsa ≤ 30 hari |

## 3. Akses ke GeoKaizen (studio pertama)
| Tahap | Token | Cakupan | Izin owner |
|---|---|---|---|
| Phase 02 (pull) | Fine-grained PAT | `harstroong/geokaizen-engine` saja, **Contents: Read-only**, kedaluwarsa 90 hari | Ya — owner membuat token |
| Phase 04 (perintah via inbox) | Fine-grained PAT terpisah | Repo yang sama, Contents: Read & write | Ya — keputusan terpisah; alternatif tanpa token tulis: GeoKaizen menarik perintah (pull model) |

## 4. Insiden
1. Kill switch: setting `ingest_enabled=false` / `commands_enabled=false` (tanpa deploy).
2. Cabut kunci studio / token dari UI dan dari GitHub.
3. Rotasi `MASTER_KEY` → semua kredensial studio dibuat ulang.
4. Audit log + Workers logs (3 hari free) untuk investigasi.
