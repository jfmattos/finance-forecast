# Finance App: product spec

What the app does and what has been decided. It collects the owner's requirements from an earlier planning conversation (with ChatGPT, August 2026) and from Claude sessions. Reference screenshots are in `docs/reference/`, kept on the owner's machine only (git ignores the folder): images 01–19 and 23 are the reference app; 20–22 are an old test prototype, kept only for the record: ignore its look and code, the app's visual identity starts from scratch. They show sample data and another product's brand: use them for flows and formulas, never copy their name, logo or exact look.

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
   - **Daily forecast**: a list of expected monthly expenses, each editable and deletable, with the monthly total and the possible daily spending (see the daily forecast rule).

## Rules decided so far

- **Daily balance**: `balance = previous day's balance + income − expenses − daily − savings − card`. Card spending is subtracted on the date it's entered.
- **Savings leave the balance**: a savings entry is money the person sets aside (e.g. ending the month with R$ 5.000 and moving R$ 3.000 to savings), so it is subtracted like an expense. It is still its own type, because the Saved card measures it: `savings ÷ income`.
- **Starting balance**: the current balance of the person's bank account, the starting point of the projection. There is no separate field or onboarding step: the person adds it like any entry, as the first entry of its day (an income, or an expense if the balance is negative). The app marks it automatically: while the person has no starting-balance entry, the next entry they add becomes it, so a brand-new account's first entry is the starting balance, and deleting it lets the next one take its place. The entry shows a "starting balance" label; the person never picks it. It moves the daily balance from that date on and shows in that day's entries and in the income column of the Balances table, as in the reference app (August's income column totals R$ 5.932,84 there, R$ 932,84 of it the starting balance). It is **not income** for the stats: the four Totals cards and the yearly totals behind them leave it out (August's income there is R$ 7.800), while the month's movement list under the cards includes it (R$ 8.732,84). Days before it have a balance of 0. With no entries yet, the projection starts today at 0, so the daily cost already comes off from today, and Forecast and Balances show a hint to add the starting balance (owner's decision, 2026-12-08).
- **Several entries on one day**: they are summed. A day's income is the sum of its income entries, and likewise for every other type.
- **Daily forecast**: `monthly forecast total ÷ number of days in that month`, so it changes from month to month (R$ 1.650 is R$ 53,23 a day in a 31-day month and R$ 58,93 in February). The reference app divides by a fixed 30; this app always uses the month's real length. Each month's forecast must still add up to the monthly total, so spread the leftover cents over the days. The forecast is subtracted on **today and every later day**; once a day has passed (at midnight) it counts only the daily entries actually made. The reference app starts it tomorrow; the owner chose to include today on 2026-12-08. A day's daily entries replace its estimate: as soon as one is made that day, the day counts only what was really spent (e.g. R$ 30 + R$ 50 + R$ 20 against a R$ 109 estimate: the day costs R$ 100), owner's decision, 2026-12-08. In a day's entry list, the forecast shows as a special item explaining this, which opens the forecast editor. A daily entry dated in the future is out of scope for now.
- **Totals cards** (the month's figures; *income* leaves out the starting balance; *daily* is real daily entries; *forecast* is the daily forecast still ahead in the month). All four check out against the reference images:

  | Card | Formula | Caption |
  |---|---|---|
  | Performance | income − expenses − daily − savings − card − forecast | "money left over" when positive |
  | Saved | savings ÷ income, as a % | "nothing saved" at 0 |
  | Cost of living | expenses + daily + card + forecast | "within income" when ≤ income |
  | Average daily | daily ÷ days elapsed in the month, with the daily forecast shown below for comparison | |

  Tapping a card opens its year view: the year total, then every month with its value (Saved shows a progress bar of savings against income). When a formula is unclear, ask the owner and work it out together; don't guess.
- **UI language**: English.
- **Currency**: each person picks the currency they use (Brazilian real, US dollar, euro and others) and every amount is shown in it. The reference screens use BRL.
- **Settings**: the person picks their currency there, and in **Balance range** the thresholds of the five ranges, with a "Reset to defaults" option. The five colors are fixed.
- **Balance colors** (the default thresholds; the person can change them in Settings, which matters most for other currencies):

  | Balance | Color |
  |---|---|
  | ≥ R$ 2,000 | dark green |
  | R$ 1,000 to < R$ 2,000 | light green |
  | R$ 0 to < R$ 1,000 | yellow |
  | > −R$ 500 to < R$ 0 | light red |
  | ≤ −R$ 500 | dark red |

- **Horizon length**: one year from today for the first version. Entries may be dated later than that; the horizon only limits what is shown. Later versions could offer 6 months, 2 years or a custom range.
- **Recurring entries**: the add form has "doesn't repeat" / "repeats every month", and for monthly ones the number of repetitions (− / + stepper). Recurring entries show a ↻ mark.
- **Entry form**: amount, type, description, date, repeat, tags; the confirm button takes the type's color. Deleting asks for confirmation ("can't be undone"). The amount is always typed as a positive number; the type sets the sign. Income adds to the balance, while expense, daily, savings and credit card subtract. The form shows the signed result under the amount.
- **Appearance**: in the Menu, the person picks Light, Dark or Auto (follows the phone's setting; the default).
- **Savings goal**: in the Menu, a Savings section where the person sets a savings goal for the year. It shows how much was saved that year (the sum of savings entries), the share of the goal reached, what is left and how much is needed per remaining month, then the total saved in each month.
- **Entries** (Menu → Entries, chosen on 2026-12-08 from three proposals): every entry, grouped by day, newest first, with a search on the description (ignoring case and accents) and three filters: tags (pick several, matching **any** of them or **all** of them), type (several) and period (one month, the current one by default, or all time). A card on top shows how many entries match, their signed total and the total of each type. An entry with two picked tags counts once. Tapping an entry opens it for editing. The Daily cost estimate is not an entry and isn't listed.
- **Entry types** named so far: income, expense, daily, savings and credit card.
- **Prototype**: the balance logic was first validated in an Excel sheet with months side by side, each month with Day | Income | Expense | Daily | Balance columns, the balance carried over from one month to the next, the color rule, and a summary under each month (totals and the month's lowest balance).

## Build plan

1. **Local prototype first**: no login and no server; data lives on the device, so the owner can test every feature on the iPhone.
2. Accounts (login) and sync come after the prototype. The owner tested the prototype on the iPhone and approved it on 2026-12-08. Decided then:
   - **Backend**: a Supabase project of its own, separate from the Habit Tracker's.
   - **Login**: required, with email and password, like the Habit Tracker.
   - **What syncs**: everything: entries, the Daily cost list, tags, savings goals and all settings, Appearance included.

Before the prototype, the owner reviews layout and design proposals for the screens.

## Design direction

Chosen on 2026-12-08 from three proposals (A, B, C):

- **UI names**: the horizon screen is called **Forecast** in the app, the daily forecast is called **Daily cost**, the card type is called **Credit card**, the "average daily" Totals card is called **Daily average**, and the balance color settings are called **Balance range**, and the "cost of living" Totals card is called **Monthly costs**. This spec keeps the older terms (horizon, daily forecast, card) in its rules.
- **Layout from C**: Forecast is a month-by-month calendar, each day cell tinted by its balance. Balances is a week strip plus a day card with its entries and a "coming up" list. Totals has 2×2 white cards, each with an icon in a soft type color; only Performance has a colored background, red when negative and green when positive. Below them is a movements list (one row per type, from direction B). A bottom tab bar holds Forecast, Balances, a center + button, Totals and Menu.
- **Colors from A**: cool grays, a teal accent (#0F7B6C), and type colors: income teal, expense orange #C2410C, card blue #2563EB, daily violet #7C3AED, savings olive #4D7C0F. The balance tints are background/text pairs: ≥2000 #BFE5CC/#0B4426, 1000–2000 #E3F4E8/#1D5A35, 0–1000 #FFF1BF/#5E4500, −500–0 #FCE3E3/#8A1F1F, ≤−500 #F3B4B4/#5C0E0E.
- No color legend on the main screens; it can live in Settings or behind a "?" icon.
- Direction B (the summary-first horizon) was rejected.
- **Font**: the phone's system font (SF Pro on iPhone). Manrope, used in the design proposals, was tried in the app and rejected by the owner on 2026-12-08: the system font looked better.

## Open questions

- **Brand name**: "Finance App" is a working name. Checked and taken or risky: Runway, Penny, Ledger; Horizon is crowded and has a calendar-based finance app for Mac. Free when checked: Sobra, Grano, Cofrin, Foresee.

## Similar apps (December 2026)

Balance projection already exists in BudgetPlnr (up to a year ahead), Balance Forecasting (day by day), Cashflows Pro, Future Balance, Foreseenly, Kualto, PocketSmith and Quicken Simplifi, and in Brazil iDinheiro (month-end projection only). None found combines a color-coded year view of daily balances, a daily spending allowance subtracted every day, and the four Totals cards, with the currency of the person's choice. Those are this app's distinguishing features.
