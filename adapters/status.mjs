// Penurun status agent (aturan di docs/phase-00/02-database-schema.md). Prinsip: tanpa bukti -> bukan 'working'.

export function deriveAgentStatus({ studio, runs = [], tasks = [] }, agentKey, now = new Date()) {
  const nowMs = now.getTime();
  if (studio.paused) return { status: 'paused', reason: 'studio dijeda' };
  if (studio.online === false) return { status: 'offline', reason: 'studio tidak melapor' };

  const mine = runs
    .filter((r) => r.agent === agentKey || (r.agent_costs && agentKey in r.agent_costs))
    .sort((a, b) => String(b.started_at || '').localeCompare(String(a.started_at || '')));

  const open = mine.find((r) => r.status === 'running' && r.started_at && !r.finished_at);
  if (open) {
    const ageMin = (nowMs - Date.parse(open.started_at)) / 60000;
    if (ageMin >= 0 && ageMin < (studio.max_run_minutes || 30)) return { status: 'working', reason: `run ${open.id}` };
    return { status: 'unknown', reason: `run ${open.id} melewati batas waktu tanpa selesai` };
  }

  const dayAgo = nowMs - 24 * 3600 * 1000;
  const recent = mine.filter((r) => r.started_at && Date.parse(r.started_at) >= dayAgo);
  const lastFinished = recent.find((r) => r.status !== 'running');
  if (lastFinished && ['failed', 'budget_reached', 'cancelled'].includes(lastFinished.status)) {
    return { status: 'error', reason: `run ${lastFinished.id}: ${lastFinished.status}` };
  }

  const myTasks = tasks.filter((t) => t.agent === agentKey);
  const blocked = myTasks.find((t) => t.status === 'blocked');
  if (blocked) return { status: 'blocked', reason: blocked.title };
  const queued = myTasks.find((t) => t.status === 'todo' || t.status === 'in_progress');
  if (queued) return { status: 'queued', reason: queued.title };

  if (studio.online === true) return { status: 'idle', reason: null };
  return { status: 'unknown', reason: 'data studio belum cukup' };
}
