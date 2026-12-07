// Tes offline Universal Studio Connector (discovery + probe runtime) dengan fixture sintetis.
import { discover } from '../discovery/repo-discovery.mjs';
import { probeActions, cronMaxGapMinutes } from '../probes/github-actions.mjs';

let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}`); };

const rep = discover([{ label: 'main', path: new URL('./fixtures/sample-studio', import.meta.url).pathname }]);
check('discovery: 1 workflow + jadwal terbaca', rep.workflows.length === 1 && rep.workflows[0].schedules[0] === '0 */6 * * *');
check('discovery: nama secret terbaca, nilai tidak', rep.workflows[0].secrets.join() === 'ANTHROPIC_API_KEY,TELEGRAM_BOT_TOKEN');
check('discovery: registry 2 agent', rep.agent_registries[0]?.agents.length === 2);
check('discovery: gateway worker + cron', rep.gateways[0]?.name === 'sample-gateway');
check('discovery: kanal perintah inbox', rep.command_channels.length === 1);
check('discovery: adapter managed-agents direkomendasikan', rep.recommended_adapters.some((a) => a.adapter === 'claude-managed-agents'));
check('discovery: catatan repo != bukti aktivitas', rep.findings.some((f) => /bukan aktivitas/.test(f.text)));

check('cron gap: 4x sehari = 6 jam', cronMaxGapMinutes('17 0,6,12,18 * * *') === 360);
check('cron gap: */5 menit', cronMaxGapMinutes('*/5 * * * *') === 5);

const now = new Date('2030-01-02T00:00:00Z');
const workflows = [
  { name: 'agents', path: '.github/workflows/agents.yml', state: 'active', schedules: ['0 */6 * * *'], active_since: '2030-01-01T00:00:00Z' },
  { name: 'never', path: '.github/workflows/never.yml', state: 'active', schedules: ['0 */6 * * *'], active_since: '2030-01-01T00:00:00Z' },
];
const runs = [
  { id: 1, name: 'agents', path: '.github/workflows/agents.yml', event: 'push', status: 'in_progress', conclusion: null, created_at: '2030-01-01T23:58:00Z', run_started_at: '2030-01-01T23:58:05Z' },
  { id: 2, name: 'agents', path: '.github/workflows/agents.yml', event: 'schedule', status: 'completed', conclusion: 'success', created_at: '2030-01-01T18:00:00Z' },
];
const pr = probeActions({ runs, workflows, roles: { agents: 'agent-runtime' }, now });
check('probe: run in_progress -> bukti run.started', pr.active_runs === 1 && pr.evidence[0].role === 'agent-runtime');
check('probe: jadwal tidak pernah jalan -> critical', pr.findings.some((f) => f.workflow === 'never' && f.level === 'critical'));
check('probe: jadwal sehat tidak diberi alarm', !pr.findings.some((f) => f.workflow === 'agents'));

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
