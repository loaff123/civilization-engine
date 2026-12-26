# Four histories · empirical and accounting review

All numbers below come from deterministic simulations. They are conditional on the population, rationing rules, fixed prices, and interventions in [MODEL.md](MODEL.md). No real-world policy inference. H0 was chosen by identifier before observing outcomes. The initial 20-household run checked every event and independently replayed the full common journal plus four suffixes. There are 23 tests. Negative tests include a duplicate transaction ID, an unbalanced cash leg, a changed declared amount despite balanced postings, and a corrupted snapshot.

## Full comparison

500 households, 10 firms, 24 shared months then 240 months for each policy. Ten paired seeds 541–550. Each scenario starts at the same per-seed snapshot. Audit enabled throughout. 25,941,615 post-branch transactions across 40 branches. Seed 541 was computed in the pilot and reused by digest in the first aggregate. A fresh run uses no resume flag. See paired.csv and distribution.json for every seed, ranges, medians and paired differences. The figures here are means of equally weighted runs. Machine environment was Linux x86-64 on CPU with 9 visible cores, 10,206,448 KiB RAM visible and cgroup limit unavailable. Initial 500-household pilot took 9.14 s including sensitivity and shutdown controls. Resumed campaign took 51.10 s including recomputing controls. Final cash or net worth is a stock in cents. Output is the physical sum of finished consumer goods, excluding construction and changes in asset values.

| World | Output | Monthly unemployment | Final dwellings | Final firms | H0 final net worth |
|---|---:|---:|---:|---:|---:|
| Baseline | 808631.1 | 25.13% | 460 | 0 | 61820.5 |
| Rate | 525302.1 | 51.36% | 460 | 0 | 87849.0 |
| Homes | 808631.1 | 25.13% | 540 | 0 | 59475.4 |
| Productivity | 957962.5 | 27.42% | 460 | 10 | 4519.4 |

## Counterexamples

- In the 20-household demonstration, increasing the loan rate has no effect on the first twelve monthly journals. The first different posting is in month 44. This falsified the initial test expecting immediate divergence. Both the exact equality and the later difference are regression checks.
- All firms exit in three branches by month 264. The base wage is 1600 cents while nine units at 165 yield only 1485 cents. A worker costs 115 cents more than even full-price sales of that output. At productivity 11 that margin becomes +215 cents. The model has neither entry nor price adaptation. tests/collapse.mjs checks each firm using cash plus inventory at 165 less debt, independent of inventory cost of 100. For seed 541 it reconciled 9600 firm-months and 16 snapshots. Measured seed 541 base operating margin was −9,852,740 cents before interest. Results are consistent with the fixed loss mechanism. An extra shutdown case forces zero labor and output. Seed 541 rate sensitivity uses 2%, 3% and 4% per month. See full.json.
- H0 can finish richer in cash after production fails because it can receive benefits but cannot spend on missing goods. No welfare interpretation is justified. Production gains need not mean higher employment. Firm service order is fixed, so firm-specific default risk is order sensitive. Changes in housing ownership and vacancy affect rents but need not alter aggregate output under quantity rationing.
- The first pilot overallocated firm cash and stock as population rose. A second corrected cash only. Both checks are retained as setup limitations. Final v3 normalizes both quantities by market size before the full study. The original setups are retained in the recovery archive.

## Source and test boundaries

The ledger fully specifies changes and an independent audit decodes signed legs without importing the engine. All assets and debts other than equity are constrained to be nonnegative. Bank equity may go negative, with no implicit bailout. The audit first validates each event, then compares every balance at month end. Account reconciliation detects accounting faults. It cannot establish realism. A saved checkpoint includes the mirror state. Replay from month zero on the small case independently tests the opening balances. The full study intentionally aggregates. trace.mjs reconstructs a chosen month from a prior checkpoint. No scale claim beyond the runs reported. Browser testing covers keyboard operation, narrow and desktop viewports, saved data content and accessible control names. Physical phones, external screen readers and OS save dialogs are untested.
