// node test/test.js — checks the skill: SKILL.md frontmatter, the CLI against cases worked from IRC 6651 and Treas. Reg. 301.6651-1,
// input errors, and that references/rules.md matches the engine's rate and minimum-penalty tables.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const SKILL = path.join(__dirname, '..', 'irs-penalty-interest');
const E = require(path.join(SKILL, 'scripts', 'irs-late-engine.js'));
const { main } = require(path.join(SKILL, 'scripts', 'calc.js'));
let n = 0;
const check = (cond, msg) => { assert(cond, msg); n++; };

// Frontmatter limits for Agent Skills: name <= 64 lowercase letters, digits, hyphens; description <= 1024 characters, no angle brackets.
const md = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
check(fm, 'frontmatter');
const name = fm[1].match(/^name: (.+)$/m)[1], desc = fm[1].match(/^description: (.+)$/m)[1];
check(/^[a-z0-9-]{1,64}$/.test(name) && name === path.basename(SKILL), 'name matches folder');
check(desc.length <= 1024 && !/[<>]/.test(desc), 'description length ' + desc.length);
for (const link of [...md.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]).filter(u => !/^https?:/.test(u)))
  check(fs.existsSync(path.join(SKILL, link)), 'linked file ' + link);

// The engine copy is the tested engine from the web calculator when this repo sits inside the source tree.
const site = path.join(__dirname, '..', '..', 'site', 'assets', 'irs-late-engine.js');
if (fs.existsSync(site)) check(fs.readFileSync(site, 'utf8') === fs.readFileSync(path.join(SKILL, 'scripts', 'irs-late-engine.js'), 'utf8'), 'engine matches site');

const run = (inp, json) => main(json ? [JSON.stringify(inp), '--json'] : [JSON.stringify(inp)], '');
const res = inp => JSON.parse(run(inp, true).out);

// Unfiled, unpaid $5,000 for 2024 as of 2025-12-03: FTF 5 x 5% less 5 x 0.5% = $1,125; FTP 8 months x $25 = $200;
// interest on $6,125 compounded daily for 232 days at 7%.
let r = res({ year: 2024, taxShown: 5000, asOf: '2025-12-03' });
check(r.ftf === 1125 && r.ftp === 200 && r.ftpMonths === 8, 'unfiled 2024');
const grow = (a, d, rate) => a * Math.pow(1 + rate / 365, d) - a;
check(Math.abs(r.interest - grow(6125, 232, 0.07)) < 0.01, 'interest ' + r.interest);
let out = run({ year: 2024, taxShown: 5000, asOf: '2025-12-03' }).out;
check(/Failure to file \(IRC 6651\(a\)\(1\)\): \$1,125\.00/.test(out) && /Failure to pay \(IRC 6651\(a\)\(2\)\): \$200\.00/.test(out), 'summary text');
check(/Still owed as of 2025-12-03 .*\$6,603\.65/.test(out), 'still owed');

// Reg. 301.6651-1(f) Example 1 on the 2024 calendar: FTP $2.50, FTF 4 months of 5% of $300 = $60 less $2 = $58, then the
// over-60-days minimum (lesser of $510 or $300) makes it $300.
r = res({ year: 2024, taxShown: 800, taxRequired: 1000, paidOnTime: 700, filed: '2025-07-20', payments: [{ date: '2025-08-21', amount: 100 }], asOf: '2025-08-21' });
check(r.ftp === 2.5 && r.ftfNet === 58 && r.ftf === 300, 'Reg Example 1');
check(/minimum of \$300\.00 applies/.test(run({ year: 2024, taxShown: 800, taxRequired: 1000, paidOnTime: 700, filed: '2025-07-20', payments: [{ date: '2025-08-21', amount: 100 }], asOf: '2025-08-21' }).out), 'minimum named');

// Extension safe harbor: 95% paid on time, rest with the return in September: interest only.
r = res({ year: 2024, taxShown: 10000, paidOnTime: 9500, extension: true, filed: '2025-09-01', payments: [{ date: '2025-09-01', amount: 500 }], asOf: '2025-09-01' });
check(r.harbor && r.ftf === 0 && r.ftp === 0 && Math.abs(r.interest - grow(500, 139, 0.07)) < 0.01, 'extension harbor');

// Paid a year late, filed on time: FTP 12 x 0.5% = $600, no FTF.
r = res({ year: 2024, taxShown: 10000, filed: '2025-04-10', payments: [{ date: '2026-04-15', amount: 20000 }], asOf: '2026-06-01' });
check(r.ftp === 600 && r.ftf === 0 && r.stillOwed === 0, 'paid a year late');

// 2022: April 18 is on time, but months still count from April 15.
r = res({ year: 2022, taxShown: 1000, filed: '2023-04-18', payments: [{ date: '2023-04-18', amount: 1000 }], asOf: '2023-04-18' });
check(r.ftf === 0 && r.ftp === 0, '2022 moved deadline on time');

// Penalty relief: penalties 0, interest stays. Rate past the known quarters is flagged in the text.
r = res({ year: 2024, taxShown: 5000, asOf: '2025-12-03', noPenalties: true });
check(r.ftfCharged === 0 && r.ftpCharged === 0 && r.interest > 0, 'relief');
check(/last quarter with a published rate/.test(run({ year: 2025, taxShown: 1000, asOf: '2027-06-01' }).out), 'rate assumed note');

// Input errors exit 2 with a message; the engine would otherwise fall back to 2025 for an unknown year.
check(run({ year: 2019, taxShown: 1000 }).code === 2, 'bad year');
check(run({ year: 2024 }).code === 2, 'missing tax');
check(run({ year: 2024, taxShown: 1000, filed: '2025-02-30' }).code === 2, 'bad date');
check(main(['not json'], '').code === 2, 'bad json');

// As a real process: argument and stdin.
const cli = path.join(SKILL, 'scripts', 'calc.js');
check(/\$1,125\.00/.test(execFileSync(process.execPath, [cli, '{"year":2024,"taxShown":5000,"asOf":"2025-12-03"}'], { encoding: 'utf8' })), 'cli argument');
check(/\$1,125\.00/.test(execFileSync(process.execPath, [cli], { input: '{"year":2024,"taxShown":5000,"asOf":"2025-12-03"}', encoding: 'utf8' })), 'cli stdin');

// references/rules.md agrees with the engine: every quarter's rate, the minimum penalties, and the last known quarter.
const rules = fs.readFileSync(path.join(SKILL, 'references', 'rules.md'), 'utf8');
const rows = [...rules.matchAll(/^\| (\d{4}-\d{2}-\d{2})(?: to (\d{4}-\d{2}-\d{2}))? \| (\d+)% \|$/gm)];
let covered = 0;
for (const [, from, to, pct] of rows) {
  for (const [day, rate] of E.RATES) {
    const d = E.ds(day);
    if (d >= from && d <= (to || from)) { check(Math.round(rate * 100) === Number(pct), `rate ${d}`); covered++; }
  }
}
check(covered === E.RATES.length, `rules.md covers all ${E.RATES.length} quarters (${covered})`);
for (const [y, Y] of Object.entries(E.YEARS)) check(new RegExp(`\\| ${y} \\| ${Y.onTime} \\| \\$${Y.min} \\|`).test(rules), 'minimum ' + y);
check(rules.includes(`known through ${E.RATES_KNOWN_THROUGH}`), 'known-through date');

console.log(`${n} checks pass`);
