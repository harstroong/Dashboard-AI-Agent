# Harstroong AI HQ — aturan kerja (untuk Claude Code / sesi berikutnya)

## Konteks
- Proyek: Harstroong — AI Headquarters (repo `harstroong/dashboard-ai-agent`, **PUBLIK**). Owner: Hari.
- Pusat kendali multi-studio. Studio pertama: GeoKaizen AI Studio (`STUDIO-001`, repo privat `harstroong/geokaizen-engine`).
- Fase sekarang dan checkpoint: lihat `docs/phase-00/PHASE-00-REPORT.md` dan `docs/phase-00/11-roadmap.md`.

## Aturan wajib
1. Repo publik: dilarang commit secret, token, data operasional studio (status, biaya, pendapatan, analytics, chat),
   ID resource internal (agent_*, env_*, vlt_*, memstore_*), URL console internal, data pribadi. Scan sebelum commit.
2. Jangan mengubah sistem produksi studio mana pun (termasuk GeoKaizen) tanpa izin eksplisit owner per perubahan.
   Akses ke repo studio default **read-only**.
3. Jangan pernah menampilkan agent "working" tanpa bukti aktivitas aktual (event `run.started` tanpa `run.finished`
   yang masih dalam batas waktu). Data yang belum ada ditulis `BELUM ADA DATA`, estimasi diberi label `ESTIMASI`.
4. Studio baru masuk lewat kontrak `contracts/` (push events atau pull adapter), tanpa mengubah core engine.
5. Tidak menambah langganan/biaya berbayar tanpa persetujuan owner. Default: free tier Cloudflare + GitHub.
6. Laporan ke owner: bahasa Indonesia ringkas, format Status / Pekerjaan / Pengujian / Kendala / Biaya / Next / Aksi owner.

## Stack (keputusan Phase 00)
Cloudflare Worker (API + static SPA) · D1 (SQLite) · 1 Cron Trigger (*/5) · Cloudflare Access (OTP email) ·
Telegram Bot · GitHub Actions (CI/deploy). Detail: `docs/phase-00/01-system-architecture.md`.

## Tes
- `node contracts/test/validate.mjs` — validasi JSON Schema kontrak + adapter GeoKaizen (fixture sintetis).
- `python3 db/test_schema.py` — migrasi SQL dijalankan di SQLite (kompatibel D1).
