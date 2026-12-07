// Probe runtime GitHub Actions: ubah daftar workflow run (REST `GET /repos/{o}/{r}/actions/runs`) menjadi bukti runtime
// + temuan kesehatan. Murni fungsi; I/O (fetch dengan token read-only) ada di Worker (Phase 02).

const CRON_STEP_MIN = { '*/5': 5, '*/10': 10, '*/15': 15 };

// Interval maksimum (menit) yang wajar antar eksekusi untuk ekspresi cron sederhana.
export function cronMaxGapMinutes(expr) {
  const [min, hour, dom, mon, dow] = String(expr).trim().split(/\s+/);
  if (!hour) return null;
  if (hour === '*' && CRON_STEP_MIN[min]) return CRON_STEP_MIN[min];
  if (hour === '*') return 60;
  const hs = hour.startsWith('*/') ? null : hour.split(',').map(Number).filter((n) => !Number.isNaN(n));
  if (hour.startsWith('*/')) return Number(hour.slice(2)) * 60;
  if (hs && hs.length) {
    const sorted = [...hs].sort((a, b) => a - b);
    let gap = 24 - sorted[sorted.length - 1] + sorted[0];
    for (let i = 1; i < sorted.length; i++) gap = Math.max(gap, sorted[i] - sorted[i - 1]);
    return (dom === '*' && mon === '*' && dow === '*') ? gap * 60 : 7 * 24 * 60;
  }
  return 24 * 60;
}

export function probeActions({ runs, workflows, roles = {}, now = new Date() }) {
  const nowMs = now.getTime();
  const byWf = new Map();
  for (const r of runs) {
    const k = r.path || r.name;
    if (!byWf.has(k)) byWf.set(k, []);
    byWf.get(k).push(r);
  }
  const active = runs.filter((r) => r.status === 'in_progress' || r.status === 'queued');
  const evidence = active.map((r) => ({
    type: 'run.started', source: 'github-actions', workflow: r.name, role: roles[r.name] || 'system', run_id: String(r.id),
    occurred_at: r.run_started_at || r.created_at, status: r.status,
  }));
  const findings = [];
  const summary = [];
  for (const wf of workflows) {
    const list = (byWf.get(wf.path) || byWf.get(wf.name) || []).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const last = list[0] || null;
    const scheduled = list.filter((r) => r.event === 'schedule');
    const failed24 = list.filter((r) => r.conclusion === 'failure' && nowMs - Date.parse(r.created_at) < 864e5).length;
    summary.push({ workflow: wf.name, role: roles[wf.name] || 'system', state: wf.state, last_run_at: last?.created_at || null, last_status: last ? (last.conclusion || last.status) : null, runs_seen: list.length, failed_24h: failed24 });
    if (wf.state && wf.state !== 'active') findings.push({ level: 'warn', workflow: wf.name, text: `workflow ${wf.state}` });
    if (failed24) findings.push({ level: 'error', workflow: wf.name, text: `${failed24} run gagal dalam 24 jam` });
    for (const cron of wf.schedules || []) {
      const gap = cronMaxGapMinutes(cron);
      const lastSched = scheduled[0] ? Date.parse(scheduled[0].created_at) : null;
      const since = wf.active_since ? Date.parse(wf.active_since) : null;
      const ref = lastSched ?? since;
      if (gap && ref != null && (nowMs - ref) / 60000 > gap * 2 + 30) {
        findings.push({ level: 'critical', workflow: wf.name, text: lastSched ? `jadwal "${cron}" terlewat: run terjadwal terakhir ${scheduled[0].created_at}` : `jadwal "${cron}" belum pernah berjalan sejak ${wf.active_since}` });
      }
    }
  }
  return { generated_at: now.toISOString(), active_runs: active.length, evidence, summary, findings };
}
