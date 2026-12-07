"""Validasi offline migrasi D1 di SQLite: skema terpasang, constraint & trigger audit bekerja. Tanpa data asli."""
import sqlite3, pathlib, sys

sql = (pathlib.Path(__file__).parent / "migrations" / "0001_init.sql").read_text()
db = sqlite3.connect(":memory:")
db.executescript(sql)
db.execute("PRAGMA foreign_keys=ON")
tables = sorted(r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"))
expected = {"studios", "studio_credentials", "agents", "events", "heartbeats", "runs", "run_agents", "tasks", "commands",
            "approvals", "production_items", "cost_entries", "revenue_entries", "subscriptions", "notifications",
            "audit_log", "daily_rollups", "studio_metrics", "settings"}
missing = expected - set(tables)
assert not missing, f"tabel hilang: {missing}"

# data sintetis
db.execute("INSERT INTO studios (id, slug, name, integration_mode, adapter) VALUES ('STUDIO-T','test','Test','pull','x')")
db.execute("INSERT INTO agents (id, studio_id, agent_key, name, status) VALUES ('test:a','STUDIO-T','a','A','idle')")
fails = 0
for bad in [
    "INSERT INTO agents (id, studio_id, agent_key, name, status) VALUES ('test:b','STUDIO-T','b','B','sleeping')",
    "INSERT INTO agents (id, studio_id, agent_key, name) VALUES ('test:c','NOPE','c','C')",
    "INSERT INTO cost_entries (id, category, amount_micro, occurred_on, data_quality, source) VALUES ('c1','ai_api',1,'2026-01-01','guess','x')",
]:
    try:
        db.execute(bad); print("TIDAK DITOLAK:", bad); fails += 1
    except sqlite3.IntegrityError:
        pass
db.execute("INSERT INTO audit_log (actor, action) VALUES ('system:test','test')")
for bad in ["UPDATE audit_log SET action='x'", "DELETE FROM audit_log"]:
    try:
        db.execute(bad); print("AUDIT BISA DIUBAH:", bad); fails += 1
    except sqlite3.DatabaseError:
        pass
print(f"tabel={len(tables)} constraint_fail={fails}")
sys.exit(1 if fails else 0)
