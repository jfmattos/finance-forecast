# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Finance App (working name; the owner will pick a brand name later, so the display name in `app.json` is temporary): an Expo app (iOS, Android, web from one codebase) that projects a person's balance day by day, up to a year ahead, from their income, expenses, daily spending allowance and savings. Each person has their own account (login). The product requirements and the decisions made so far are in [docs/product-spec.md](docs/product-spec.md); read it before planning a feature.

Status: planning. The project is the untouched Expo template plus config; the owner will share reference images of every screen, and the architecture comes after them. Don't build screens before the architecture is agreed.

Product rules:

- **No fixed screen limit.** Unlike the owner's other apps, use as many screens as the app needs to look good and work well. Still suggest folding a view into an existing screen (a sheet or modal) when that makes the app simpler to use; the owner decides.
- **Functionality from a reference app, identity of its own.** The owner used a paid app with a similar balance horizon. Reuse ideas and flows, never its name, logo or exact visual design.
- **Real financial data stays out of the repo.** Use sample values in code, seeds and screenshots.

Code, comments and commit messages are in English. The language of the app's UI copy is not decided yet (the owner and the reference screens are Brazilian; money is BRL): ask before writing user-facing text.

The project tracks the Expo SDK that the App Store build of Expo Go runs, currently **SDK 58**. Expo Go on iOS only runs the latest SDK, so when it moves on, the project must be upgraded too. Use the v58 docs (`https://docs.expo.dev/versions/v58.0.0/`).

## Commands

There is no test suite yet. Verify changes with:

```bash
npx tsc --noEmit   # typecheck
npx expo lint      # lint
npx expo-doctor    # dependency/config checks
npx expo export    # confirms iOS, Android and web all bundle
```

After adding or renaming a route, start `npx expo start` once before running `tsc`: typed routes are generated into `.expo/types/router.d.ts` by the dev server.

`npm run reset-project` is the template's script that moves the starter screens into `app-example/`. Ask before running it.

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
