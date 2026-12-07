# 17 — Evaluasi Kemampuan & Batasan Platform

Diverifikasi dari dokumentasi resmi pada 8 Des 2026 dan dari uji read-only ke GeoKaizen.

| Komponen | Bisa dipakai untuk | Tidak bisa / batasan | Peran di Harstroong |
|---|---|---|---|
| **Claude Chat** | Perencanaan, analisis, menulis kode/dokumen, antarmuka percakapan owner | Tidak berjalan di background, tidak punya cron/endpoint, sesi selesai saat percakapan selesai | Antarmuka opsional (lewat MCP), bukan runtime |
| **Claude Artifacts** | Prototype UI, dokumen, halaman interaktif | Bukan server: tidak menerima webhook, tidak menyimpan secret, tidak 24/7 | Prototype & desain saja |
| **Claude Code (sesi cloud)** | Membangun & menguji kode, audit repo, commit | Sesi on-demand, bukan layanan permanen | Alat pengembangan |
| **MCP** | Menghubungkan Claude ke alat/data; remote MCP server bisa di-host di Cloudflare Workers | Server MCP tetap butuh hosting; MCP bukan pengganti event gateway | Opsional: "Harstroong MCP" agar owner bisa tanya status/kirim perintah dari Claude Chat (Phase 06+) |
| **GitHub (repo + Actions)** | Kode & konfigurasi (E0), runtime Actions via REST API (status run/job), webhook `workflow_run`/`workflow_job` | Delivery webhook gagal tidak dikirim ulang otomatis; jadwal Actions tidak presisi (terbukti di GeoKaizen); repo tidak membuktikan agent aktif | Discovery + adapter runtime utama |
| **Claude Managed Agents API** | `GET /v1/sessions` dengan filter status (`running`, `idle`, `rescheduling`, `terminated`) dan `agent_id`; webhook sesi (beta) `session.status_run_started`, `session.status_idled`, `session.budget_reached`, `session.status_terminated`, `session.thread_created` | Webhook beta, urutan tidak dijamin → wajib rekonsiliasi; API key tidak read-only | Bukti agent bekerja paling akurat untuk brand berbasis Managed Agents |
| **n8n** | Public REST API (`/api/v1/executions`, workflows), node webhook untuk push event | API tidak tersedia di free trial; n8n Cloud butuh paket Starter ke atas; self-host semua edisi | Adapter runtime/command untuk brand yang memakai n8n |
| **API brand (REST)** | Status/aksi spesifik brand | Bentuk berbeda tiap brand → butuh mapping | Adapter `http-api` / `brand-gateway` |
| **Webhook (umum)** | Real-time (E3) | Bisa hilang/terlambat/duplikat/tidak berurutan | Selalu dipasangkan dengan polling rekonsiliasi + idempotensi |
| **Cloudflare Workers + D1 + Cron** | Endpoint 24/7, cron 5 menit, database, auth Access | Free: CPU 10 ms/invocation, 5 cron/akun, 50 subrequest/invocation, 100 rb request/hari | Runtime HQ (event gateway, registry, status, router) |
| **Supabase Free** | Postgres | Di-pause setelah 7 hari aktivitas rendah | Tidak dipakai di v1 |
| **Telegram Bot** | Notifikasi & perintah ringan owner | Bukan sumber status | Kanal notifikasi HQ |

Kesimpulan: Claude (Chat/Artifacts/Code) adalah alat membangun dan antarmuka; **runtime 24/7 Harstroong = Cloudflare**,
**bukti aktivitas = API & webhook runtime brand** (GitHub Actions, Managed Agents, n8n, API brand).

## Sumber
- GitHub — failed webhook deliveries: https://docs.github.com/webhooks/using-webhooks/handling-failed-webhook-deliveries
- Claude Managed Agents — sessions list: https://platform.claude.com/docs/en/api/python/beta/sessions/list
- Claude Managed Agents — webhooks: https://platform.claude.com/docs/en/managed-agents/webhooks
- n8n public API: https://docs.n8n.io/connect/n8n-api/api-reference
- Cloudflare remote MCP: https://developers.cloudflare.com/agents/model-context-protocol/
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare D1 pricing/limits: https://developers.cloudflare.com/d1/platform/pricing/
- Supabase pausing: https://supabase.com/docs/guides/platform/free-plan-pausing
