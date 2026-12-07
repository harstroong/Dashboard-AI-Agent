# 12 — GeoKaizen Integration Plan (STUDIO-001, revisi 8 Des 2026)

Versi publik (tanpa angka operasional, ID resource, URL internal). Detail angka ada di dokumen privat proyek.

## 1. Audit read-only: lapisan runtime GeoKaizen
Metode: clone dangkal + baca file (branch default & Master Control), GitHub REST API read-only (daftar workflow, run, job).
**Tidak ada** commit, push, dispatch, perubahan setting, atau pemanggilan API berbayar.

| Lapisan | Apa yang ada | Bukti aktivitas yang tersedia | Adapter HQ |
|---|---|---|---|
| Repo & konfigurasi | 2 branch inti (default + Master Control), registry agent `studio/ai/config/agents.json`, prompt per agent, 9 workflow | E0 | `github-repo` |
| GitHub Actions | `ai-studio` (sesi agent, dipicu inbox), `ava-facebook` (balas komentar), `ai-publisher` (jadwal 4×/hari), `studio-sync`, `studio-trigger`, `archive-*` | E2 via API runs/jobs; E3 via webhook App | `github-actions` |
| Claude Managed Agents | 8 agent di Console; sesi per run (ID sesi tercatat di hasil run), memory store "The Archive", deployment terjadwal (PAUSED) | E2 `GET /v1/sessions`; E3 webhook sesi | `claude-managed-agents` |
| Console Worker brand | Endpoint `/api/data`, `/api/chat`, `/api/action`, `/tg` (Telegram), `/meta/webhook`; cron 5 menit (watchdog + wake Ava) | — (gateway) | `brand-gateway` (tahap 03) |
| State di repo | `dashboard/data.json`, `state/*` (antrian, ledger biaya, publikasi, komentar, chat), `runs/<id>/result.json` | E1 | `repo-state-snapshot` |
| Kanal CEO (Selena) | Chat owner → inbox `chat` → sesi Selena → balasan di `state/chat/log.jsonl` + Telegram | — | `ceo_channel` via gateway |
| n8n | Export workflow "GeoKaizen Workflow" dipakai sebagai referensi alat Morgan; instance n8n **tidak** berada di jalur runtime studio | UNKNOWN (URL/API instance tidak ada di repo) | Ditunda sampai owner memberi instance |
| API eksternal | Anthropic, YouTube Data/Analytics, Facebook/Instagram Graph, Telegram, ElevenLabs, Firecrawl | via state & runtime brand | — |

### Temuan penting (membuktikan koreksi owner)
1. **Snapshot repo tertinggal dari runtime**: aktivitas agent komunitas terjadi di runtime setelah snapshot dashboard
   terakhir ditulis, sementara snapshot masih menunjukkan aktivitas lama. Status dari file repo saja akan salah.
2. **Workflow terjadwal tidak pernah berjalan**: probe runtime menemukan workflow publisher terjadwal dengan 0 run sejak
   dipasang (sesuai catatan checkpoint studio; studio memasang watchdog sendiri). Jadwal `studio-sync` juga terlewat.
3. **Workflow ≠ agent**: run `ai-studio` bisa berupa tugas operasional tanpa sesi model. Pemetaan agent wajib dari sesi
   Managed Agents (atau hasil run), bukan dari nama workflow.

## 2. Rencana koneksi (bertahap, tanpa mengganggu produksi)
| Tahap | Adapter | Perubahan di GeoKaizen | Butuh izin owner | Hasil |
|---|---|---|---|---|
| 02-A | `github-repo` + `github-actions` (App read-only, webhook + poll) | Tidak ada kode; pasang GitHub App di repo | Ya (pasang App) | Workflow live, jadwal terlewat, error run, brand online/offline |
| 02-B | `repo-state-snapshot` | Tidak ada | Tidak (tercakup App read) | Antrian, biaya, produksi, publikasi (*last known*) |
| 02-C | `claude-managed-agents` (webhook + GET sessions) | Tidak ada kode; daftarkan webhook di Console + API key terpisah untuk HQ | Ya | Agent `working` real-time per agent, budget_reached, terminated |
| 03 | `brand-gateway` (endpoint HCP kecil di console Worker GeoKaizen: perintah allowlist + `ceo.message` + feed balasan) | Ya, kecil, di console Worker (bukan engine/orchestrator) | Ya, per perubahan | Command Center & chat Selena dua arah dengan ack |
| 03 alt | `git-inbox` (HQ menulis file inbox seperti console) | Tidak ada kode | Ya — token tulis repo (risiko tinggi) | Sama, tanpa ubah kode, keamanan lebih lemah |

Pemetaan agent: `agents.json` (E0) → ID agent Managed Agents (dari state ids, disimpan privat di registry) →
sesi `running` = agent `working`. Ava juga dipetakan ke workflow `ava-facebook` (pipeline balasan komentar).

## 3. Perintah yang diizinkan (usulan `command_permissions` GeoKaizen)
| Tipe | Risiko | Approval | Jalur |
|---|---|---|---|
| `check`, `notify`, `quota-check`, `analytics` | rendah | tidak | gateway / inbox |
| `ceo.message` (chat Selena, budget-gated studio) | sedang | tidak | gateway / inbox |
| `run`/`qc` dengan `dry_run` | sedang | tidak | gateway / inbox |
| `pause`, `resume` | tinggi | ya | gateway / inbox |
| publikasi, ubah budget/gerbang, deploy, hapus arsip | — | **tidak pernah dari HQ** | — |

## 4. Jaminan GeoKaizen tetap normal
HQ tidak ada di jalur eksekusi GeoKaizen; semua akses tahap 02 read-only; kegagalan HQ tidak memengaruhi workflow,
sesi agent, atau console GeoKaizen. Perubahan tahap 03 hanya di console Worker, diuji terpisah, bisa di-rollback.
