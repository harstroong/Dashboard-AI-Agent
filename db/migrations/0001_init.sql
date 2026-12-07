-- Harstroong AI HQ — skema awal (D1 / SQLite). Phase 00 draft, divalidasi offline oleh db/test_schema.py.
-- Konvensi: waktu = TEXT ISO-8601 UTC; uang = INTEGER micro-USD (1 USD = 1_000_000) agar tidak ada error float;
-- data_quality IN ('actual','estimate','unavailable'); semua ID = TEXT.

PRAGMA foreign_keys = ON;

-- ───────────── Registry ─────────────
CREATE TABLE studios (
  id                 TEXT PRIMARY KEY,                 -- 'STUDIO-001'
  slug               TEXT NOT NULL UNIQUE,             -- 'geokaizen'
  name               TEXT NOT NULL,
  description        TEXT,
  integration_mode   TEXT NOT NULL CHECK (integration_mode IN ('pull','push','hybrid')),
  adapter            TEXT,                             -- 'geokaizen-v1' untuk pull; NULL untuk push murni
  heartbeat_interval_sec INTEGER NOT NULL DEFAULT 900,
  max_run_minutes    INTEGER NOT NULL DEFAULT 30,      -- batas 'working' tanpa run.finished
  status             TEXT NOT NULL DEFAULT 'unknown' CHECK (status IN ('online','offline','paused','unknown','archived')),
  phase              TEXT,                             -- dilaporkan studio (mis. 'operational')
  timezone           TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  floor_order        INTEGER,                          -- urutan lantai di Virtual Office
  last_heartbeat_at  TEXT,
  last_snapshot_sha  TEXT,                             -- untuk skip pull bila tidak berubah
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE studio_credentials (
  studio_id    TEXT NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL CHECK (kind IN ('hmac_ingest','pull_token','command_token')),
  key_id       TEXT NOT NULL,                          -- ditampilkan sebagian di UI
  secret_enc   BLOB NOT NULL,                          -- AES-GCM dengan MASTER_KEY (Worker secret)
  scope        TEXT,
  expires_at   TEXT,
  revoked_at   TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (studio_id, key_id)
);

CREATE TABLE agents (
  id              TEXT PRIMARY KEY,                    -- '<studio_slug>:<agent_key>' mis. 'geokaizen:selena'
  studio_id       TEXT NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  agent_key       TEXT NOT NULL,                       -- kunci dari studio
  name            TEXT NOT NULL,
  title           TEXT,                                -- jabatan
  model           TEXT,
  effort          TEXT,
  avatar          TEXT,                                -- kode avatar/warna untuk Virtual Office
  desk            TEXT,                                -- posisi meja di lantai studio
  monthly_budget_micro INTEGER,
  status          TEXT NOT NULL DEFAULT 'unknown'
                  CHECK (status IN ('working','idle','queued','blocked','error','offline','paused','unknown')),
  status_reason   TEXT,
  status_since    TEXT,
  current_task_id TEXT,
  last_seen_at    TEXT,                                -- bukti aktivitas terakhir (run/event)
  active          INTEGER NOT NULL DEFAULT 1,
  UNIQUE (studio_id, agent_key)
);

-- ───────────── Ingestion ─────────────
CREATE TABLE events (
  id           TEXT PRIMARY KEY,                       -- event_id dari studio / hash deterministik dari adapter
  studio_id    TEXT NOT NULL REFERENCES studios(id),
  agent_id     TEXT REFERENCES agents(id),
  type         TEXT NOT NULL,                          -- run.started, run.finished, task.updated, ... (lihat kontrak)
  occurred_at  TEXT NOT NULL,
  received_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  source       TEXT NOT NULL CHECK (source IN ('push','pull','hq')),
  payload      TEXT NOT NULL                           -- JSON
);
CREATE INDEX idx_events_studio_time ON events (studio_id, occurred_at DESC);
CREATE INDEX idx_events_agent_time  ON events (agent_id, occurred_at DESC);

CREATE TABLE heartbeats (
  studio_id    TEXT NOT NULL REFERENCES studios(id),
  at           TEXT NOT NULL,
  source       TEXT NOT NULL,                          -- 'push' | 'pull:<sha>'
  ok           INTEGER NOT NULL DEFAULT 1,
  detail       TEXT,
  PRIMARY KEY (studio_id, at)
);

CREATE TABLE runs (
  id            TEXT PRIMARY KEY,                      -- run_id studio
  studio_id     TEXT NOT NULL REFERENCES studios(id),
  agent_id      TEXT REFERENCES agents(id),            -- agent utama
  kind          TEXT,                                  -- chat, test, schedule, qc, ...
  status        TEXT NOT NULL CHECK (status IN ('running','done','failed','refused','budget_reached','cancelled','unknown')),
  started_at    TEXT,
  finished_at   TEXT,
  cost_micro    INTEGER,
  cost_quality  TEXT NOT NULL DEFAULT 'actual' CHECK (cost_quality IN ('actual','estimate','unavailable')),
  summary       TEXT,                                  -- ringkasan pendek (tanpa data sensitif)
  external_url  TEXT                                   -- link ke console studio (privat)
);
CREATE INDEX idx_runs_agent ON runs (agent_id, started_at DESC);
CREATE INDEX idx_runs_studio ON runs (studio_id, started_at DESC);

CREATE TABLE run_agents (                              -- run multi-agent: biaya per agent
  run_id     TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  agent_id   TEXT NOT NULL REFERENCES agents(id),
  cost_micro INTEGER,
  PRIMARY KEY (run_id, agent_id)
);

-- ───────────── Tasks & commands ─────────────
CREATE TABLE tasks (
  id            TEXT PRIMARY KEY,
  studio_id     TEXT NOT NULL REFERENCES studios(id),
  agent_id      TEXT REFERENCES agents(id),
  external_id   TEXT,                                  -- ID task di studio (mis. Q-20261206-01)
  title         TEXT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('todo','in_progress','blocked','done','cancelled')),
  priority      INTEGER NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
  origin        TEXT NOT NULL CHECK (origin IN ('studio','hq')),
  command_id    TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (studio_id, external_id)
);
CREATE INDEX idx_tasks_status ON tasks (studio_id, status, priority);

