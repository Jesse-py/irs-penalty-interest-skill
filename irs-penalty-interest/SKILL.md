---
name: irs-penalty-interest
description: Figures IRS failure-to-file and failure-to-pay penalties and daily-compounded interest on a late or unpaid US federal income tax (Form 1040) balance, for tax years 2021-2025, using the IRS's published quarterly rates, the month-counting rule in Treas. Reg. 301.6651-1, the 5%/0.5% overlap, the 25% caps, the over-60-days minimum, the extension safe harbor, and partial payments. Use when someone asks how much they owe for filing or paying their federal return late, checks an IRS notice (CP14, CP501 and similar), or plans when to file and pay a past-due return.
---

# IRS late-filing and late-payment penalty and interest

Run the bundled, tested script instead of doing the math by hand. The rules are fiddly: months count from the 15th even when
the deadline moved to a Monday, the two penalties overlap, the minimum penalty depends on the return's due date, interest
compounds daily at a rate that changes each quarter, and every payment lowers the base from the next month.

## 1. Collect the inputs

Ask only for what you don't already have:

| Field | Meaning |
|---|---|
| `year` | Tax year of the return, 2021-2025 (the 2025 return was due 2026-04-15). |
| `taxShown` | Total tax on the return (Form 1040 line 24), in dollars. |
| `paidOnTime` | Everything paid or credited by the regular due date: withholding, estimated payments, extension payment, refundable credits. |
| `filed` | Date the return was filed (`yyyy-mm-dd`), or `""` if it hasn't been filed yet. |
| `extension` | `true` if Form 4868 was filed on time. An extension delays the filing deadline, not the payment deadline. |
| `payments` | Payments after the due date: `[{"date": "yyyy-mm-dd", "amount": 1000}]`. |
| `asOf` | Date to figure the balance through. Defaults to today. |
| `taxRequired` | Optional: the tax that should have been shown if it differs from `taxShown` (the failure-to-file base). |
| `noPenalties` | Optional: `true` to see the result if the IRS removes the penalties (first-time abatement, reasonable cause). Interest stays. |

## 2. Run the calculator

```bash
node scripts/calc.js '{"year":2024,"taxShown":5000,"paidOnTime":0,"filed":"","asOf":"2025-12-03"}'
```

The script needs Node.js 14 or newer and no packages. It prints a plain-English breakdown. Add `--json` for every field, including the
month-by-month table (`months`). Input errors exit with code 2 and say what to fix.

## 3. Explain the result

- Give the three numbers (failure to file, failure to pay, interest), the total, and what is still owed as of the date.
- Say which rule drove the result when it matters: the minimum penalty for returns over 60 days late, the 25% caps, or the extension safe harbor.
- If the return isn't filed yet, run it twice (file now vs. later) to show what each extra month costs. Filing stops the 5% a month
  even when the tax can't be paid yet.
- Mention penalty relief when it may apply: first-time abatement if the person had no penalties (other than an estimated-tax penalty) in the prior 3 years and has filed all
  required returns and paid or set up a plan for the tax due; reasonable cause otherwise. Run once with `"noPenalties": true` to show the difference.
- Compare with an IRS notice only as of the notice date. The IRS also charges interest on the failure-to-pay penalty after a notice goes unpaid
  21 days, which this script leaves out, so later IRS totals can be a little higher.

## Limits (say so when relevant)

- Individual Form 1040 only; years 2021-2025. Quarterly rates are loaded through the quarter in `references/rules.md`; later dates reuse the last known rate and the script says so.
- Not covered: the estimated-tax penalty (Form 2210), accuracy-related penalties, fraud penalties, the 1% failure-to-pay rate after a notice of intent to levy, business returns, and state tax.
- This is an estimate, not tax advice. The IRS's notice is the final figure.

Rules, sources and the rate table: [references/rules.md](references/rules.md). Web version with a printable breakdown:
https://simpletoolshop.com/simple-money-sheets/irs-penalty-and-interest-calculator/
