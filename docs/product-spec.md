# Finance App: product spec

What the app does and what has been decided. It collects the owner's requirements from an earlier planning conversation (with ChatGPT, August 2026) and from Claude sessions. Reference images of every screen exist; they will be added under `docs/reference/` when the owner shares them.

## The idea

A personal finance app built around a **balance horizon**: the balance projected for every day of the next year, from what the person enters (income, expenses, a daily spending allowance, savings and card spending). Each person has their own account and data.

## Main menu

A column of icons on the left of the screen leads to:

1. **Balance horizon**: a year at a glance, every day showing its projected balance, colored by range (see the color rule). Tapping a day lets the person add an entry for it.
2. **Monthly balance**: one month at a time, with headers and sections as in the reference image. Swiping sideways moves between months. Tapping a day opens a panel with that day's entries, where each entry can be edited or deleted, a `+` adds an entry and a filter icon changes an entry's type. Adding an entry opens a window to configure it.
3. **Totals** (dashboard):
   - Four cards, calculated automatically from the entries: **Performance**, **Saved**, **Cost of living** and **Average daily**.
   - Below them, the month's movement summary: total income, expenses, daily spending, savings and card spending.
   - Below that, the summary of the month's daily forecast.
   - Tapping a card opens that category's total for the year and its total per month.
4. **Profile**: the person's name in bold, with **Daily forecast** and **Edit profile**.
   - **Daily forecast**: a list of expected monthly expenses, each editable and deletable, with the monthly total, the number of days in the month and the possible daily spending, which is `monthly total ÷ days in the month`.

## Rules decided so far

- **Daily balance**: `balance = previous day's balance + income − expenses − daily`.
- **Starting balance**: there is no special field. The person enters their current balance as an income entry (or an expense, if it's negative) on the first day.
- **Balance colors**:

  | Balance | Color |
  |---|---|
  | ≥ R$ 2,000 | dark green |
  | R$ 1,000 to < R$ 2,000 | light green |
  | R$ 0 to < R$ 1,000 | yellow |
  | > −R$ 500 to < R$ 0 | light red |
  | ≤ −R$ 500 | dark red |

- **Horizon length**: one year from today for the first version. Entries may be dated later than that; the horizon only limits what is shown. Later versions could offer 6 months, 2 years or a custom range.
- **Recurring installments**: the person gives the day of the month, the amount, and how many times it repeats monthly.
- **Entry types** named so far: income, expense, daily, savings and credit card.
- **Prototype**: the balance logic was first validated in an Excel sheet with months side by side, each month with Day | Income | Expense | Daily | Balance columns, the balance carried over from one month to the next, the color rule, and a summary under each month (totals and the month's lowest balance).

## Open questions

- **First day's previous balance**: proposed as 0, since the starting balance comes in as an entry. Not confirmed yet.
- **How the four Totals cards are calculated** (Performance, Saved, Cost of living, Average daily): the formulas aren't written down; they may be in the reference images.
- **Daily forecast rules**: the owner shared a reference image with rules for it; the reply to it was lost.
- **Several entries on one day**: whether and how they are summed (raised at the end of the planning conversation).
- **How savings and card spending affect the balance.**
- **UI language** of the app: Portuguese, English or both.
- **Brand name**: "Finance App" is a working name. Checked and taken or risky: Runway, Penny, Ledger; Horizon is crowded and has a calendar-based finance app for Mac. Free when checked: Sobra, Grano, Cofrin, Foresee.

## Similar apps (December 2026)

Balance projection already exists in BudgetPlnr (up to a year ahead), Balance Forecasting (day by day), Cashflows Pro, Future Balance, Foreseenly, Kualto, PocketSmith and Quicken Simplifi, and in Brazil iDinheiro (month-end projection only). None found combines a color-coded year view of daily balances, a daily spending allowance subtracted every day, and the four Totals cards, in Portuguese. Those are this app's distinguishing features.
