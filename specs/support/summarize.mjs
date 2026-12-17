// Renders the vitest JSON reporter output into the Gitea Actions job summary
// ($GITHUB_STEP_SUMMARY; act_runner >= 2.0 + Gitea >= 1.27). Outside CI (no
// GITHUB_STEP_SUMMARY set) it prints the markdown to stdout, so it is usable
// locally too: npx vitest run --reporter=json --outputFile=test-results.json
// && node specs/support/summarize.mjs test-results.json
import { readFileSync, existsSync, appendFileSync } from 'fs';

const file = process.argv[2] || 'test-results.json';
const target = process.env.GITHUB_STEP_SUMMARY;

const basename = (p) => p.split('/').slice(-2).join('/');
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

let md;
if (!existsSync(file)) {
  md = '## Unit tests\n\n_no test results — `' + file + '` not produced (install/build failed before tests?)_\n';
} else {
  const run = JSON.parse(readFileSync(file, 'utf8'));
  const files = run.testResults || [];
  const failures = [];
  let total = 0;
  let passed = 0;
  let failed = 0;
  let skipped = 0;

  const rows = files.map((f) => {
    const a = f.assertionResults || [];
    const p = a.filter((x) => x.status === 'passed').length;
    const fl = a.filter((x) => x.status === 'failed');
    const sk = a.length - p - fl.length;
    total += a.length;
    passed += p;
    failed += fl.length;
    skipped += sk;
    fl.forEach((x) =>
      failures.push({
        file: basename(f.name),
        title: x.fullName || x.title,
        message: (x.failureMessages || []).join('\n\n'),
      })
    );
    const dur = f.startTime && f.endTime ? ((f.endTime - f.startTime) / 1000).toFixed(1) + 's' : '—';
    return `| \`${cell(basename(f.name))}\` | ${p} | ${fl.length} | ${sk} | ${dur} |`;
  });

  const icon = failed ? ':x: failed' : run.success === false ? ':x: failed' : ':white_check_mark: passed';
  const head = run.duration ? ` in ${(run.duration / 1000).toFixed(1)}s` : '';
  md =
    `## Unit tests (vitest)\n\n` +
    `**${icon}** — ${passed}/${total} passed` +
    (failed ? `, ${failed} failed` : '') +
    (skipped ? `, ${skipped} skipped` : '') +
    `${head} · ${files.length} file(s)\n\n` +
    `| File | ✅ | ❌ | ⏭ | Time |\n|---|--:|--:|--:|--:|\n` +
    rows.join('\n') +
    '\n';

  if (failures.length) {
    md += '\n<details>\n<summary>Failure details</summary>\n\n';
    for (const fl of failures) {
      const msg = fl.message.split('\n').slice(0, 25).join('\n');
      md += `- **${cell(fl.file)}** — ${cell(fl.title)}\n\n` + '```\n' + msg + '\n```\n\n';
    }
    md += '</details>\n';
  }
}

if (target) {
  appendFileSync(target, md);
} else {
  console.log(md);
}