CREATE TABLE commands (
  id             TEXT PRIMARY KEY,                     -- 'CMD-<ulid>'
  studio_id      TEXT NOT NULL REFERENCES studios(id),
  agent_id       TEXT REFERENCES agents(id),           -- NULL = untuk studio
  type           TEXT NOT NULL,                        -- instruct, run, pause, resume, check, notify, ...
  payload        TEXT NOT NULL,                        -- JSON
  priority       INTEGER NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
  risk           TEXT NOT NULL DEFAULT 'low' CHECK (risk IN ('low','medium','high')),
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('draft','awaiting_approval','pending','dispatched','acknowledged','done','failed','rejected','expired')),
  route          TEXT NOT NULL CHECK (route IN ('studio_pull','adapter_push')),
  created_by     TEXT NOT NULL,                        -- email owner (dari Access)
  approved_by    TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  dispatched_at  TEXT,
  acknowledged_at TEXT,
  finished_at    TEXT,
  result         TEXT,                                 -- JSON ringkas
  expires_at     TEXT
);
CREATE INDEX idx_commands_queue ON commands (studio_id, status, priority, created_at);

CREATE TABLE approvals (
  id           TEXT PRIMARY KEY,
  studio_id    TEXT REFERENCES studios(id),
  command_id   TEXT REFERENCES commands(id),
  title        TEXT NOT NULL,
  detail       TEXT,
  source       TEXT NOT NULL CHECK (source IN ('studio','hq')),   -- studio minta keputusan owner, atau perintah high-risk
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','expired')),
  decided_by   TEXT,
  decided_at   TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- ───────────── Produksi ─────────────
CREATE TABLE production_items (
  id            TEXT PRIMARY KEY,                      -- '<studio_slug>:<uid>' mis. 'geokaizen:CAT11-ID-EP015'
  studio_id     TEXT NOT NULL REFERENCES studios(id),
  external_uid  TEXT NOT NULL,
  title         TEXT,
  category      TEXT,
  stage         TEXT NOT NULL CHECK (stage IN ('idea','script','production','qc','ready','scheduled','published','held','archived')),
  qc_status     TEXT CHECK (qc_status IN ('pass','fail','pending')),
  platforms     TEXT,                                  -- JSON ['youtube','facebook']
  scheduled_at  TEXT,
  published_at  TEXT,
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (studio_id, external_uid)
);

-- ───────────── Keuangan ─────────────
CREATE TABLE cost_entries (
  id            TEXT PRIMARY KEY,
  studio_id     TEXT REFERENCES studios(id),           -- NULL = biaya HQ
  agent_id      TEXT REFERENCES agents(id),
  category      TEXT NOT NULL CHECK (category IN ('ai_api','infra','subscription','tool','other')),
  provider      TEXT,                                  -- anthropic, elevenlabs, cloudflare, ...
  amount_micro  INTEGER NOT NULL,
  currency      TEXT NOT NULL DEFAULT 'USD',
  occurred_on   TEXT NOT NULL,                         -- YYYY-MM-DD
  data_quality  TEXT NOT NULL CHECK (data_quality IN ('actual','estimate','unavailable')),
  source        TEXT NOT NULL,                         -- 'pull:geokaizen-ledger' | 'manual' | ...
  note          TEXT
);
CREATE INDEX idx_cost_studio_day ON cost_entries (studio_id, occurred_on);

CREATE TABLE revenue_entries (
  id            TEXT PRIMARY KEY,
  studio_id     TEXT NOT NULL REFERENCES studios(id),
  stream        TEXT NOT NULL,                         -- youtube_ads, facebook, sponsor, ...
  amount_micro  INTEGER NOT NULL,
  currency      TEXT NOT NULL DEFAULT 'USD',
  occurred_on   TEXT NOT NULL,
  data_quality  TEXT NOT NULL CHECK (data_quality IN ('actual','estimate','unavailable')),
  source        TEXT NOT NULL,
  note          TEXT
);

CREATE TABLE subscriptions (
  id            TEXT PRIMARY KEY,
  studio_id     TEXT REFERENCES studios(id),
  vendor        TEXT NOT NULL,
  plan          TEXT,
  amount_micro  INTEGER NOT NULL,
  currency      TEXT NOT NULL DEFAULT 'USD',
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly','yearly','usage')),
  renews_on     TEXT,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','cancelled','trial')),
  approved_by   TEXT                                   -- prinsip 8: langganan baru wajib persetujuan owner
);

-- ───────────── Notifikasi, audit, rollup ─────────────
CREATE TABLE notifications (
  id           TEXT PRIMARY KEY,
  studio_id    TEXT REFERENCES studios(id),
  agent_id     TEXT REFERENCES agents(id),
  severity     TEXT NOT NULL CHECK (severity IN ('critical','warning','info')),
  kind         TEXT NOT NULL,                          -- studio_offline, run_error, budget_alert, approval_needed, ...
  title        TEXT NOT NULL,
  body         TEXT,
  dedupe_key   TEXT UNIQUE,                            -- cegah spam notifikasi yang sama
  telegram_sent_at TEXT,
  read_at      TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_notif_unread ON notifications (read_at, severity, created_at DESC);

CREATE TABLE audit_log (                               -- append-only; tidak ada UPDATE/DELETE dari aplikasi
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  actor       TEXT NOT NULL,                           -- email owner | 'system:cron' | 'studio:<id>'
  action      TEXT NOT NULL,                           -- command.create, studio.register, credential.rotate, ...
  target      TEXT,
  detail      TEXT,                                    -- JSON (tanpa secret)
  ip_hash     TEXT
);
CREATE TRIGGER audit_log_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
CREATE TRIGGER audit_log_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

CREATE TABLE daily_rollups (
  day            TEXT NOT NULL,                        -- YYYY-MM-DD (WIB)
  studio_id      TEXT NOT NULL REFERENCES studios(id),
  agent_id       TEXT NOT NULL DEFAULT '',             -- '' = level studio
  runs_total     INTEGER NOT NULL DEFAULT 0,
  runs_ok        INTEGER NOT NULL DEFAULT 0,
  cost_micro     INTEGER NOT NULL DEFAULT 0,
  revenue_micro  INTEGER,
  items_published INTEGER NOT NULL DEFAULT 0,
  uptime_pct     REAL,
  PRIMARY KEY (day, studio_id, agent_id)
);

CREATE TABLE studio_metrics (                          -- KPI bebas per studio (views, subscribers, ...)
  studio_id   TEXT NOT NULL REFERENCES studios(id),
  metric      TEXT NOT NULL,
  value       REAL,
  data_quality TEXT NOT NULL CHECK (data_quality IN ('actual','estimate','unavailable')),
  as_of       TEXT NOT NULL,
  PRIMARY KEY (studio_id, metric, as_of)
);

CREATE TABLE settings (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
