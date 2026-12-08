#!/usr/bin/env node
// Figures IRS failure-to-file and failure-to-pay penalties plus interest on a Form 1040 balance due, with irs-late-engine.js.
// Usage: node calc.js '<json>'   or   echo '<json>' | node calc.js      Add --json for the engine's full result.
// Input: { "year": 2024, "taxShown": 5000, "paidOnTime": 0, "filed": "2025-07-01" or "", "extension": false,
//          "payments": [{ "date": "2025-08-01", "amount": 1000 }], "asOf": "2025-12-03", "taxRequired": 5000, "noPenalties": false }
'use strict';
const path = require('path');
const E = require(path.join(__dirname, 'irs-late-engine.js'));

const usd = x => '$' + Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const YEARS = Object.keys(E.YEARS).map(Number).sort();
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };

function check(inp) {
  const errs = [];
  if (!YEARS.includes(Number(inp.year))) errs.push(`year must be one of ${YEARS.join(', ')} (got ${inp.year})`);
  if (!(Number(inp.taxShown) >= 0) || inp.taxShown === undefined) errs.push('taxShown (total tax on the return) is required, in dollars');
  if (inp.asOf && !E.valid(inp.asOf)) errs.push('asOf must be yyyy-mm-dd');
  if (inp.filed && !E.valid(inp.filed)) errs.push('filed must be yyyy-mm-dd or empty (not filed yet)');
  for (const p of inp.payments || []) if (!E.valid(p.date) || !(Number(p.amount) > 0)) errs.push(`bad payment ${JSON.stringify(p)}: needs date yyyy-mm-dd and amount > 0`);
  return errs;
}

function summary(inp, r) {
  const L = [];
  L.push(`Tax year ${r.year} Form 1040. Due ${r.dates.due}${inp.extension ? `, extended to ${r.dates.ext}` : ''}. Figured as of ${inp.asOf}.`);
  L.push(`Tax shown ${usd(inp.taxShown)}; paid on time ${usd(r.timely)}; unpaid at the due date ${usd(r.balance)}.`);
  L.push(r.notFiled ? `Return not filed as of ${inp.asOf} (${r.daysLateFiling} days past the filing date).`
    : r.daysLateFiling > 0 ? `Filed ${inp.filed}, ${r.daysLateFiling} days late.` : `Filed on time (${inp.filed}).`);
  L.push('');
  let ftfLine = `Failure to file (IRC 6651(a)(1)): ${usd(r.ftfCharged)}`;
  if (r.ftfMonths) ftfLine += ` (${r.ftfMonths} month(s) x 5% of ${usd(r.ftfBase)} = ${usd(r.ftfGross)}, less ${usd(r.reduction)} failure-to-pay overlap = ${usd(r.ftfNet)})`;
  if (r.minApplies && r.minAmount > r.ftfNet) ftfLine += `; the over-60-days minimum of ${usd(r.minAmount)} applies`;
  L.push(ftfLine);
  L.push(`Failure to pay (IRC 6651(a)(2)): ${usd(r.ftpCharged)}` + (r.ftpMonths ? ` (${r.ftpMonths} month(s) at 0.5% of the unpaid tax${r.ftp >= 0.25 * r.balance && r.balance > 0 ? ', capped at 25%' : ''})` : ''));
  L.push(`Interest (IRC 6601, 6621, daily compounding): ${usd(r.interest)}`);
  L.push(`Total penalties and interest: ${usd(r.totalCharges)}`);
  L.push(`Late payments counted: ${usd(r.latePaid)}. Still owed as of ${inp.asOf} (tax + penalties + interest): ${usd(r.stillOwed)}.`);
  const notes = [];
  if (r.harbor) notes.push('Extension safe harbor applied: at least 90% paid by the regular due date and the rest paid with a return filed by the extended date, so no failure-to-pay penalty (Treas. Reg. 301.6651-1(c)(3)).');
  if (r.relief) notes.push('Penalties set to $0 because penalty relief (for example first-time abatement) was assumed; interest still applies.');
  if (r.rateAssumed) notes.push(`The as-of date is past ${E.RATES_KNOWN_THROUGH}, the last quarter with a published rate here; later days use the last known rate (${E.RATES[E.RATES.length - 1][1] * 100}%).`);
  if (r.ignored) notes.push(`${r.ignored} payment(s) dated after the as-of date were left out.`);
  notes.push('Left out: interest on the failure-to-pay penalty (it starts only after an IRS notice goes unpaid 21 days), estimated-tax (Form 2210) penalties, accuracy penalties, and state tax.');
  L.push('', 'Notes:', ...notes.map(n => '- ' + n));
  return L.join('\n');
}

function main(argv, stdin) {
  const json = argv.includes('--json');
  const arg = argv.find(a => a !== '--json');
  const raw = arg !== undefined ? arg : stdin;
  let inp;
  try { inp = JSON.parse(raw); } catch (e) { return { code: 2, out: 'Input must be JSON. Example: {"year":2024,"taxShown":5000,"paidOnTime":0,"filed":"","asOf":"2025-12-03"}' }; }
  inp.asOf = inp.asOf || today();
  inp.paidOnTime = inp.paidOnTime || 0;
  inp.payments = inp.payments || [];
  const errs = check(inp);
  if (errs.length) return { code: 2, out: 'Input problems:\n- ' + errs.join('\n- ') };
  const r = E.compute(inp);
  if (!r.ok) return { code: 2, out: 'Input problem: ' + r.error };
  return { code: 0, out: json ? JSON.stringify(r, null, 2) : summary(inp, r) };
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  const run = stdin => { const { code, out } = main(argv, stdin); console.log(out); process.exitCode = code; };
  if (argv.some(a => a !== '--json')) run('');
  else { let s = ''; process.stdin.on('data', d => { s += d; }).on('end', () => run(s)); }
}
module.exports = { main, summary };
