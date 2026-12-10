# IRS penalty and interest: a Claude skill

An [Agent Skill](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview) that figures what the IRS adds to a late or
unpaid federal income tax return (Form 1040, tax years 2021-2025):

- **Failure-to-file penalty** (IRC 6651(a)(1)): 5% a month up to 25%, less the failure-to-pay overlap, and the over-60-days minimum ($525 for 2025 returns).
- **Failure-to-pay penalty** (IRC 6651(a)(2)): 0.5% a month up to 25%, with partial payments lowering later months and the Form 4868 90% safe harbor.
- **Interest** (IRC 6601, 6621): compounded daily at each quarter's published IRS rate, through the first quarter of 2027.

Months are counted the way Treas. Reg. 301.6651-1(b) says (from the 15th, even when the deadline moved to a Monday), and the result
says which rule drove it. The math runs in a small zero-dependency Node.js script, so Claude reports computed numbers instead of estimating them.

Why not just ask Claude? A rough answer usually multiplies by a single annual rate. The real figure depends on the quarter-by-quarter rate,
daily compounding, the penalty overlap, and the month-counting rule, and getting any of them wrong shifts the answer.

## Install

**Claude Code:** copy the `irs-penalty-interest` folder into `~/.claude/skills/` (all projects) or `.claude/skills/` in a project.

```bash
git clone https://github.com/Jesse-py/irs-penalty-interest-skill
cp -r irs-penalty-interest-skill/irs-penalty-interest ~/.claude/skills/
```

**Claude apps (claude.ai, desktop):** zip the `irs-penalty-interest` folder and upload it under Settings > Capabilities > Skills
(needs code execution turned on).

Then ask something like: *"I owed $5,000 on my 2024 return, never filed it, and haven't paid. What do I owe the IRS today?"*

## Run it without Claude

```bash
node irs-penalty-interest/scripts/calc.js '{"year":2024,"taxShown":5000,"paidOnTime":0,"filed":"","asOf":"2025-12-03"}'
```

```
Failure to file (IRC 6651(a)(1)): $1,125.00 (5 month(s) x 5% of $5,000.00 = $1,250.00, less $125.00 failure-to-pay overlap = $1,125.00)
Failure to pay (IRC 6651(a)(2)): $200.00 (8 month(s) at 0.5% of the unpaid tax)
Interest (IRC 6601, 6621, daily compounding): $278.65
Total penalties and interest: $1,603.65
```

All inputs are listed in [SKILL.md](irs-penalty-interest/SKILL.md); rules, sources and the rate table are in
[references/rules.md](irs-penalty-interest/references/rules.md). Tests: `node test/test.js` (worked cases from IRC 6651, the Treasury
regulation's own example, and checks that the rate table matches the code).

## Not covered

Estimated-tax (Form 2210) penalties, accuracy and fraud penalties, interest on the failure-to-pay penalty after an IRS notice,
business returns, and state tax. This is an estimate, not tax advice; the IRS notice is the final figure.

## Same calculator elsewhere

- Web, with a printable breakdown: [IRS penalty and interest calculator](https://simpletoolshop.com/simple-money-sheets/irs-penalty-and-interest-calculator/)
- Microsoft Edge add-on for tax preparers: [IRS Penalty & Interest](https://microsoftedge.microsoft.com/addons/detail/anldhoneiomjpgbiieceialaefehabph)
- WordPress plugin for tax preparer websites: [LateTally Federal Tax Penalty Calculator](https://wordpress.org/plugins/latetally-federal-tax-penalty-calculator/)
- How it's built and tested (interest math, skill layout, the docs-vs-code test): [write-up on dev.to](https://dev.to/jessepy/dont-let-the-model-do-the-math-packaging-a-tested-irs-penalty-calculator-as-a-claude-skill-6d4)
- Want a calculator like this on your firm's website, with your branding? [Custom calculator, $90](https://jamccormick.gumroad.com/l/custom-website-calculator)

Rates are updated when the IRS announces each quarter. Not affiliated with the IRS. MIT license.
