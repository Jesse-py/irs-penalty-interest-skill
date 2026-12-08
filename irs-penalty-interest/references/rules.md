# Rules the script follows, with sources

## Failure to file: IRC 6651(a)(1)
- 5% of the net amount due for each month or part of a month the return is late, up to 5 months (25%).
- The net amount is the tax required to be shown less tax paid on time and credits (IRC 6651(b)(1)).
- For any month both penalties apply, the failure-to-file penalty is reduced by the failure-to-pay penalty (IRC 6651(c)(1)),
  so the usual combined rate is 5% a month.
- Return more than 60 days late (counting extensions): the penalty is at least the smaller of a fixed minimum or 100% of the unpaid tax.
  Minimum by the return's due date (IRS, [Failure to file penalty](https://www.irs.gov/payments/failure-to-file-penalty)):

| Tax year | Return due | Minimum |
|---|---|---|
| 2021 | 2022-04-18 | $435 |
| 2022 | 2023-04-18 | $450 |
| 2023 | 2024-04-15 | $485 |
| 2024 | 2025-04-15 | $510 |
| 2025 | 2026-04-15 | $525 |

## Failure to pay: IRC 6651(a)(2)
- 0.5% of the unpaid tax shown on the return for each month or part of a month, up to 50 months (25%), counted from the regular due
  date even with an extension. IRS: [Failure to pay penalty](https://www.irs.gov/payments/failure-to-pay-penalty).
- A payment lowers the base for each month that begins on or after the payment date (Treas. Reg. 301.6651-1(d)(2)).
- Extension safe harbor: with a valid Form 4868, no failure-to-pay penalty for the extension period if at least 90% of the tax shown was
  paid by the regular due date and the rest is paid with a return filed by the extended date (Treas. Reg. 301.6651-1(c)(3)).

## Counting months: Treas. Reg. 301.6651-1(b)
A month ends on the same-numbered day of the next month (the last day of a shorter month when that day doesn't exist). Months count from
the statutory due date (April 15, or October 15 with an extension) even in years when the deadline moved to the next business day
(2022: April 18; 2023: April 18 and October 16). Filing or paying by that moved deadline still counts as on time. One day late is a full month.

## Interest: IRC 6601, 6621, 6622
- Underpayment rate (federal short-term rate + 3 points), set each quarter, compounded daily, from the original due date until paid.
- Runs on unpaid tax, on interest already accrued, and on the failure-to-file penalty from the filing due date including extensions
  (IRC 6601(e)(2)(B)). Interest on the failure-to-pay penalty starts only after an IRS notice goes unpaid 21 days (IRC 6601(e)(2)(A)), so the script leaves it out.
- Payments go to tax first, then penalties, then interest (the order the script uses for the running balance).
- IRS: [Interest](https://www.irs.gov/payments/interest), [Quarterly interest rates](https://www.irs.gov/payments/quarterly-interest-rates),
  [IR-2026-144](https://www.irs.gov/newsroom/interest-rates-increase-for-the-first-quarter-of-2027) (Q1 2027).

| Quarter starting | Individual underpayment rate |
|---|---|
| 2021-01-01 to 2022-01-01 | 3% |
| 2022-04-01 | 4% |
| 2022-07-01 | 5% |
| 2022-10-01 | 6% |
| 2023-01-01 to 2023-07-01 | 7% |
| 2023-10-01 to 2024-10-01 | 8% |
| 2025-01-01 to 2026-01-01 | 7% |
| 2026-04-01 | 6% |
| 2026-07-01 to 2026-10-01 | 7% |
| 2027-01-01 | 8% |

Rates are known through 2027-03-31. After that the script reuses the last rate and flags it (`rateAssumed`).

## Penalty relief
First-time abatement and reasonable cause remove penalties, not interest on tax (interest on a removed penalty goes too).
IRS: [Administrative penalty relief](https://www.irs.gov/payments/administrative-penalty-relief).
