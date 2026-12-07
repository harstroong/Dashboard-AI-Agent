// Scan repo publik: tolak commit yang berisi pola secret atau ID resource internal. Dipakai CI & sebelum commit.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const SKIP = new Set(['node_modules', '.git', '.wrangler']);
const RULES = [
  ['Anthropic key', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['GitHub token', /\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}\b|github_pat_[A-Za-z0-9_]{40,}/],
  ['Google API key', /AIza[0-9A-Za-z_-]{35}/],
  ['Meta token', /\bEAA[A-Za-z0-9]{40,}/],
  ['Telegram bot token', /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/],
  ['Cloudflare/API token hint', /(api[_-]?token|secret|password)\s*[:=]\s*["'][^"'\s]{16,}["']/i],
  ['ID resource internal', /\b(agent|env|vlt|memstore|sesn)_[0-9A-Za-z]{20,}\b/],
  ['URL console internal', /[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/i],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

const hits = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) { walk(p); continue; }
    if (st.size > 2_000_000) continue;
    const text = readFileSync(p, 'utf8');
    for (const [label, re] of RULES) if (re.test(text)) hits.push(`${relative(root, p)}: ${label}`);
  }
})(root);

if (hits.length) { console.error('SECRET SCAN GAGAL:\n' + hits.join('\n')); process.exit(1); }
console.log('secret scan: bersih');
