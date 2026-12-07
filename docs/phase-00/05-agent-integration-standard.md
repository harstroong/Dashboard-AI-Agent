# 05 — Agent Integration Standard (v1)

Agent selalu milik studio. HQ **tidak membuat, menjalankan, atau mengubah prompt** agent; HQ hanya mencatat identitas,
status, aktivitas, biaya, dan meneruskan instruksi lewat studio.

## 1. Identitas agent
| Field | Wajib | Keterangan |
|---|---|---|
| `key` | ya | slug unik di dalam studio (`selena`). ID global di HQ: `<studio>:<key>` |
| `name` | ya | Nama tampilan (avatar memakai inisial + warna stabil dari hash `key`) |
| `title` | disarankan | Jabatan (CEO / Studio Director, Head of QC, ...) |
| `model`, `effort` | disarankan | Model AI yang dipakai; ditampilkan apa adanya dari studio |
| `budget` | disarankan | `monthly_cap_usd`, `spent_month_usd`, `data_quality` |
| `current_task` | opsional | `{id, title, status}`; status task = `todo/in_progress/blocked/done/cancelled` |
| `last_activity` | disarankan | `{at, summary}` bukti aktivitas terakhir |

Agent yang hilang dari snapshot 3× berturut-turut → `active=0` (diarsipkan, riwayat tetap ada). Tidak ada penghapusan.

## 2. Siklus hidup run (dasar status "working")
```
run.started (run_id, agent, kind, task_id?)  ──►  [working]  ──►  run.finished (run_id, status, cost_usd, summary)
                                                   │
                         tidak ada run.finished dalam max_run_minutes ──► [unknown] + warning "run tidak selesai"
```
- Satu agent boleh punya beberapa run paralel; status `working` selama ≥1 run terbuka yang masih dalam batas waktu.
- Run multi-agent: `agent` = penanggung jawab; biaya per agent di `agent_costs` / `data.agent_costs`.
- `run.progress` opsional (mis. "render 40%"), tidak mengubah status.
- Sumber `run.started/finished` boleh dari adapter runtime (bukan hanya push brand): sesi Managed Agents
  `session.status_run_started` → `idled`/`terminated`, job GitHub Actions `in_progress` → `completed`, eksekusi n8n.
  Pemetaan ke agent lewat `agent_runtime_ids` (ID agent platform), bukan menebak dari nama workflow.

## 3. Turunan metrik per agent
| Metrik | Rumus | Catatan |
|---|---|---|
| Status aktual | aturan di `02-database-schema.md` | Tanpa bukti → bukan `working` |
| Last heartbeat | `max(last_activity.at, run.started_at, run.finished_at)` | Studio-level heartbeat terpisah |
| Success rate 7 hari | run `done` ÷ run selesai (done+failed+budget_reached+refused) | `BELUM ADA DATA` bila 0 run |
| Error history | run gagal + event `alert` ber-agent | 90 hari detail |
| Biaya | Σ `agent_costs` + `cost.recorded` ber-agent | label `data_quality` ikut |

## 4. Instruksi ke agent
HQ mengirim `command` bertarget `agent`; **studio** yang memutuskan cara menjalankannya (mis. GeoKaizen meneruskan ke
Selena sebagai koordinator). Studio wajib membalas `command.ack` lalu `command.result` (`done`/`failed` + ringkasan).

## 5. Virtual Office mapping
| Status | Visual | Syarat |
|---|---|---|
| `working` | Duduk, layar menyala, animasi mengetik | Run terbuka (bukti) |
| `idle` | Duduk, layar mati | Online tanpa run |
| `queued` | Penanda biru "antri" | Task todo |
| `blocked` | Penanda kuning "!" | Task blocked |
| `error` | Penanda merah | Run terakhir gagal (24 jam) |
| `offline` / `paused` / `unknown` | Meja redup + label | Sesuai status studio/data |
