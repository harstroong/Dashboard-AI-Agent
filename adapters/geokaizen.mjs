// Pull adapter STUDIO-001 GeoKaizen: dashboard/data.json (Master Control) -> hq.studio-snapshot/v1.
// Murni fungsi (tanpa I/O) agar bisa dipakai di Worker (Phase 02) dan dites offline. Read-only terhadap GeoKaizen.
// Yang sengaja DIBUANG: console_url, ID resource internal, isi chat, detail error mentah dari API pihak ketiga.

export const ADAPTER_ID = 'geokaizen-v1';
export const SOURCE = { repo: 'harstroong/geokaizen-engine', ref: 'kategori00-studio-control', path: 'studio/ai/dashboard/data.json' };
const MAX_RUN_MINUTES = 25; // studio/ai/config/studio.json budget.max_run_minutes

const clip = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n) || null);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const iso = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
const agentKey = (name) => (name ? String(name).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') || null : null);

export function mapTaskStatus(s) {
  const v = String(s || '').toLowerCase();
  if (['todo', 'open', 'queued', 'pending'].includes(v)) return 'todo';
  if (['doing', 'in_progress', 'running', 'active'].includes(v)) return 'in_progress';
  if (v === 'blocked') return 'blocked';
  if (['done', 'completed', 'closed'].includes(v)) return 'done';
  if (['cancelled', 'canceled', 'dropped'].includes(v)) return 'cancelled';
  return 'todo';
}

export function mapRunStatus(s) {
  const v = String(s || '').toLowerCase();
  if (['done', 'ok', 'success', 'completed'].includes(v)) return 'done';
  if (['running', 'started', 'in_progress'].includes(v)) return 'running';
  if (v === 'refused') return 'refused';
  if (v === 'budget_reached') return 'budget_reached';
  if (['error', 'failed', 'fail'].includes(v)) return 'failed';
  if (['cancelled', 'canceled'].includes(v)) return 'cancelled';
  return 'unknown';
}

function mapStage(ep, holds) {
  if (holds && holds[ep.uid]) return 'held';
  const states = [ep.youtube, ep.facebook].map((x) => String(x || '').toLowerCase());
  if (states.some((x) => ['uploaded', 'published', 'live'].includes(x))) return 'published';
  if (states.some((x) => x === 'scheduled')) return 'scheduled';
  if (states.some((x) => ['ready', 'ready_to_upload', 'not_uploaded'].includes(x))) return 'ready';
  return 'ready';
}

export function mapGeoKaizen(d) {
  if (!d || typeof d !== 'object') throw new Error('data.json kosong / bukan object');
  const st = d.studio || {};
  const holds = (d.stock && d.stock.holds) || {};

  const agents = (d.agents || []).map((a) => ({
    key: agentKey(a.key || a.name),
    name: String(a.name || a.key),
    title: a.title ?? null,
    model: a.model ?? null,
    effort: a.effort ?? null,
    budget: {
      monthly_cap_usd: num(a.budget && a.budget.monthly_cap),
      spent_month_usd: num(a.month_spend),
      month: (a.budget && a.budget.month) || null,
      data_quality: num(a.month_spend) == null ? 'unavailable' : 'actual',
    },
    current_task: a.current ? { id: null, title: clip(a.current, 200), status: mapTaskStatus(a.current_status) } : null,
    last_activity: a.last && iso(a.last.time)
      ? { at: iso(a.last.time), summary: clip([a.last.task, a.last.result].filter(Boolean).join(' → '), 200) }
      : null,
  }));

  const runs = (d.runs || []).map((r) => {
    const agent_costs = {};
    for (const [k, v] of Object.entries(r.agent_costs || {})) if (num(v) != null && agentKey(k)) agent_costs[agentKey(k)] = v;
    const status = mapRunStatus(r.status);
    return {
      id: String(r.run_id),
      agent: agentKey(r.agent),
      kind: r.kind ?? null,
      status,
      started_at: iso(r.started_at),
      finished_at: iso(r.finished_at),
      cost_usd: num(r.cost_usd),
      agent_costs,
      summary: clip(r.summary, 200),
      error: status === 'done' ? null : clip(r.reason, 200),
    };
  });

  const tasks = (d.queue || []).map((q) => ({
    id: String(q.id),
    title: clip(q.title, 200) || String(q.id),
    agent: agentKey(q.owner_agent),
    status: mapTaskStatus(q.status),
    priority: Math.min(5, Math.max(1, parseInt(q.priority, 10) || 3)),
    updated_at: q.updated || null,
    note: clip(q.note, 300),
  }));

  const production = (d.episodes || []).map((e) => ({
    uid: String(e.uid),
    title: e.title ?? null,
    category: e.cat != null ? `CAT${String(e.cat).padStart(2, '0')}` : null,
    stage: mapStage(e, holds),
    qc_status: holds[e.uid] ? 'fail' : null,
    platforms: Object.fromEntries(['youtube', 'facebook', 'instagram'].filter((p) => e[p]).map((p) => [p, String(e[p])])),
    note: holds[e.uid] ? clip(holds[e.uid], 300) : null,
  }));

  const b = d.budget || {};
  const costs = {
    currency: 'USD',
    cycle_total_usd: num(b.cycle),
    cycle_cap_usd: num(b.cycle_cap),
    daily_cap_usd: num(b.daily_cap),
    daily: (d.daily_cost || []).filter((x) => Array.isArray(x) && num(x[1]) != null).map(([date, usd]) => ({ date, usd })),
    data_quality: num(b.cycle) == null ? 'unavailable' : 'actual',
  };

  const yt = d.analytics && d.analytics.youtube;
  const ch = yt && yt.status === 'ok' && yt.channel;
  const asOf = (d.analytics && iso(d.analytics.fetched_at)) || null;
  const metrics = [];
  if (ch) {
    for (const [name, key] of [['youtube.subscribers', 'subscribers'], ['youtube.views_total', 'views_total'], ['youtube.videos', 'videos']]) {
      const v = Number(ch[key]);
      metrics.push({ name, value: Number.isFinite(v) ? v : null, unit: null, as_of: asOf, data_quality: Number.isFinite(v) ? 'actual' : 'unavailable' });
    }
  }
  if (d.stock && num(d.stock.ready) != null) metrics.push({ name: 'stock.ready_to_upload', value: d.stock.ready, unit: 'video', as_of: iso(d.generated_at), data_quality: 'actual' });

  const approvals = tasks
    .filter((t) => t.status === 'blocked' && /owner/i.test(`${t.title} ${t.note || ''}`))
    .map((t) => ({ id: t.id, title: t.title, detail: t.note, agent: t.agent }));

  const integrations = [];
  const auth = (d.stock && d.stock.auth) || {};
  for (const p of ['youtube', 'facebook']) {
    if (auth[p]) integrations.push({ name: `${p}.publish`, status: auth[p].status === 'ok' ? 'ok' : 'error', detail: null });
  }
  if (d.analytics && d.analytics.facebook) {
    const s = d.analytics.facebook.status;
    integrations.push({ name: 'facebook.analytics', status: s === 'ok' ? 'ok' : 'error', detail: s === 'ok' ? null : clip(s, 60) });
  }
  if (typeof st.api_key === 'boolean') integrations.push({ name: 'anthropic.api', status: st.api_key ? 'ok' : 'error', detail: null });

  const errors = (d.errors || []).map((e) => {
    const [run_id, ...rest] = String(e).split(':');
    return { at: null, run_id: rest.length ? run_id.trim() : null, message: clip(rest.length ? rest.join(':') : e, 300) };
  });

  return {
    contract: 'hq.studio-snapshot/v1',
    generated_at: iso(d.generated_at),
    studio: {
      key: 'geokaizen',
      name: 'GeoKaizen AI Studio',
      phase: st.phase ?? null,
      paused: !!st.paused,
      pause_reason: st.paused ? clip(st.reason, 200) : null,
      max_run_minutes: MAX_RUN_MINUTES,
      flags: { auto_publish: !!st.auto_publish, auto_reply: !!st.auto_reply, schedule_enabled: !!st.schedule_enabled },
    },
    agents,
    runs,
    tasks,
    production,
    costs,
    revenue: { month_to_date_usd: null, data_quality: 'unavailable', note: 'BELUM ADA DATA pendapatan dari studio' },
    metrics,
    approvals,
    integrations,
    errors,
  };
}
