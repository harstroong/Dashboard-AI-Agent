# Harstroong AI HQ — aturan kerja (untuk Claude Code / sesi berikutnya)

## Konteks
- Proyek: Harstroong — AI Headquarters (repo `harstroong/dashboard-ai-agent`, **PUBLIK**). Owner: Hari.
- Pusat kendali yang MENGHUBUNGKAN agent existing lintas repo/brand (bukan membuat ulang). Brand pertama: GeoKaizen AI
  Studio (`STUDIO-001`, repo privat `harstroong/geokaizen-engine`). Inti: `docs/phase-00/16-universal-studio-connector.md`.
- Fase sekarang dan checkpoint: lihat `docs/phase-00/PHASE-00-REPORT.md` dan `docs/phase-00/11-roadmap.md`.

## Aturan wajib
1. Repo publik: dilarang commit secret, token, data operasional studio (status, biaya, pendapatan, analytics, chat),
   ID resource internal (agent_*, env_*, vlt_*, memstore_*), URL console internal, data pribadi. Scan sebelum commit.
2. Jangan mengubah sistem produksi studio mana pun (termasuk GeoKaizen) tanpa izin eksplisit owner per perubahan.
   Akses ke repo studio default **read-only**.
3. Jangan pernah menampilkan agent "working" tanpa bukti runtime (E2 poll / E3 webhook: run/sesi/eksekusi berjalan).
   Repo (E0) dan file status (E1) bukan bukti aktivitas. Data yang belum ada ditulis `BELUM ADA DATA`, estimasi diberi label `ESTIMASI`.
4. Brand baru masuk lewat Universal Studio Connector (adapter di `connector/`, kontrak HCP di `contracts/`), tanpa mengubah
   core. Brand harus tetap berjalan walau HQ mati; HQ tidak boleh berada di jalur eksekusi brand.
5. Tidak menambah langganan/biaya berbayar tanpa persetujuan owner. Default: free tier Cloudflare + GitHub.
6. Laporan ke owner: bahasa Indonesia ringkas, format Status / Pekerjaan / Pengujian / Kendala / Biaya / Next / Aksi owner.

## Stack (keputusan Phase 00)
Cloudflare Worker (Event Gateway `/hooks/*` + API + static SPA) · D1 · 1 Cron (*/5, rekonsiliasi) · Cloudflare Access ·
GitHub App read-only · webhook Managed Agents · Telegram · GitHub Actions (CI/deploy). Detail: `docs/phase-00/01-system-architecture.md`.

## Tes
- `node contracts/test/validate.mjs` — validasi JSON Schema kontrak + adapter GeoKaizen (fixture sintetis).
- `node connector/test/connector.test.mjs` — discovery repo + probe runtime GitHub Actions (fixture sintetis).
- `python3 db/test_schema.py` — semua migrasi SQL dijalankan di SQLite (kompatibel D1).
- `npm test` — semua di atas + secret scan.
