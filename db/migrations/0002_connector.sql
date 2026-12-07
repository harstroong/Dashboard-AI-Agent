-- Harstroong AI HQ — Universal Studio Connector (revisi arsitektur Phase 00).
-- Brand = studio (satu brand punya CEO, agent, repo, runtime sendiri). Tabel di bawah menambah: koneksi/adapter,
-- uji koneksi, laporan discovery, pemetaan ID runtime agent, kotak masuk webhook, kanal CEO, laporan eksekutif.

ALTER TABLE studios ADD COLUMN ceo_agent_id TEXT;                -- agent CEO brand (mis. 'geokaizen:selena')
ALTER TABLE studios ADD COLUMN onboarding_state TEXT NOT NULL DEFAULT 'draft'
  CHECK (onboarding_state IN ('draft','access_verified','discovered','adapters_planned','validated','registered','monitoring','suspended'));
ALTER TABLE agents ADD COLUMN status_source TEXT;                 -- adapter yang memberi bukti status terakhir
ALTER TABLE agents ADD COLUMN status_evidence TEXT
  CHECK (status_evidence IN ('webhook','poll','snapshot','config','none'));
ALTER TABLE agents ADD COLUMN status_evidence_at TEXT;           -- kapan bukti itu diamati
ALTER TABLE agents ADD COLUMN is_ceo INTEGER NOT NULL DEFAULT 0;

CREATE TABLE connections (                                       -- satu instance adapter untuk satu brand
  id             TEXT PRIMARY KEY,                               -- 'CONN-<ulid>'
  studio_id      TEXT NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  adapter        TEXT NOT NULL,                                  -- github-repo, github-actions, claude-managed-agents, n8n, http-api, database, brand-gateway, repo-state-snapshot
  role           TEXT NOT NULL CHECK (role IN ('discovery','runtime','state','command','ceo_channel','finance','production')),
  config         TEXT NOT NULL DEFAULT '{}',                     -- JSON tanpa secret (repo, branch, path, base_url, mapping)
  credential_ref TEXT,                                           -- key_id di studio_credentials
  capabilities   TEXT NOT NULL DEFAULT '[]',                     -- JSON: ["status","tasks","logs","commands",...]
  mode           TEXT NOT NULL CHECK (mode IN ('webhook','poll','webhook+poll','push','manual')),
  poll_interval_sec INTEGER,
  cursor         TEXT,                                           -- JSON: posisi rekonsiliasi terakhir (run id, waktu, page)
  status         TEXT NOT NULL DEFAULT 'unverified' CHECK (status IN ('unverified','ok','degraded','down','disabled')),
  last_ok_at     TEXT,
  last_error     TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (studio_id, adapter, role)
);

CREATE TABLE connection_checks (
  connection_id  TEXT NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
  at             TEXT NOT NULL,
  ok             INTEGER NOT NULL,
  latency_ms     INTEGER,
  detail         TEXT,
  PRIMARY KEY (connection_id, at)
);

CREATE TABLE discovery_reports (
  id             TEXT PRIMARY KEY,
  studio_id      TEXT NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  source         TEXT NOT NULL,                                  -- 'github:owner/repo@branch' | 'manifest' | 'manual'
  report         TEXT NOT NULL,                                  -- JSON hq.discovery-report/v1 (tanpa nilai secret)
  confirmed_by   TEXT,
  confirmed_at   TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE agent_runtime_ids (                                 -- ID agent di platform runtime -> agent HQ
  agent_id       TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  adapter        TEXT NOT NULL,                                  -- claude-managed-agents | github-actions | n8n | ...
  external_id    TEXT NOT NULL,                                  -- id agent platform / nama workflow / id workflow n8n
  PRIMARY KEY (adapter, external_id)
);

CREATE TABLE webhook_deliveries (                                -- jejak & idempotensi event gateway
  source         TEXT NOT NULL,                                  -- github | anthropic | n8n | hcp:<studio>
  delivery_id    TEXT NOT NULL,
  received_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  event_type     TEXT,
  verified       INTEGER NOT NULL,
  processed      INTEGER NOT NULL DEFAULT 0,
  error          TEXT,
  PRIMARY KEY (source, delivery_id)
);

CREATE TABLE ceo_messages (                                      -- percakapan owner <-> CEO tiap brand
  id             TEXT PRIMARY KEY,
  studio_id      TEXT NOT NULL REFERENCES studios(id),
  agent_id       TEXT REFERENCES agents(id),                     -- CEO (atau agent lain bila diizinkan brand)
  direction      TEXT NOT NULL CHECK (direction IN ('to_ceo','from_ceo')),
  body           TEXT NOT NULL,
  command_id     TEXT REFERENCES commands(id),                   -- pesan keluar dikirim sebagai command type 'ceo.message'
  reply_to       TEXT REFERENCES ceo_messages(id),
  status         TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','delivered','answered','failed','expired','received')),
  cost_micro     INTEGER,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_ceo_messages_thread ON ceo_messages (studio_id, created_at DESC);

CREATE TABLE executive_reports (
  id             TEXT PRIMARY KEY,
  studio_id      TEXT REFERENCES studios(id),                    -- NULL = ringkasan lintas brand buatan HQ
  agent_id       TEXT REFERENCES agents(id),
  kind           TEXT NOT NULL CHECK (kind IN ('daily','weekly','monthly','incident','adhoc')),
  period_start   TEXT,
  period_end     TEXT,
  title          TEXT NOT NULL,
  body_md        TEXT NOT NULL,
  source_ref     TEXT,                                           -- path/URL laporan asli di brand
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE command_permissions (                               -- matriks izin perintah per brand
  studio_id      TEXT NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  command_type   TEXT NOT NULL,
  allowed        INTEGER NOT NULL DEFAULT 0,
  risk           TEXT NOT NULL DEFAULT 'medium' CHECK (risk IN ('low','medium','high')),
  requires_approval INTEGER NOT NULL DEFAULT 0,
  route_adapter  TEXT,                                           -- adapter pengirim (brand-gateway, git-inbox, ...)
  PRIMARY KEY (studio_id, command_type)
);
