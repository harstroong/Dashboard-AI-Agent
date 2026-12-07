// Universal Studio Connector — discovery read-only atas isi repository (satu atau beberapa root: branch berbeda).
// Tidak menulis apa pun ke repo yang diaudit. Output = Discovery Report: apa yang ditemukan + tingkat keyakinan +
// adapter yang direkomendasikan. Owner tetap mengonfirmasi sebelum studio didaftarkan.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, basename } from 'node:path';
import yaml from 'js-yaml';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'cache', 'out', 'assets', 'episodes', '__pycache__', '.venv', 'archive_backup', 'runs']);
const TEXT_EXT = /\.(json|ya?ml|md|py|mjs|js|ts|toml|sh|txt)$/i;
const MAX_FILE = 400_000;

// Penyedia yang dikenali dari nama secret/env/paket (nama saja, tidak pernah nilai).
const PROVIDERS = [
  ['anthropic', /ANTHROPIC_API_KEY|\banthropic\b/i],
  ['managed-agents', /beta\.sessions\.|beta\.agents\.|managed-agents-20\d\d/],
  ['github-actions', /^\.github\/workflows\//],
  ['youtube', /YOUTUBE_API_KEY|YT_CLIENT_ID|youtubeanalytics|googleapis\.com\/youtube/i],
  ['facebook', /FB_PAGE_TOKEN|FB_PAGE_ID|graph\.facebook\.com/i],
  ['instagram', /INSTAGRAM|IG_USER_ID|instagram_business/i],
  ['telegram', /TELEGRAM_BOT_TOKEN|api\.telegram\.org/i],
  ['cloudflare-workers', /wrangler\.toml|CLOUDFLARE_API_TOKEN/i],
  ['elevenlabs', /ELEVENLABS|elevenlabs/i],
  ['firecrawl', /FIRECRAWL_API_KEY|firecrawl/i],
  ['n8n', /n8n-nodes-|\bn8n\b/i],
  ['openai', /OPENAI_API_KEY/],
  ['supabase', /SUPABASE_URL|supabase\.co/i],
  ['postgres', /DATABASE_URL|postgres:\/\//i],
];

function walk(root, dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(root, p, out);
    else if (TEXT_EXT.test(name) && st.size <= MAX_FILE) out.push({ path: relative(root, p).replace(/\\/g, '/'), abs: p });
  }
  return out;
}
const read = (abs) => { try { return readFileSync(abs, 'utf8'); } catch { return ''; } };

function parseWorkflow(file, text) {
  let doc; try { doc = yaml.load(text); } catch (e) { return { file, error: 'yaml tidak valid' }; }
  if (!doc || typeof doc !== 'object') return { file, error: 'kosong' };
  const on = doc.on ?? doc[true] ?? {}; // js-yaml membaca kunci `on` sebagai true
  const triggers = typeof on === 'string' ? [on] : Array.isArray(on) ? on : Object.keys(on);
  const schedules = (on && on.schedule) ? on.schedule.map((s) => s.cron) : [];
  const pushPaths = on && on.push && on.push.paths ? on.push.paths : [];
  const secrets = [...new Set([...text.matchAll(/secrets\.([A-Z0-9_]+)/g)].map((m) => m[1]))].sort();
  const vars = [...new Set([...text.matchAll(/vars\.([A-Z0-9_]+)/g)].map((m) => m[1]))].sort();
  const header = text.split('\n').filter((l) => l.startsWith('#')).slice(0, 3).map((l) => l.replace(/^#\s?/, '')).join(' ').slice(0, 240);
  return { file, name: doc.name || basename(file), triggers, schedules, push_paths: pushPaths, secrets, vars, jobs: Object.keys(doc.jobs || {}), note: header || null };
}

function findAgentRegistries(files) {
  const found = [];
  for (const f of files.filter((x) => /\.json$/i.test(x.path))) {
    let d; try { d = JSON.parse(read(f.abs)); } catch { continue; }
    const arr = Array.isArray(d?.agents) ? d.agents : (d?.agents && typeof d.agents === 'object' ? Object.entries(d.agents).map(([k, v]) => ({ key: k, ...v })) : null);
    if (!arr || !arr.length) continue;
    const agents = arr.filter((a) => a && (a.name || a.key)).map((a) => ({
      key: String(a.key || a.name).toLowerCase(), name: a.name || a.key, title: a.title || a.role || null,
      model: a.model || (a.models && a.models[0]) || null,
    }));
    if (agents.length) found.push({ file: f.path, agents });
  }
  return found;
}

function detect(files) {
  const providers = new Map();
  const commandChannels = [];
  const statusSources = [];
  const gateways = [];
  const n8nExports = [];
  for (const f of files) {
    const t = read(f.abs);
    for (const [name, re] of PROVIDERS) if (re.test(f.path) || re.test(t)) { if (!providers.has(name)) providers.set(name, new Set()); providers.get(name).add(f.path); }
    if (/wrangler\.toml$/.test(f.path)) {
      const crons = [...t.matchAll(/crons\s*=\s*\[([^\]]*)\]/g)].map((m) => m[1].trim());
      gateways.push({ kind: 'cloudflare-worker', file: f.path, name: (t.match(/^name\s*=\s*"([^"]+)"/m) || [])[1] || null, crons });
    }
    if (/dashboard\/data\.json$|STATUS\.md$|status\.json$|heartbeat/i.test(f.path)) statusSources.push(f.path);
    if (/"nodes"\s*:\s*\[/.test(t) && /n8n-nodes-|@n8n\//.test(t)) n8nExports.push(f.path);
  }
  const inboxDirs = [...new Set(files.map((f) => f.path).filter((p) => /(^|\/)inbox\//.test(p)).map((p) => p.replace(/\/[^/]+$/, '')))];
  if (inboxDirs.length) commandChannels.push({ kind: 'git-inbox', dirs: inboxDirs.slice(0, 5), note: 'File JSON di folder inbox memicu workflow studio' });
  return { providers: Object.fromEntries([...providers].map(([k, v]) => [k, [...v].slice(0, 5)])), commandChannels, statusSources, gateways, n8nExports };
}

export function discover(roots) {
  const report = { contract: 'hq.discovery-report/v1', generated_at: new Date().toISOString(), roots: [], workflows: [], agent_registries: [], providers: {}, gateways: [], status_sources: [], command_channels: [], n8n_exports: [], findings: [], recommended_adapters: [] };
  for (const { label, path } of roots) {
    if (!existsSync(path)) { report.findings.push({ level: 'error', text: `root ${label} tidak ada` }); continue; }
    const files = walk(path);
    report.roots.push({ label, files_scanned: files.length });
    for (const f of files.filter((x) => /^\.github\/workflows\/.+\.ya?ml$/.test(x.path))) report.workflows.push({ root: label, ...parseWorkflow(f.path, read(f.abs)) });
    for (const r of findAgentRegistries(files)) report.agent_registries.push({ root: label, ...r });
    const mf = files.find((f) => /^harstroong\.ya?ml$/.test(f.path));
    if (mf) {
      try {
        const m = yaml.load(read(mf.abs));
        report.manifest = { root: label, file: mf.path, brand: m.brand, runtimes: (m.runtimes || []).map((r) => r.adapter), channels: m.channels || null };
        report.agent_registries.unshift({ root: label, file: mf.path, agents: (m.agents || []).map((a) => ({ key: a.key, name: a.name, title: a.title || null, model: a.model || null })), from_manifest: true });
      } catch { report.findings.push({ level: 'error', text: `${mf.path} tidak bisa dibaca` }); }
    }
    const d = detect(files);
    for (const [k, v] of Object.entries(d.providers)) report.providers[k] = [...new Set([...(report.providers[k] || []), ...v.map((p) => `${label}:${p}`)])].slice(0, 6);
    report.gateways.push(...d.gateways.map((g) => ({ root: label, ...g })));
    report.status_sources.push(...d.statusSources.map((p) => `${label}:${p}`));
    report.command_channels.push(...d.commandChannels.map((c) => ({ root: label, ...c })));
    report.n8n_exports.push(...d.n8nExports.map((p) => `${label}:${p}`));
  }
  // dedupe workflow per nama file (branch berbeda bisa punya salinan sama)
  const seen = new Map();
  for (const w of report.workflows) { const k = w.file; seen.set(k, { ...(seen.get(k) || {}), ...w, roots: [...new Set([...(seen.get(k)?.roots || []), w.root])] }); }
  report.workflows = [...seen.values()].map(({ root, ...w }) => w);

  // Rekomendasi adapter (aturan sederhana, dapat dijelaskan)
  const P = report.providers;
  const add = (adapter, reason, needs) => report.recommended_adapters.push({ adapter, reason, needs });
  if (report.workflows.length) add('github-actions-runtime', `${report.workflows.length} workflow terdeteksi — status run nyata (queued/in_progress/completed)`, 'token read-only: Actions read + Metadata; opsional webhook workflow_run/workflow_job');
  if (P['managed-agents']) add('claude-managed-agents', 'Kode memakai Managed Agents (sessions/agents) — status sesi agent nyata', 'webhook Managed Agents (Console) + API key terpisah untuk GET sessions');
  if (report.status_sources.length) add('repo-state-snapshot', 'File status/dashboard di repo — antrian, biaya, produksi (bukan bukti aktivitas)', 'token read-only: Contents read');
  if (report.gateways.length) add('brand-gateway', 'Studio punya gateway/console sendiri — kandidat jalur dua arah resmi', 'endpoint HCP di gateway studio (perubahan studio, butuh izin owner)');
  if (report.command_channels.length) add('git-inbox-commands', 'Studio menerima perintah lewat file inbox', 'token Contents write (risiko tinggi) atau lewat brand gateway');
  if (P.n8n) add('n8n', 'Jejak n8n terdeteksi', 'URL instance + API key n8n (paket berbayar/self-host) — runtime tidak bisa dibuktikan dari repo');
  if (P.telegram) add('telegram-observer', 'Studio memakai Telegram untuk owner', 'tidak dipakai untuk status; hanya kanal notifikasi HQ sendiri');

  // Temuan
  if (!report.agent_registries.length) report.findings.push({ level: 'warn', text: 'Tidak ada registry agent terstruktur; agent perlu didaftarkan manual atau lewat manifest HCP' });
  for (const w of report.workflows.filter((x) => x.schedules?.length)) report.findings.push({ level: 'info', text: `${w.name}: jadwal ${w.schedules.join(', ')} — cek apakah benar-benar berjalan (probe runtime)` });
  report.findings.push({ level: 'info', text: 'Repo hanya membuktikan konfigurasi, bukan aktivitas. Status aktif wajib dari adapter runtime.' });
  return report;
}

// CLI: node connector/discovery/repo-discovery.mjs label=/path [label2=/path2] > report.json
if (import.meta.url === `file://${process.argv[1]}`) {
  const roots = process.argv.slice(2).map((a) => { const i = a.indexOf('='); return { label: a.slice(0, i), path: a.slice(i + 1) }; });
  if (!roots.length) { console.error('pakai: repo-discovery.mjs label=/path ...'); process.exit(2); }
  process.stdout.write(JSON.stringify(discover(roots), null, 1));
}
