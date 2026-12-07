// Tes offline kontrak + adapter + penurun status. Tanpa jaringan, tanpa data asli (kecuali GEOKAIZEN_DATA diset lokal).
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { readFileSync, existsSync } from 'node:fs';
import yaml from 'js-yaml';
import { mapGeoKaizen } from '../../adapters/geokaizen.mjs';
import { deriveAgentStatus } from '../../adapters/status.mjs';

const root = new URL('../../', import.meta.url);
const load = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const snap = ajv.compile(load('contracts/schemas/studio-snapshot.v1.json'));
const evt = ajv.compile(load('contracts/schemas/event.v1.json'));
const cmd = ajv.compile(load('contracts/schemas/command.v1.json'));
const man = ajv.compile(load('contracts/schemas/brand-manifest.v1.json'));

let pass = 0, fail = 0;
const check = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };
const errs = (v) => JSON.stringify(v.errors?.slice(0, 3));

check('contoh snapshot valid', snap(load('contracts/examples/studio-snapshot.example.json')), errs(snap));
for (const e of load('contracts/examples/events.example.json')) check(`event ${e.type} valid`, evt(e), errs(evt));
check('run.finished tanpa status ditolak', !evt({ contract: 'hq.event/v1', event_id: 'x-12345678', type: 'run.finished', studio: 'abc', occurred_at: '2030-01-01T00:00:00Z', data: { run_id: 'r' } }));
check('command contoh valid', cmd({ contract: 'hq.command/v1', command_id: 'CMD-01J0000000AAAA', studio: 'geokaizen', agent: 'selena', type: 'check', priority: 2, payload: {}, created_at: '2030-01-01T00:00:00Z', expires_at: '2030-01-02T00:00:00Z', created_by: 'owner', approved_by: null }), errs(cmd));

check('manifest harstroong.yaml contoh valid', man(yaml.load(readFileSync(new URL('contracts/examples/harstroong.example.yaml', root), 'utf8'))), errs(man));
check('event ceo.message valid', evt({ contract: 'hq.event/v1', event_id: 'b:msg:00000001', type: 'ceo.message', studio: 'contoh-studio', agent: 'boss', occurred_at: '2030-01-01T00:00:00Z', source: 'brand-gateway', evidence: 'push', data: { message_id: 'm1', text: 'halo' } }), errs(evt));
check('event ceo.reply tanpa teks ditolak', !evt({ contract: 'hq.event/v1', event_id: 'b:msg:00000002', type: 'ceo.reply', studio: 'contoh-studio', occurred_at: '2030-01-01T00:00:00Z', data: { message_id: 'm1' } }));

const fx = mapGeoKaizen(load('contracts/test/fixtures/geokaizen-data.fixture.json'));
check('adapter GeoKaizen (fixture) -> snapshot valid', snap(fx), errs(snap));
check('adapter membuang console_url', !JSON.stringify(fx).includes('example.invalid'));
check('adapter: episode ditahan QC -> held', fx.production.find((p) => p.uid === 'CAT11-ID-EP015')?.stage === 'held');
check('adapter: task blocked "Owner" -> approval', fx.approvals.length === 1);
check('adapter: pendapatan = unavailable', fx.revenue.data_quality === 'unavailable');

const now = new Date('2030-01-01T00:10:00Z');
const base = { studio: { online: true, paused: false, max_run_minutes: 25 }, runs: [], tasks: [] };
const S = (ctx, k) => deriveAgentStatus({ ...base, ...ctx }, k, now).status;
check('status: tanpa bukti -> idle', S({}, 'a') === 'idle');
check('status: run terbuka 5 menit -> working', S({ runs: [{ id: 'r', agent: 'a', status: 'running', started_at: '2030-01-01T00:05:00Z' }] }, 'a') === 'working');
check('status: run terbuka 60 menit -> unknown (bukan working)', S({ runs: [{ id: 'r', agent: 'a', status: 'running', started_at: '2029-12-31T23:10:00Z' }] }, 'a') === 'unknown');
check('status: run terakhir budget_reached -> error', S({ runs: [{ id: 'r', agent: 'a', status: 'budget_reached', started_at: '2029-12-31T23:00:00Z' }] }, 'a') === 'error');
check('status: task blocked -> blocked', S({ tasks: [{ agent: 'a', status: 'blocked', title: 't' }] }, 'a') === 'blocked');
check('status: studio offline -> offline', S({ studio: { online: false } }, 'a') === 'offline');
check('status: studio paused -> paused', S({ studio: { paused: true } }, 'a') === 'paused');

// Opsional: data asli lokal (tidak pernah di-commit). Cetak hitungan saja.
const real = process.env.GEOKAIZEN_DATA;
if (real && existsSync(real)) {
  const s = mapGeoKaizen(JSON.parse(readFileSync(real, 'utf8')));
  check('adapter GeoKaizen (data asli lokal) -> snapshot valid', snap(s), errs(snap));
  const at = new Date(process.env.STATUS_AT || s.generated_at);
  const ctx = { studio: { online: true, paused: s.studio.paused, max_run_minutes: s.studio.max_run_minutes }, runs: s.runs, tasks: s.tasks };
  const statuses = Object.fromEntries(s.agents.map((a) => [a.key, deriveAgentStatus(ctx, a.key, at).status]));
  console.log(`      agents=${s.agents.length} runs=${s.runs.length} tasks=${s.tasks.length} production=${s.production.length} approvals=${s.approvals.length}`);
  console.log(`      status@${at.toISOString()}: ${JSON.stringify(statuses)}`);
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
