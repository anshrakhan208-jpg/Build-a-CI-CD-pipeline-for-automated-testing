// Builds the report website (site/) from the Playwright results.
//   site/index.html       landing page with the tested commit ID and a results table
//   site/report/          the full Playwright HTML report
//   site/build-info.json  machine-readable commit/run info
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const env = process.env;
const sha = env.GITHUB_SHA || 'local';
const shortSha = sha.slice(0, 7);
const repo = env.GITHUB_REPOSITORY || '';
const server = env.GITHUB_SERVER_URL || 'https://github.com';
const runId = env.GITHUB_RUN_ID || '';
const runNumber = env.GITHUB_RUN_NUMBER || '';
const commitUrl = repo ? `${server}/${repo}/commit/${sha}` : '';
const runUrl = repo && runId ? `${server}/${repo}/actions/runs/${runId}` : '';
const builtAt = new Date().toISOString();

const results = JSON.parse(readFileSync('reports/results.json', 'utf8'));

const rows = [];
function walk(suite, file) {
  const f = suite.file || file;
  for (const spec of suite.specs || []) {
    const last = spec.tests?.[0]?.results?.at(-1);
    rows.push({ title: spec.title, file: f, ok: spec.ok, status: last?.status ?? 'unknown', ms: last?.duration ?? 0 });
  }
  for (const child of suite.suites || []) walk(child, f);
}
for (const s of results.suites || []) walk(s, s.file);
rows.sort((a, b) => a.title.localeCompare(b.title));

const passed = rows.filter((r) => r.ok).length;
const failed = rows.length - passed;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SauceDemo test report · ${esc(shortSha)}</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 0; background: #f6f7f9; color: #1d2329; }
  main { max-width: 900px; margin: 0 auto; padding: 32px 20px; }
  h1 { margin: 0 0 4px; font-size: 26px; }
  .muted { color: #5b6672; }
  .card { background: #fff; border: 1px solid #dde2e7; border-radius: 10px; padding: 18px 20px; margin: 18px 0; }
  .commit { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 15px; word-break: break-all; }
  .stats { display: flex; gap: 14px; flex-wrap: wrap; }
  .stat { flex: 1; min-width: 120px; background: #fff; border: 1px solid #dde2e7; border-radius: 10px; padding: 14px; }
  .stat b { display: block; font-size: 28px; }
  .pass { color: #1a7f37; } .fail { color: #cf222e; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid #eef1f4; font-size: 14px; }
  a.button { display: inline-block; background: #1f6feb; color: #fff; padding: 10px 16px; border-radius: 8px; text-decoration: none; }
</style>
</head>
<body>
<main>
  <h1>SauceDemo automated test report</h1>
  <p class="muted">Published by GitHub Actions after a passing push to <code>main</code>.</p>

  <div class="card">
    <div class="muted">Tested commit</div>
    <div class="commit" id="commit-sha">${esc(sha)}</div>
    <p>
      ${commitUrl ? `<a href="${esc(commitUrl)}">View commit</a> · ` : ''}
      ${runUrl ? `<a href="${esc(runUrl)}">Workflow run #${esc(runNumber)}</a> · ` : ''}
      <span class="muted">Built ${esc(builtAt)}</span>
    </p>
  </div>

  <div class="stats">
    <div class="stat"><span class="muted">Tests</span><b>${rows.length}</b></div>
    <div class="stat"><span class="muted">Passed</span><b class="pass">${passed}</b></div>
    <div class="stat"><span class="muted">Failed</span><b class="${failed ? 'fail' : ''}">${failed}</b></div>
    <div class="stat"><span class="muted">Duration</span><b>${Math.round((results.stats?.duration ?? 0) / 1000)}s</b></div>
  </div>

  <p style="margin-top:22px"><a class="button" href="report/index.html">Open full Playwright HTML report</a></p>

  <div class="card">
    <table>
      <thead><tr><th>Test</th><th>File</th><th>Status</th><th>Time</th></tr></thead>
      <tbody>
        ${rows.map((r) => `<tr><td>${esc(r.title)}</td><td class="muted">${esc(r.file)}</td><td class="${r.ok ? 'pass' : 'fail'}">${esc(r.status)}</td><td>${(r.ms / 1000).toFixed(1)}s</td></tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>
</main>
</body>
</html>
`;

rmSync('site', { recursive: true, force: true });
mkdirSync('site', { recursive: true });
writeFileSync('site/index.html', html);
writeFileSync('site/.nojekyll', '');
writeFileSync(
  'site/build-info.json',
  JSON.stringify({ commit: sha, runId, runNumber, runUrl, builtAt, total: rows.length, passed, failed }, null, 2),
);
if (existsSync('playwright-report')) cpSync('playwright-report', 'site/report', { recursive: true });

console.log(`Site built for ${shortSha}: ${passed}/${rows.length} passed`);
