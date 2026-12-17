#!/usr/bin/env node
// milesbuilds: command-line tools from https://milesbuilds.dev. Zero dependencies, Node 18+.
'use strict';
const fs = require('fs');
const { execFileSync } = require('child_process');

const SITE = process.env.MILESBUILDS_URL || 'https://milesbuilds.dev';
const VERSION = require('../package.json').version;
const SHA = /^[0-9a-f]{40}$/;
const USES = /^(\s*-?\s*uses:\s*)(['"]?)([A-Za-z0-9_.-]+\/[A-Za-z0-9_.\/-]+)@([A-Za-z0-9_.\/+-]+)\2(\s*(#.*)?)$/;

const HELP = `milesbuilds ${VERSION}: GitHub Actions security from the terminal (${SITE})

Usage:
  milesbuilds pin <workflow.yml...> [--write] [--check]
      Pin every third-party uses: line to a full commit SHA (tag kept as a comment).
      Prints the pinned file; --write saves it; --check exits 1 if anything is unpinned (for CI).
      Resolves refs with git ls-remote, so it needs git but no GitHub token.
  milesbuilds resolve <owner/repo@ref>
      Print the commit SHA a tag or branch points to now.
  milesbuilds wall [text] [--limit N]
      Workflow Wall scores for repos over 50k stars (higher means more exposed).
  milesbuilds ask "<question>"
      Search milesbuilds.dev (NLWeb).
  milesbuilds preflight
      The 17 checks to run before an AI-built app takes real users and payments.

Options: --json for machine-readable output, --help, --version.
MCP server for agents: ${SITE}/mcp   Docs: ${SITE}/developers`;

function die(msg, code = 2) { process.stderr.write('milesbuilds: ' + msg + '\n'); process.exit(code); }

const cache = new Map();
function resolve(action, ref) {
  const repo = action.split('/').slice(0, 2).join('/');
  const key = repo + '@' + ref;
  if (cache.has(key)) return cache.get(key);
  let out;
  try {
    out = execFileSync('git', ['ls-remote', `https://github.com/${repo}`, `refs/tags/${ref}`, `refs/tags/${ref}^{}`, `refs/heads/${ref}`],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 30000 });
  } catch (e) {
    throw new Error(`git ls-remote failed for ${repo} (${(e.stderr || e.message || '').toString().trim().split('\n')[0]})`);
  }
  const lines = out.trim().split('\n').filter(Boolean).map((l) => l.split('\t'));
  // An annotated tag's ^{} line is the commit; prefer it, then the tag, then the branch.
  const pick = lines.find(([, r]) => r === `refs/tags/${ref}^{}`) || lines.find(([, r]) => r === `refs/tags/${ref}`) || lines.find(([, r]) => r === `refs/heads/${ref}`);
  if (!pick) throw new Error(`${repo}@${ref}: no tag or branch with that name`);
  const res = { sha: pick[0], kind: pick[1].startsWith('refs/heads/') ? 'branch' : 'tag' };
  cache.set(key, res);
  return res;
}

function pinText(src) {
  const lines = src.split('\n');
  const report = [];
  lines.forEach((l, i) => {
    const m = l.match(USES);
    if (!m) return;
    const [, pre, q, action, ref] = m;
    if (SHA.test(ref)) { report.push({ line: i + 1, uses: `${action}@${ref}`, status: 'already_pinned' }); return; }
    try {
      const { sha, kind } = resolve(action, ref);
      lines[i] = `${pre}${q}${action}@${sha}${q} # ${ref}`;
      report.push({ line: i + 1, uses: `${action}@${ref}`, status: 'pinned', sha, kind });
    } catch (e) { report.push({ line: i + 1, uses: `${action}@${ref}`, status: 'error', error: e.message }); }
  });
  return { text: lines.join('\n'), report };
}

async function api(path, init) {
  let r;
  try { r = await fetch(SITE + path, { ...init, headers: { 'user-agent': 'milesbuilds-cli/' + VERSION, ...(init && init.headers) } }); } catch (e) { die('network error: ' + e.message, 1); }
  const body = await r.json().catch(() => ({}));
  if (!r.ok) die((body.error && body.error.message) || `HTTP ${r.status}`, 1);
  return body;
}

async function main(argv) {
  const flags = new Set(argv.filter((a) => a.startsWith('--') && !a.includes('=')));
  const opt = (name, def) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
  const args = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--limit');
  const json = flags.has('--json');
  const [cmd, ...rest] = args;
  if (flags.has('--version')) return console.log(VERSION);
  if (!cmd || flags.has('--help') || cmd === 'help') return console.log(HELP);

  if (cmd === 'pin') {
    if (!rest.length) die('give one or more workflow files, e.g. milesbuilds pin .github/workflows/*.yml');
    let unpinned = 0, errors = 0;
    const all = [];
    for (const f of rest) {
      let src;
      try { src = fs.readFileSync(f, 'utf8'); } catch (e) { die(`can't read ${f}`); }
      const { text, report } = pinText(src);
      unpinned += report.filter((r) => r.status === 'pinned').length;
      errors += report.filter((r) => r.status === 'error').length;
      all.push({ file: f, actions: report });
      if (flags.has('--write') && !flags.has('--check') && text !== src) fs.writeFileSync(f, text);
      if (json) continue;
      if (flags.has('--check') || flags.has('--write') || rest.length > 1) {
        for (const r of report) if (r.status !== 'already_pinned') console.log(`${f}:${r.line} ${r.uses} ${r.status === 'error' ? 'ERROR ' + r.error : (flags.has('--check') ? 'unpinned' : 'pinned') + ' -> ' + r.sha}`);
      } else process.stdout.write(text);
    }
    if (json) console.log(JSON.stringify(all, null, 2));
    else if (flags.has('--check')) console.error(unpinned ? `${unpinned} action(s) not pinned to a SHA. Fix: milesbuilds pin --write <files>` : 'all actions pinned');
    if (flags.has('--check') && unpinned) process.exit(1);
    if (errors) process.exit(1);
    return;
  }

  if (cmd === 'resolve') {
    const m = String(rest[0] || '').match(/^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.\/-]+)@(.+)$/);
    if (!m) die('use owner/repo@ref, e.g. actions/checkout@v4');
    try {
      const { sha, kind } = resolve(m[1], m[2]);
      return console.log(json ? JSON.stringify({ action: m[1], ref: m[2], kind, sha, pinned: `${m[1]}@${sha} # ${m[2]}` }) : `${m[1]}@${sha} # ${m[2]}`);
    } catch (e) { die(e.message, 1); }
  }

  if (cmd === 'wall') {
    const q = new URLSearchParams({ limit: opt('--limit', '10') });
    if (rest[0]) q.set('q', rest.join(' '));
    const d = await api('/v1/wall?' + q);
    if (json) return console.log(JSON.stringify(d, null, 2));
    console.log(`Workflow Wall, scanned ${d.scanned}: ${d.total} match. Higher score = more exposed.`);
    for (const r of d.data) console.log(`${String(r.rank).padStart(3)}  ${String(r.score).padStart(3)}  ${r.repo.padEnd(40)} ${r.top_findings[0] || ''}`);
    return;
  }

  if (cmd === 'ask') {
    if (!rest.length) die('ask needs a question');
    const d = await api('/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: { text: rest.join(' ') }, prefer: { limit: 5 } }) });
    if (json) return console.log(JSON.stringify(d, null, 2));
    if (d._meta.response_type !== 'answer') return console.log(d.error ? d.error.message : 'No results.');
    for (const r of d.results) console.log(`- ${r.name}\n  ${r.url}\n  ${r.description.slice(0, 200)}\n`);
    return;
  }

  if (cmd === 'preflight') {
    let r;
    try { r = await fetch(SITE + '/preflight.md', { headers: { accept: 'text/markdown', 'user-agent': 'milesbuilds-cli/' + VERSION } }); } catch (e) { die('network error: ' + e.message, 1); }
    if (!r.ok) die(`HTTP ${r.status}`, 1);
    const md = (await r.text()).replace(/^---\n[\s\S]*?\n---\n+/, '');
    return process.stdout.write(json ? JSON.stringify({ markdown: md }) + '\n' : md + `\nChecklist that saves your progress: ${SITE}/preflight\n`);
  }

  die(`unknown command "${cmd}". Run milesbuilds --help`);
}

main(process.argv.slice(2)).catch((e) => die(e.message, 1));
