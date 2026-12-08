# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Finance App (working name; the owner will pick a brand name later, so the display name in `app.json` is temporary): an Expo app (iOS, Android, web from one codebase) that projects a person's balance day by day, up to a year ahead, from their income, expenses, daily spending allowance and savings. Each person has their own account (login). The product requirements and the decisions made so far are in [docs/product-spec.md](docs/product-spec.md); read it before planning a feature.

Status: the **local prototype** (no login, data on the device) is done and approved on the iPhone. Next: required email + password login and sync to a Supabase project of its own; everything syncs, settings included (decided 2026-12-08). The schema is in `supabase/migrations/`. Confirm email is off in Supabase by the owner's decision, so creating an account signs in at once. `supabase/config.jsonc` mirrors the remote project: run `npx supabase config diff` before any `config push`. The screen design and the architecture below were agreed with the owner on 2026-12-08; the design direction is recorded in the spec ("Design direction").

## Architecture (agreed)

- **Storage**: local-first, like the Habit Tracker: small module-level stores persisted to `localStorage`, which `expo-sqlite/localStorage/install` provides on iOS and Android. Every record has a UUID `id` and an `updatedAt`, so a Supabase sync outbox can be added later without a migration.
- **Data**: an entry has a `type` (income, expense, daily, savings, card), a positive `amount` in integer cents (the type sets the sign), a description, a `date` (`YYYY-MM-DD`), tags and an optional `seriesId` for monthly repeats. The starting balance is not stored: it is the earliest entry. Expected expenses (the Daily cost list) and settings (currency, the four range limits, appearance, a savings goal per year) are their own stores.
- **Sync** (`src/sync/`): each synced kind of record is described once in `collections.ts` (table, key, row mapping, how a deletion uploads). `outbox.ts` diffs the stores to find changed keys, `push.ts` upserts them (deletions are soft, via `deleted_at`), `pull.ts` downloads rows changed since a per-table cursor and skips keys still in the outbox. Signing in to an account the device hasn't synced with clears the device first, so a new account starts empty (owner's decision); signing out clears it too (the data stays in the account).
- **Repeating entries**: a monthly repeat creates one entry per month sharing a `seriesId`. Editing or deleting one asks "only this one" or "this and the following ones".
- **Logic**: the balance, the daily cost, the Totals cards and money formatting are pure functions in `src/lib/`, covered by unit tests checked against the reference numbers. Screens never compute these themselves.
- **Routes**: four tabs (Forecast, Balances, Totals, Menu) with a center + button; the day panel and the add/edit entry form are sheets; the Menu pushes its own screens; a Totals card opens its year view.

Product rules:

- **No fixed screen limit.** Unlike the owner's other apps, use as many screens as the app needs to look good and work well. Still suggest folding a view into an existing screen (a sheet or modal) when that makes the app simpler to use; the owner decides.
- **Functionality from a reference app, identity of its own.** The owner used a paid app with a similar balance horizon. Reuse ideas and flows, never its name, logo or exact visual design.
- **Real financial data stays out of the repo.** Use sample values in code, seeds and screenshots.

Code, comments, commit messages and the app's UI copy are all in English. The currency is the person's choice (BRL, USD, EUR and others): never hardcode a currency symbol or format; format amounts from the chosen currency. The reference screens are Brazilian, in BRL.

The project tracks the Expo SDK that the App Store build of Expo Go runs, currently **SDK 58**. Expo Go on iOS only runs the latest SDK, so when it moves on, the project must be upgraded too. Use the v58 docs (`https://docs.expo.dev/versions/v58.0.0/`).

## Commands

Verify changes with:

```bash
npm test           # unit tests for src/lib (Jest, jest-expo preset)
npx tsc --noEmit   # typecheck
npx expo lint      # lint
npx expo-doctor    # dependency/config checks
npx expo export    # confirms iOS, Android and web all bundle
```

The web build is hosted on EAS Hosting at https://finance-forecast.expo.app (project `@jfmattos/finance-forecast`); the owner uses it from the iPhone home screen (Safari → Add to Home Screen), so it works with the Mac off. To publish a new version:

```bash
rm -rf dist && npx expo export --platform web
npx eas-cli@latest deploy --prod
```

`public/` holds the custom `index.html` (iOS home-screen meta tags), `manifest.json` and the home-screen icons (still the template icon until the app gets its own). `deploy --prod` sometimes leaves the production URL on the previous version (or 404 on a first deploy): check it with `curl`, and if it is stale promote the new deployment with `eas deploy:alias --prod --id <deployment id>` (the id is the part after `--` in the deployment URL).

After adding or renaming a route, start `npx expo start` once before running `tsc`: typed routes are generated into `.expo/types/router.d.ts` by the dev server.

The template's starter screens were moved to `example/` (gitignored, excluded from `tsconfig.json`); the `reset-project` script is gone.

## Environment

- Node is installed via nvm. In a non-interactive shell, prefix commands with `PATH=~/.nvm/versions/node/v24.22.0/bin:$PATH`.
- The Mac has no Xcode, so there is no iOS simulator. Test on the web (`http://localhost:8081`) or on an iPhone via Expo Go (`npx expo start --lan`, then scan the QR code). Run commands from this folder, not the home folder.
- The target runtime is **Expo Go on iPhone**. The owner has no Apple Developer account, so there are no iOS development builds, TestFlight or App Store builds. Only use libraries that Expo Go already includes, and nothing that needs a development build or a custom native config plugin.
- Headless Chrome (`/Applications/Google Chrome.app`) can drive the web build over the DevTools protocol for end-to-end checks.

## Lessons carried over from the owner's Habit Tracker

The owner built `~/projeto-claude/habit-tracker` with the same stack; its CLAUDE.md and `src/sync/` are a working reference for these patterns.

- **Web**: `web.output` is `"single"` (SPA). Server output caused hydration mismatches between light and dark themes. Use `@/hooks/use-color-scheme`, not React Native's `useColorScheme`.
- **Local-first**: screens read and write local stores and never wait for the network; a sync layer uploads an outbox and downloads changes in the background.
- **Supabase**: change the database only through migrations (`npx supabase migration new`, then `db push --remote --dry-run` before `db push --remote`; CLI v3 targets a local Docker stack by default and there is no Docker here). Enable RLS on every table, grant nothing to `anon`, and generate types with `npx supabase gen types typescript --remote`. Run `npx supabase config diff` before any `config push`. On the free plan the built-in email sender can't use custom templates.
- **Icons**: `SymbolView` takes SF Symbol names for iOS and Material Symbol names for Android/web, e.g. `{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }`.
