# 06 — API Specification (`/api/v1`)

Base URL: `https://<hq-domain>/api/v1`. Format JSON UTF-8. Error seragam:
`{"error": {"code": "string", "message": "string", "request_id": "string"}}`.

## 1. Kelompok & autentikasi
| Kelompok | Prefix | Auth |
|---|---|---|
| Owner API | `/api/v1/*` (selain di bawah) | Cloudflare Access → header `Cf-Access-Jwt-Assertion` diverifikasi di Worker (aud + issuer + email owner) |
| Studio API | `/api/v1/ingest/*`, `/api/v1/studio/*` | HMAC per studio (lihat `04-studio-integration-standard.md` §4). Path ini **dikecualikan** dari Access (bypass) dan dijaga HMAC |
| Publik | `/api/v1/health` | Tanpa auth; hanya `{"ok":true,"version":"..."}` |

## 2. Studio API (mesin)
| Method | Path | Body / query | Respons |
|---|---|---|---|
| POST | `/ingest/snapshot` | Studio Snapshot v1 | `202 {"accepted":true,"changes":n}` |
| POST | `/ingest/events` | `[Event v1, …]` (maks 200) | `202 {"accepted":n,"duplicates":m,"rejected":[…]}` |
| POST | `/ingest/heartbeat` | `{"interval_sec":300}` | `204` |
| GET | `/studio/commands?status=pending&limit=20` | — | `200 [Command v1, …]` (otomatis `dispatched`) |
| POST | `/studio/commands/{id}/ack` | `{}` | `204` |
| POST | `/studio/commands/{id}/result` | `{"status":"done|failed","summary":"…"}` | `204` |

## 3. Owner API
| Method | Path | Fungsi | Phase |
|---|---|---|---|
| GET | `/overview` | KPI Executive Overview (semua angka + `data_quality`) | 01 |
| GET | `/studios` | Direktori + health | 01 |
| POST | `/studios` | Daftarkan studio (`mode`, `adapter`, interval) → kunci HMAC sekali tampil | 02 |
| GET / PATCH | `/studios/{id}` | Detail / ubah setelan (audit) | 01 / 02 |
| POST | `/studios/{id}/credentials/rotate` | Rotasi kunci (audit) | 02 |
| GET | `/agents?studio=&status=` | Daftar agent lintas studio | 01 |
| GET | `/agents/{id}` | Detail + task sekarang + metrik | 02 |
| GET | `/agents/{id}/runs?limit=` | Riwayat run | 02 |
| GET | `/office?studio=` | Data Virtual Office: lantai, meja, status, penanda | 03 |
| GET | `/tasks?studio=&status=` | Task (studio + HQ) | 02 |
| POST | `/commands` | Buat perintah `{studio, agent?, type, payload, priority}` → `risk` dihitung; high → approval | 04 |
| GET | `/commands?status=` · `/commands/{id}` | Antrian & status | 04 |
| POST | `/commands/{id}/cancel` | Batalkan sebelum dispatched | 04 |
| GET | `/production?studio=&stage=` | Pipeline produksi | 02 |
| GET | `/finance/summary?period=day|week|month` | Revenue/biaya/profit per studio + label kualitas | 05 |
| POST | `/finance/entries` | Entri manual (biaya/pendapatan/langganan) | 05 |
| GET | `/notifications?unread=1` · POST `/notifications/{id}/read` | Inbox | 06 |
| GET | `/approvals?status=pending` · POST `/approvals/{id}/decision` | `{"decision":"approve|reject","note":""}` | 06 |
| GET | `/analytics?range=7d|30d` | Tren & perbandingan studio | 05 |
| GET | `/audit?actor=&action=&from=&to=` | Audit trail (read-only) | 04 |
| GET | `/system/health` | Status integrasi, pemakaian free tier, cron terakhir, versi | 02 |

## 4. Contoh
```http
POST /api/v1/commands
{"studio":"STUDIO-001","agent":"geokaizen:selena","type":"check","priority":2,"payload":{"note":"cek status upload"}}

202 {"id":"CMD-01JF...","status":"pending","route":"adapter_push","risk":"low"}
```
```http
GET /api/v1/overview
200 {"as_of":"2030-01-01T00:00:00Z","studios":{"total":2,"online":2},
     "agents":{"total":10,"working":1,"idle":6,"blocked":2,"error":1,"offline":0},
     "approvals_pending":2,"cost_month":{"usd":12.5,"data_quality":"actual"},
     "revenue_month":{"usd":null,"data_quality":"unavailable"},"net_profit":{"usd":null,"reason":"revenue unavailable"}}
```

## 5. Batas & perilaku
- Rate limit sederhana per studio: 60 request/menit (KV-less: counter di D1 per menit, dibuang harian).
- Semua endpoint tulis owner → baris `audit_log`.
- Polling UI: 30 dtk (Overview/Office), 60 dtk (lainnya). Tidak ada websocket di v1.
