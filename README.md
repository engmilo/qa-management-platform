# QA Management Platform

A full-stack test management platform for planning, designing, executing, and tracking software quality, from requirements through test cases, runs, defects, traceability, and reports.

**[Try live sandbox demo](https://qa-management-platform.vercel.app)** · [Privacy Policy](https://qa-management-platform.vercel.app/privacy) · [Terms](https://qa-management-platform.vercel.app/terms)

No account needed for the demo. Each visitor gets a private sandbox workspace cloned from seeded data, with real create, edit, and delete. Sandboxes expire after 24 hours and can be reset from the header.

![QA Management Platform dashboard](docs/screenshots/dashboard.png)

## What it demonstrates

- **End-to-end QA workflow:** projects and milestones, requirements, test plans, suites and cases, test runs and results, defects, traceability, and reports.
- **Role-based workspaces:** owner, admin, member, and viewer roles, with read-only access enforced in both the UI and API routes.
- **Production concerns:** Supabase Auth and PostgreSQL with Row Level Security, two-factor authentication, audit log, rate limiting, Sentry error tracking, health checks, and encrypted database backups.
- **Localized product UI:** English and Finnish, dark and light themes, responsive layouts for desktop and mobile.
- **Modern full-stack TypeScript:** Next.js 16 App Router, React 19, Tailwind CSS, Supabase, Zod, Vitest, and Playwright.

Built end to end as a production-deployed portfolio project.

## Screenshots

| **Test execution** | **Traceability** |
| --- | --- |
| ![Test run execution](docs/screenshots/test-run.png) | ![Traceability matrix](docs/screenshots/traceability.png) |
| **Reports** | **Landing page** |
| ![Quality reports](docs/screenshots/reports.png) | ![Landing page](docs/screenshots/landing.png) |

> Status: Actively developed. Core flows are implemented and working in production. See [What is implemented](#what-is-implemented) and [Known gaps / roadmap](#known-gaps--roadmap).
---

## Table of Contents

- [Stack & Technologies](#stack--technologies)
- [Architecture](#architecture)
- [Landing Page](#landing-page)
- [Auth Pages](#auth-pages-login-sign-up-forgot-password)
- [Authentication & Passwords](#authentication--passwords)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Schema](#database-schema)
- [API Routes](#api-routes)
- [Sidebar — All Features Explained](#sidebar--all-features-explained)
  - [Dashboard](#1-dashboard--overview)
  - [Projects](#2-projects--workspace)
  - [Milestones](#3-milestones--workspace)
  - [Requirements](#4-requirements--workspace)
  - [Test Plans](#5-test-plans--test-design)
  - [Test Suites](#6-test-suites--test-design)
  - [Test Cases](#7-test-cases--test-design)
  - [Test Runs & Results](#8-test-runs--results--execution)
  - [Defects](#9-defects--execution)
  - [Traceability](#10-traceability--execution)
  - [Reports](#11-reports--insights)
  - [AI Assistant](#12-ai-assistant--insights)
  - [Settings](#13-settings--insights)
- [Shared UI Conventions](#shared-ui-conventions)
- [Key Business Rules](#key-business-rules)
- [Folder Structure](#folder-structure)
- [Testing](#testing)
- [Deployment](#deployment)
- [What Is Implemented](#what-is-implemented)
- [Known Gaps / Roadmap](#known-gaps--roadmap)
- [Troubleshooting](#troubleshooting)
- [License](#license)
- [Contributing](#contributing)

---

## Stack & Technologies

### Frontend

| Layer | Technology | Notes |
| --- | --- | --- |
| Framework | **Next.js 16 (App Router)** | `src/app/` routing, Server Components + Client Components (`"use client"` for interactive pages). |
| UI Library | **React 19** | Hooks, client-side state, forms, modals. |
| Language | **TypeScript** | Strict typing for pages, API handlers, and Supabase row types. |
| Styling | **Tailwind CSS 3** | Utility-first styling with shared design tokens in `src/app/app.css` and dark mode via `dark:` variants. |
| Icons | **Lucide React** (`lucide-react`) | Sidebar and UI icons, plus an inline SVG brand mark on the landing page. |
| Forms | Native React controlled inputs + shared `FormField` / `FormSelect` components in `src/components/ui/form-fields.tsx` | `inputCls` / `labelCls` shared classes for consistent inputs. |
| Layout | `Sidebar` + `Header` on every dashboard page | `src/components/dashboard/sidebar.tsx`, `src/components/dashboard/header.tsx`. Full-height flex layout, `overflow-y-auto` main content. |
| Toasts | **Sonner** (`sonner`) | `Toaster` in `src/app/layout.tsx`, `position="top-center"`, `marginTop: 72px`. No custom QMP toast. No Signed in toast — sign-in is silent. |

### Backend / Data

| Layer | Technology | Notes |
| --- | --- | --- |
| API | **Next.js Route Handlers** (`route.ts`) | Entity CRUD plus sandbox demo login, comments, health, audit logs, API keys, two-factor authentication, import/export, and restore endpoints. |
| Database | **Supabase (PostgreSQL)** | Single source of truth. Tables + Row Level Security (RLS). |
| Auth and Access | **Supabase Auth** | Email/password, one-click private sandbox demo session, optional two-factor authentication, and API keys. Protected route handlers check the user and enforce viewer read-only restrictions on writes. |
| Client | **Supabase JS Client** | Browser + route clients. `cache: 'no-store'` on fetches for fresh data. |
| Types | **Generated Supabase Types** (`Database`) | `src/lib/supabase.ts` / `supabase.ts` — `organizations`, `profiles`, `organization_members`, `projects`, `requirements`, etc. |

### Tooling & Deployment

| Layer | Technology |
| --- | --- |
| Package Manager | `npm` |
| Lint / Types | `tsc --noEmit` before commit, ESLint |
| Unit Tests | **Vitest** |
| E2E Tests | **Playwright** |
| CI | **GitHub Actions** for lint, type-check, build, unit tests, Playwright, and production verification |
| Hosting | **Vercel** |
| Database Backups | Nightly encrypted GitHub Actions backup artifacts |
| Monitoring / Security | **Sentry**, enforced Content Security Policy, and rate limiting |
| Email Deliverability | Supabase email by default; custom SMTP through Resend remains a roadmap decision |
| Captures | Playwright scripts in `scripts/` for README screenshots and the social preview image |
| Environment | `.env.local` locally and Vercel environment variables in Production |
| Version Control | Git |

### Why this stack

- **Next.js App Router** keeps frontend + API in one repo, one deploy, no separate backend service to maintain.
- **Supabase** gives Postgres + Auth + RLS out of the box, so multi-tenant org isolation is enforced at the DB layer, not just in UI code.
- **Tailwind** keeps every page visually consistent without a heavy component library, and makes the dark-mode design system easy to maintain.
- **Private sandbox demo:** each visitor gets an isolated cloned workspace with real write access, so recruiters can try create/edit/delete without registration and without affecting anyone else. Sensitive actions (API keys, invites, AI generation, 2FA, organization deletion) stay blocked server-side.

---

## Architecture

```
Browser
  └─ Next.js App Router (React + Tailwind)
       ├─ Pages: /, /login, /auth/*, /privacy, /terms, /dashboard, /projects, /requirements, /test-plans, /audit-log, /settings/api-keys, ...
       ├─ Components: landing, auth, Sidebar, Header, form-fields, ConfirmDialog
       └─ API Routes: /api/auth/sandbox-login, /api/projects, /api/requirements, /api/test-cases, /api/comments, /api/health, /api/audit-logs, /api/api-keys, ...
            └─ Supabase Route Client (Auth + RLS)
                 └─ PostgreSQL (Supabase)
```

**Request flow (example: Create Test Case)**

1. User fills `src/app/test-cases/new/page.tsx` → `POST /api/test-cases`
2. Route handler checks `supabase.auth.getUser()` → `401` if missing, then checks organization membership and role. Viewer write requests are rejected on the server; sandbox demo users can write only inside their own cloned workspace.
3. Handler inserts into `test_cases` + `test_case_requirements` join rows.
4. Page redirects to `/test-cases` list, which re-fetches with `cache: 'no-store'`.

**Multi-tenancy**

- Every user belongs to an `organization` via `organization_members` (`super_admin`, `org_admin`, `qa_manager`, `qa_engineer`, `developer`, `viewer`).
- Most tables carry `organization_id` / `project_id`.
- RLS + API filtering by `organization_id` / `project_id` keeps projects isolated.
- The public demo clones the seeded Demo Workspace into a private sandbox organization per visitor (`qa_manager` membership), so demo changes stay separate from owner workspaces and from other visitors.
- Viewer read-only behaviour is enforced in both the UI and write API routes; hiding buttons is not the security boundary. Sandbox sessions expire after 24 hours, and sensitive actions are blocked server-side for demo accounts.

**No separate backend**

- All business logic lives in Route Handlers + client pages. There is no Express / FastAPI / separate server.
- External services are limited to hosted database/auth, error monitoring, email delivery, and the AI provider used by the assistant.

---

## Landing Page

**Route:** `/` — `src/app/(marketing)/page.tsx` (route group with its own `layout.tsx` that loads the landing-only fonts Inter + Plus Jakarta Sans; all styles live in `src/app/(marketing)/landing.css` under the `.qmp` prefix).

**What it does:** Public entry page for QMP. A calm, mostly flat dark page that tells a first-time visitor what QMP does and how to get started. It has a full EN / FI translation and is intentionally self-contained apart from the Try live sandbox demo action, which creates a private sandbox demo session, and the rest of the app keeps its own typography and design tokens.

**Page structure (components in `src/components/landing/`):**

- `LandingPage.tsx` — thin client shell: wires `useTranslation()` and composes the skip link, nav, `<main>` (Hero, Features, HowItWorks) and footer.
- `LandingNav.tsx` — sticky flat bar with the brand (`BrandMark.tsx`), two section links (`Features` → `#features`, `How it works` → `#how-it-works`), `LanguageSelectorLanding` (cookie `qa_locale` + reload, same behaviour as before), `Sign in` → `/login`, `Sign up` → `/auth/signup`. No hamburger: below 880px the section links hide, the brand tagline hides below 700px, and below 560px the sign-in link hides and the language toggle becomes icon-only, so the bar always fits down to 320px.
- `Hero.tsx` — "Simple QA management for small teams" headline, one plain description, `Try live sandbox demo` for a private cloned workspace, `Create an account` → `/auth/signup`, and quiet secondary `See how it works` → `#how-it-works`, and a single static product preview (one test run with five rows and Passed / Failed / Blocked / Not run pills). The preview is decorative `aria-hidden` markup; there are no tabs or autoplay.
- `Features.tsx` — "What you can do": four plain items (Test cases, Test runs, Defects, Reports), each a plain Lucide icon + title + one sentence. No cards, tags or buttons.
- `HowItWorks.tsx` — "How it works": three numbered steps (create an account, set up your organization, add tests and start a run) followed by a closing `Create an account` CTA and an `Already have an account? Sign in` link.
- `LandingFooter.tsx` — brand, section links, `Sign in` and the copyright line (`landing.footer.rights`).
- `BrandMark.tsx` — inline SVG brand mark, shared with the auth pages (`AuthShell.tsx`) — do not delete or restyle it for the landing page only.

**Rules (enforced):**

- **Preserve behaviour:** nav keeps `Sign in` (`/login`) and `Sign up` (`/auth/signup`); sign-out still goes to `/` (landing); `Try live sandbox demo` must keep creating a private sandbox session without exposing credentials. Keep `landing.nav.brandTag`, `landing.nav.switchLanguage` and `landing.footer.rights` — the auth pages and `LanguageSelectorLanding` reuse them — and keep the `.qmp .qmp-lang` rules in `landing.css`, since `LanguageSelectorLanding` only looks right on the landing page because of them.
- **Copy:** plain, human, everyday wording; only real platform capabilities; no hype or generic SaaS phrasing ("revolutionize", "unlock the power", "seamlessly streamline", "the ultimate solution"). Every string has an English and Finnish entry under `landing.*` in `src/messages/en.json` / `fi.json`, with matching keys.
- **Less is more:** three sections only — hero + static preview, what you can do, how it works. Do not add more cards, tabs, tours, floating chips, scroll reveals or background animation.
- **Motion:** colour transitions on hover only; all transitions disabled under `prefers-reduced-motion`. No scroll-triggered reveals — content is always visible without JavaScript.
- **Scoping:** selectors are namespaced under `.qmp`; landing CSS overrides the global button typography rules with `!important` where needed and avoids `.bg-white`, `rounded-xl` / `rounded-lg` and `<header>` borders so `globals.css` light-mode overrides never leak in.
- **Accessibility:** semantic landmarks, skip link, one `h1`, labelled sections, visible focus rings, WCAG AA contrast.
- **Visuals:** near-black `#05060f` canvas, a raised `#0a0d1c` surface for the preview, one accent purple (`#6065f0`) with soft indigo `#a5b4fc` for icons/numbers, one soft radial glow behind the hero; Inter for body text, Plus Jakarta Sans for headings.

**Use it when:** You want to check visual consistency — landing, auth, and app must feel like one product, and you need to keep the marketing page's dark theme isolated from the app's theme provider.

---

## Auth Pages (Login, Sign Up, Forgot Password)

**Routes & files:**

| Route | Route file | Screen component |
| --- | --- | --- |
| `/login` | `src/app/login/page.tsx` | `src/components/auth/LoginScreen.tsx` |
| `/auth/login` | `src/app/auth/login/page.tsx` | `src/components/auth/LoginScreen.tsx` |
| `/auth/signup` | `src/app/auth/signup/page.tsx` | `src/components/auth/SignupScreen.tsx` |
| `/auth/forgot-password` | `src/app/auth/forgot-password/page.tsx` | `src/components/auth/ForgotPasswordScreen.tsx` |
| `/auth/reset-password` | `src/app/auth/reset-password/page.tsx` | Page component |
| `/auth/update-password` | `src/app/auth/update-password/page.tsx` | Page component |
| `/auth/register` | `src/app/auth/register/page.tsx` | Legacy unlinked page component |

The first four routes are thin `'use client'` files (`export const dynamic = 'force-dynamic'`) that render a shared screen; each has its own `layout.tsx` that loads Inter + Plus Jakarta Sans through `src/lib/auth-fonts.ts`, sets the page title (`Sign in / Sign up / Reset password — QA Management Platform`) and imports the scoped stylesheet `src/components/auth/login.css` (all rules namespaced under `.qauth`). `AuthShell.tsx` provides the shared chrome: `AuthBackdrop`, top bar, card slot, copyright note, `AuthMissing` and `AuthSuccess`.

**What they do (behaviour preserved):**

- **Sign in** (`LoginScreen`): `getSupabaseBrowserClient()`, session check → `/dashboard`, `signInWithPassword({ email, password })`, `toast.error(error.message)` on failure, `router.replace('/dashboard')` on success.
- **Demo sign in** (`DemoLoginButton`): shared by `LoginScreen` and the landing `Hero`; posts to `/api/auth/sandbox-login` and creates a private sandbox session without exposing credentials.
- **Sign up** (`SignupScreen`): session check → `/dashboard`; inline password rule check + `toast.error(passwordError)` (English messages unchanged), `Passwords do not match.` toast, `signUp({ email, password, options: { data: { full_name: fullName } } })`, error toast, session → `Account created!` toast + `/dashboard`, otherwise the confirmation panel (`auth.accountCreated` + email + `auth.checkInbox`). Password rule order: 8+ chars, 1 uppercase, 1 lowercase, 1 number, 1 special character — keep it identical on Sign Up, Reset Password and Update Password.
- **Forgot password** (`ForgotPasswordScreen`): `resetPasswordForEmail(email, { redirectTo: '<origin>/auth/reset-password' })`, error toast on failure, success toast (`auth.resetLinkSent`) + confirmation panel (`auth.resetLinkSentTo` + email + `auth.checkInboxSpam`), Spam / Junk note under the button.

**Layout:**

- **Top bar:** QMP brand link to `/` on the left, `Back to home` (icon-only on phones) and `LanguageSelectorLanding` on the right.
- **Centred glass card (max 440px) over the animated dark backdrop:** kicker, title, supporting copy, labelled inputs with icons and `autoComplete`, gradient submit button with loading spinner / `aria-busy`, and a bottom switch row (`No account yet? Create one` → `/auth/signup?lang=<locale>`; `Already have an account? Sign in` → `/auth/login?lang=<locale>`; `Remember your password? Return to sign in` → `/auth/login?lang=<locale>`). No marketing copy or product preview — the card is the only content.
- **Sign in:** email + password fields, show/hide password toggle, `Forgot password?` link with the locale parameter, and `DemoLoginButton` for private sandbox demo access.
- **Sign up:** Full Name, Email, Password and Confirm Password fields (show/hide toggle on both passwords), always-visible requirements line with red rule error or green `Strong password ✓` as the user types.
- **Forgot password:** Email field, `Send Reset Link`, Spam / Junk note under the button.
- **Missing Supabase config:** Sign In and Sign Up render a small centred card with `auth.supabaseNotConfigured` and a link back to `/`.

**Rules (enforced):**

- **Preserve behaviour:** auth logic lives in the screen components and `DemoLoginButton`; sandbox credentials are generated server-side and never exposed in the UI.
- **Copy:** new strings live under `auth.login.*`, `auth.signup.*` and `auth.forgot.eyebrow` in `src/messages/en.json` / `fi.json`; existing `auth.*`, `landing.nav.brandTag` and `landing.footer.rights` keys are reused.
- **Scoping:** `.qauth`-namespaced CSS overrides the global `!important` input / button rules from `globals.css` (dark inputs, focus ring, 16px input font on mobile) and stays dark even when the root theme is light.
- **Motion:** transform / opacity only; all animation and hover transforms are disabled under `prefers-reduced-motion`, with no content hidden.
- **Accessibility:** labelled inputs (`htmlFor`), accessible show/hide toggles with `aria-pressed` / `aria-controls`, visible focus rings, semantic `main`, `role="status"` confirmation panels, responsive from 320px with no horizontal overflow.
- **Scope note:** Reset Password (`/auth/reset-password`) and Update Password (`/auth/update-password`) still use the previous purple-gradient layout; `/auth/register` is the legacy unlinked register route and was not redesigned.

**Use it when:** You change auth copy, layout, or behaviour — edit the screen component + `login.css` once and verify `/login`, `/auth/login`, `/auth/signup` and `/auth/forgot-password` in English and Finnish. Also verify `DemoLoginButton` on the landing hero and sign-in card. The brand panel copy on login was removed on request; keep the card as the only content in the shell.
---

## Authentication & Passwords

Routes:

| Route | File | Purpose |
| --- | --- | --- |
| `/login` | `src/app/login/page.tsx` | Sign In (shared `LoginScreen`; linked from landing / sign-out) |
| `/auth/login` | `src/app/auth/login/page.tsx` | Sign In (shared `LoginScreen`; middleware redirect target) |
| `/auth/signup` | `src/app/auth/signup/page.tsx` | Create account (shared `SignupScreen`; dark auth design) |
| `/auth/forgot-password` | `src/app/auth/forgot-password/page.tsx` | Step 1: Enter email → request reset link (shared `ForgotPasswordScreen`; dark auth design) |
| `/auth/reset-password` | `src/app/auth/reset-password/page.tsx` | Step 2: After clicking link → choose new password |
| `/auth/update-password` | `src/app/auth/update-password/page.tsx` | Alternate reset / update flow (same rules) |
| `/auth/register` | `src/app/auth/register/page.tsx` | Legacy unlinked register route |
| `/api/auth/sandbox-login` | `src/app/api/auth/sandbox-login/route.ts` | Create a private sandbox demo session |

### Demo and two-factor access

- **Try live sandbox demo** on the landing hero and sign-in card posts to `/api/auth/sandbox-login`. The server creates a temporary user and clones the seeded Demo Workspace into a private organization; generated credentials are never sent to the browser or committed. Requires the Supabase service-role key server-side.
- The sandbox user is a `qa_manager` in their own cloned workspace, so create/edit/delete are real. Sandboxes expire after 24 hours and can be reset from the header. API keys, member invites, AI generation, 2FA, and organization deletion are blocked server-side for demo accounts.
- Two-factor setup and disable live in Settings through `/api/auth/2fa/*`. Two-factor controls are disabled for the demo account.
- The `/api/auth/2fa/login-verify` endpoint exists, but `LoginScreen` does not yet prompt for a code during sign-in. This is tracked in Known Gaps / Roadmap.

### Wording — unified

- Use **Sign In / Sign Up** everywhere, not Log In.
- Header on Reset Password / Update Password pages (Sign In, Sign Up and Forgot Password use the `AuthShell` card layout above):
  ```
  [ Q ]  ← white circle, purple Q, on top
  QA Management Platform  ← centered
  Test Management for your team  ← centered directly underneath
  ```
- Header is `flex flex-col items-center text-center`. Q on top, title + subtitle centered. Do not use horizontal `flex items-center gap-3` header on auth pages — it left-aligns the subtitle. This header rule applies only to Reset Password / Update Password, not to Sign In, Sign Up or Forgot Password.
- Legacy purple-gradient auth pages (Reset Password / Update Password): background `linear-gradient(135deg, #667eea 0%, #764ba2 100%)`. Do not use blue `#3B82F6`.
- Footer: legacy pages use `© 2026 QA Management Platform. All rights reserved.`; the redesigned auth pages use `landing.footer.rights` (`© 2026 QMP. All rights reserved.`).
- If already signed in, Sign Up / Login redirect to `/dashboard` — **except** Reset Password, see below.

### Password rules — same on Sign Up, Reset Password, Update Password

```
Min 8 characters
1 uppercase letter
1 lowercase letter
1 number
1 special character (e.g. !@#$)
```

- Implemented as a single `passwordError` check in each file. It checks length < 8, then missing uppercase, lowercase, number, special character, in that order.
- Live feedback under the password field:
  - Red: `passwordError` text when invalid
  - Green: `Strong password ✓` when valid
  - Hint: `Min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character`
- Submit is blocked with `toast.error(passwordError)` (Sign Up / Update Password) or `setError(passwordError)` (Reset Password).
- Old checks removed: `password.length < 6` (Reset) and `password.length < 8` only (Update) are gone — they conflicted with the full rule.

### Forgot Password — Step 1

**File:** `src/app/auth/forgot-password/page.tsx`

- Form: Email Address → `Send Reset Link` → `supabase.auth.resetPasswordForEmail(email, { redirectTo: ${origin}/auth/reset-password })`
- After sending:
  - Toast: `Reset link sent! Check your inbox and Spam / Junk folder.`
  - Green box: `Reset link sent to [email]. Check your inbox and Spam / Junk folder — reset emails sometimes land in Spam. If you find it there, click Not Spam.`
  - Under button (before sending): `Can't find the email? Check your Spam / Junk folder — reset emails sometimes land there.`

### Reset Password — Step 2

**File:** `src/app/auth/reset-password/page.tsx`

**Critical rule: This page must NEVER auto-redirect to `/dashboard` when a session exists.**
A password-recovery link creates a temporary session — if we redirect, the user lands on Dashboard and can never set a new password.

- Handles all 3 Supabase formats:
  1. `?token_hash=...&type=recovery` — PKCE, current format → `verifyOtp({ token_hash, type: 'recovery' })`
  2. `?code=...` — older PKCE → `exchangeCodeForSession(code)`
  3. `#access_token=...&type=recovery` in hash → `onAuthStateChange` `PASSWORD_RECOVERY`
- If link is expired / already used: shows red box `This reset link is expired or already used. Please request a new one - only the newest email works, and each link works once.` + `Request a new reset link` form.
- Resend form success message: `Reset link sent. Check your inbox and Spam / Junk folder — reset emails sometimes land in Spam. If you find it there, click Not Spam.`
- Under `Send new reset link` button: `Can't find the email? Check your Spam / Junk folder — reset emails sometimes land there.`
- On success: `Password updated. You can now sign in...` → `Go to Sign In` → signs out the recovery session.

### Update Password

**File:** `src/app/auth/update-password/page.tsx`

- Same password rules + live red / green / hint as Sign Up / Reset Password.
- Checks session first. If no session: `This reset link is invalid or has expired. Please request a new link...` → `Request Another Reset Link` → `/auth/forgot-password`.
- On success: `Password updated!` → `/dashboard`.

### Reset email goes to Spam — why + fix

**Why:** Supabase default email sends from a shared IP / shared domain with no SPF / DKIM / DMARC for *your* domain. Gmail puts it in Spam.

**Temporary fix (no code):** Tell users to check Spam, open the email, click **Not Spam / Report not spam**, and add the sender to contacts. The Spam notes above do this in-app.

**Real fix (no code, dashboard only):** Custom SMTP with your own clean domain in Supabase.

1. Buy a separate, clean domain just for QMP (e.g. `qamanagement.app`). Do **not** reuse a disposable-email domain — Gmail already distrusts disposable domains and it mixes two products.
2. Resend → **Domains → Add Domain** → add the QMP domain, add its SPF / DKIM / DMARC to DNS, wait for **Verified**.
3. Resend → **API Keys → Create API Key** → `Sending access` → copy `re_...`
4. Supabase → **Authentication → SMTP Settings** → Enable Custom SMTP:
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: `re_...`
   - Sender email: `noreply@YOUR-QMP-DOMAIN`
   - Sender name: `QA Management Platform`
5. Test: Request a new link → Gmail → `Show original` → should show `SPF: PASS, DKIM: PASS, DMARC: PASS`.

No code change / no push needed for the SMTP fix — it is Supabase + Resend + DNS only.

### Toasts

- `Toaster` in `src/app/layout.tsx`: `position="top-center"`, `marginTop: 72px`.
- No custom QMP toast component in use. No `Signed in` toast — sign-in is silent.
- Auth toasts use `sonner` `toast.success` / `toast.error` only.

---

## Getting Started

### Prerequisites

- Node.js 24 recommended, matching CI. Node.js 20.9+ is the minimum for the current framework version.
- npm
- A Supabase project
- Optional: seeded Demo Workspace (`supabase/demo_seed.sql`) and a Supabase service-role key if you want the sandbox demo locally

### Install

```bash
git clone https://github.com/engmilo/qa-management-platform.git
cd qa-management-platform
npm install
cp .env.example .env.local
```

Fill in `.env.local` using the Environment Variables section below. Never commit `.env.local` or service-role keys.

### Run locally

```bash
npm run dev
# open http://localhost:3000
```

Create an account, or use Try live sandbox demo if the seed data and service-role key are configured.

### Verify before commit

```bash
npm run typecheck
npm test
```

Run `npm run build` as well when a change affects routing, configuration, or production behaviour. Lint cleanup is tracked in Known Gaps / Roadmap.

### Build / Production

```bash
npm run build
npm start
```

Production deploys from `main` through Vercel. See Deployment for environment, database, backup, and post-deploy checks.

### Commit pattern used in this project

```bash
git status --short
git diff --check
git add <changed-files>
git commit -m "Area: what changed"
git push
```

---

## Environment Variables

Create `.env.local` in the project root. See `.env.example` for the same list with empty values.

| Variable | Purpose | Required |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | Yes |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret key | Yes, or legacy key |
| `SUPABASE_SERVICE_ROLE_KEY` | Legacy server-only service-role key | Alternative |
| `UPSTASH_REDIS_REST_URL` | Rate-limit Redis URL | Production |
| `UPSTASH_REDIS_REST_TOKEN` | Rate-limit Redis token | Production |
| `ANTHROPIC_API_KEY` | AI Assistant provider key | For AI features |
| `DEMO_USER_EMAIL` | Legacy read-only demo account email | Optional, legacy demo login only |
| `DEMO_USER_PASSWORD` | Legacy read-only demo account password | Optional, legacy demo login only |
| `PLAYWRIGHT_BASE_URL` | Playwright base URL | Local and CI |
| `SCREENSHOT_BASE_URL` | Screenshot script base URL | Local tooling |

> Never commit `.env.local`. Supabase secret keys, Upstash token, Anthropic key, and demo password must stay server-only.

GitHub Actions also uses repository secrets for CI and backups: `TEST_USER_EMAIL` and `TEST_USER_PASSWORD` for authenticated Playwright checks, plus `DATABASE_URL` and `BACKUP_PASSPHRASE` for encrypted database backups. These are not local `.env.local` variables.

---

## Database Schema

Core tables (PostgreSQL via Supabase). Field names use `snake_case` in DB, `camelCase` in some API JSON — both are accepted on writes.

| Table | Purpose | Key Fields |
| --- | --- | --- |
| `organizations` | Tenant / company | `id`, `name`, `slug`, `plan`, `created_at` |
| `profiles` | User profile | `id` (FK to auth user), `email`, `full_name`, `avatar_url` |
| `organization_members` | Who belongs to which org + role | `organization_id`, `user_id`, `role` (`super_admin` / `org_admin` / `qa_manager` / `qa_engineer` / `developer` / `viewer`) |
| `projects` | Top-level container | `id`, `organization_id`, `key`, `name`, `description`, `status` |
| `milestones` (releases) | Release / milestone | `id`, `project_id`, `version_name` / `name`, `status`, `start_date`, `end_date` |
| `requirements` | What must be built / tested | `id`, `project_id`, `organization_id`, `req_key` / `requirement_id` (`REQ-101`), `title`, `description`, `priority` (`low` / `medium` / `high` / `critical`), `status` (`draft` / `under_review` / `approved` / `implemented` / `verified` / `rejected`), `type` (`functional` / `non_functional` / `business` / `performance` / `security`), `version`, `owner_id` |
| `test_plans` | Plan for a project / milestone | `id`, `project_id`, `title`, `scope`, `status` (`planning` / `active` / `completed` / `archived`), `start_date`, `end_date`, `milestone_id` |
| `test_suites` | Group of test cases | `id`, `project_id`, `test_plan_id` (optional), `name`, `description` |
| `test_cases` | Single test | `id`, `project_id`, `case_key` / `case_id` (`TC-P1-001`), `title`, `description`, `preconditions`, `steps` (JSON), `category`, `type` / `test_type`, `priority`, `status` (`draft` / `ready` / `in_review` / `approved` / `archived`) |
| `test_case_requirements` | **Join table: Test Case ↔ Requirement** | `test_case_id`, `requirement_id` — **this is the source of truth for Coverage / Traceability** |
| `test_suite_cases` / suite-case link | Suite ↔ Case membership | `test_suite_id`, `test_case_id` (via `/api/test-suites/[id]/cases`) |
| `test_runs` | Execution of a suite / plan | `id`, `project_id`, `test_suite_id` / `test_plan_id`, `name`, `status` (`in_progress` / `completed` / `passed` / `failed` / etc.), `created_at` |
| `test_results` / `run_results` | Per-case result inside a run | `test_run_id`, `test_case_id`, `status` (`passed` / `failed` / `blocked` / `not_executed` / `skipped`) |
| `defects` | Bug / issue | `id`, `project_id`, `key` / `defect_key`, `title` / `summary`, `description`, `steps_to_reproduce`, `severity`, `priority`, `status` (`open` / `in_progress` / `fixed` / `closed` / `resolved` / `rejected`), `requirement_id`, `test_case_id`, `environment` |
| `test_case_steps` (where used) | Steps as rows | `test_case_id`, `step_number`, `action`, `expected_result` |

> **Important:** Test Case ↔ Requirement links live **only** in `test_case_requirements`. The `test_cases` row itself does **not** reliably carry `requirement_id`. Any code that reads coverage from `test_cases.requirement_id` will return 0%. Always read coverage from `/api/traceability` (which reads the join table) or from the join table directly.

Additional tables or views referenced by the current app or migrations: `api_key_audit_log`, `api_keys`, `api_test_cases`, `api_test_collections`, `api_test_results`, `api_test_runs`, `audit_logs`, `comments`, `execution_steps`, `performance_test_results`, `performance_tests`, `test_execution_steps`, `test_executions`, `user_2fa`, `visual_baselines`, `visual_test_projects`, `visual_test_results`, `visual_test_runs`.

---

## API Routes

Route handlers live in `src/app/api`. Methods are taken from each `route.ts` export. Viewer sessions are read-only and write handlers enforce that on the server; sandbox demo sessions can write only inside their cloned workspace.

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/ai-assistant/generate-test-cases` | `POST` | Generate draft test cases with AI |
| `/api/ai-assistant` | `POST` | AI assistant requests |
| `/api/api-keys/[id]/rotate` | `POST` | Rotate one API key |
| `/api/api-keys/[id]` | `DELETE` | Manage one API key |
| `/api/api-keys` | `GET`, `POST` | List and create API keys |
| `/api/audit-logs` | `GET` | List audit log entries |
| `/api/auth/2fa/disable` | `DELETE` | Disable two-factor authentication |
| `/api/auth/2fa/login-verify` | `POST` | Verify a two-factor login code |
| `/api/auth/2fa/setup` | `POST` | Start two-factor authentication setup |
| `/api/auth/2fa/status` | `GET` | Check two-factor authentication status |
| `/api/auth/2fa/verify` | `POST` | Verify two-factor authentication setup |
| `/api/auth/sandbox-login` | `POST` | Create a private sandbox demo session |
| `/api/comments` | `GET`, `POST`, `DELETE` | List and create comments |
| `/api/dashboard` | `GET` | Dashboard aggregates |
| `/api/defects/[id]/restore` | `POST` | Restore a soft-deleted defect |
| `/api/defects/[id]` | `GET`, `PATCH`, `DELETE` | Defect detail, update, and delete |
| `/api/defects` | `GET`, `POST` | List and create defects |
| `/api/health` | `GET` | Health check |
| `/api/milestones/[id]/restore` | `POST` | Restore a soft-deleted milestone |
| `/api/milestones/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Milestone detail, update, and delete |
| `/api/milestones` | `GET`, `POST` | List and create milestones |
| `/api/organizations/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Manage one organization |
| `/api/organizations/members` | `GET`, `POST`, `PATCH` | Organization members |
| `/api/organizations` | `GET`, `POST` | List and create organizations |
| `/api/projects/[id]/restore` | `POST` | Restore a soft-deleted project |
| `/api/projects/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Project detail, update, and delete |
| `/api/projects` | `GET`, `POST` | List and create projects |
| `/api/releases/[id]/restore` | `POST` | Restore a soft-deleted release |
| `/api/releases/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Release detail, update, and delete |
| `/api/releases` | `GET`, `POST` | List and create releases |
| `/api/reports` | `GET` | Report summary counts |
| `/api/requirements/[id]/restore` | `POST` | Restore a soft-deleted requirement |
| `/api/requirements/[id]` | `GET`, `PATCH`, `DELETE` | Requirement detail, update, and delete |
| `/api/requirements` | `GET`, `POST` | List and create requirements |
| `/api/test-cases/[id]/restore` | `POST` | Restore a soft-deleted test case |
| `/api/test-cases/[id]` | `GET`, `PATCH`, `DELETE` | Test case detail, update, and delete |
| `/api/test-cases/export` | `GET` | Export test cases |
| `/api/test-cases/import` | `POST` | Import test cases |
| `/api/test-cases` | `GET`, `POST` | List and create test cases |
| `/api/test-executions/[id]` | `PATCH` | Manage one test execution |
| `/api/test-executions/[id]/steps` | `GET`, `PATCH` | Test execution step results |
| `/api/test-plans/[id]/restore` | `POST` | Restore a soft-deleted test plan |
| `/api/test-plans/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Test plan detail, update, and delete |
| `/api/test-plans` | `GET`, `POST` | List and create test plans |
| `/api/test-runs/[id]/executions` | `GET` | Executions within a test run |
| `/api/test-runs/[id]/restore` | `POST` | Restore a soft-deleted test run |
| `/api/test-runs/[id]` | `GET`, `PATCH`, `DELETE` | Test run detail, update, and delete |
| `/api/test-runs` | `GET`, `POST` | List and create test runs |
| `/api/test-suites/[id]/cases` | `GET`, `POST`, `DELETE` | List, add, and remove cases in a suite |
| `/api/test-suites/[id]/restore` | `POST` | Restore a soft-deleted test suite |
| `/api/test-suites/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Test suite detail, update, and delete |
| `/api/test-suites` | `GET`, `POST` | List and create test suites |
| `/api/traceability` | `GET` | Coverage source of truth for requirements and linked cases |
| `/api/validate-key` | `GET` | Validate an API key |

**Common query patterns**

- Filtering by project: `?project_id=<id>` or client-side `String(r.project_id) === projectFilter`.
- No-store: every list fetch uses `{ cache: 'no-store' }` to avoid stale Vercel cache.

---

## Sidebar — All Features Explained

The sidebar is the primary navigation. It is grouped into **Overview / Workspace / Test Design / Execution / Insights**. Active item is highlighted in brand purple (`#667eea`).

Brand bar at top: **Q** logo (white Q on purple gradient, `w-10 h-10`, `text-xl`, enlarged to match avatar size) + **QMP** (`text-lg`, one line) — renamed from `QA Management Platform` to fit one line. No collapse / sliding button. Dark mode text is white / light gray, not gray.

### 1. Dashboard — Overview

**Route:** `/dashboard`

**What it does:** At-a-glance health of the whole workspace.

**Features:**

- **Summary cards:** Total Projects, Total Requirements, Total Test Cases, Total Defects, Test Runs, Coverage.
- **Coverage:** Same definition as Traceability / Reports — % of requirements with ≥1 linked test case.
- **Recent Test Runs:** Latest 5 runs with status pills (Completed = green, In Progress = blue).
- **Defects by Status:** Grouped counts (Open, In Progress, Fixed, Closed) with colored bars.
- **Quick navigation:** Click any card / row to jump to its detail page.
- **Project filter:** When a project is selected, all counts filter to that project.

**Use it when:** You want to answer “are we covered, are we passing, what’s open?” in 10 seconds.

---

### 2. Projects — Workspace

**Routes:** `/projects` (list), `/projects/new` (create), `/projects/[id]` (detail)

**What it does:** Top-level container for everything else. Nothing exists without a project.

**List page:**

- Table / cards of all projects: Key, Name, Description, Status, Created date.
- Search + status filter.
- **New Project** button → `/projects/new`.

**New page:**

- Fields: Name *, Key *, Description, Status.
- Buttons **outside** the card, half/half: **Create** (green, 50%) + **Cancel** (50%) — see [Shared UI Conventions](#shared-ui-conventions).

**Detail page (`/projects/[id]`):**

- Breadcrumb: `← Projects` on its own line + big title below it (same pattern as Test Plans / Test Suites).
- Card header: **Project Details** + **Delete** (solid red, Bin icon).
- Fields: Name, Description, Status, Key.
- **Saved.** banner: subtle dark-green tint, thin green border, green text, **inside** the card under the header (same as Project Details reference).
- **Save Changes:** Full-width green button **outside** the card at page bottom.
- **Delete:** Confirmation modal (“This will permanently delete this project…”) — deletes project and unlinks its children; test cases themselves are kept where applicable.
- All other detail pages copy this pattern.

---

### 3. Milestones — Workspace

**Routes:** `/milestones`, `/milestones/new`, `/milestones/[id]`

**What it does:** Releases / milestones that group requirements, plans, and runs by timebox (e.g. `P1 - Hardening`, `v1.0`, `Sprint 3`).

**Features:**

- List: Version Name, Project, Status, Start / End dates.
- New: Project *, Version Name *, Status, Dates, Description.
- Detail: Edit version, status, dates; Delete with confirm; Save outside card, full-width.
- Linked from: Test Plans (`Milestone (Release)` dropdown) and Requirements (optional milestone).

**Statuses:** `planning` / `active` / `completed` / `archived` (displayed as Planning / Active / Completed / Archived).

---

### 4. Requirements — Workspace

**Routes:** `/requirements`, `/requirements/new`, `/requirements/[id]`

**What it does:** The “what must be built” — the anchor for Coverage and Traceability. Every test case should trace to at least one requirement.

**List page:**

- Columns: Key (`REQ-101`, `REQ-PROD-001`), Title, Project, Priority, Status, Type, Linked Test Cases count.
- Search by key / title, filter by Project / Status / Priority.
- **New Requirement** button — purple.

**New / Detail:**

- Fields: Project *, Requirement Key * (`REQ-101`), Title *, Description, Priority (`low` / `medium` / `high` / `critical`), Status (`draft` / `under_review` / `approved` / `implemented` / `verified` / `rejected`), Type (`functional` / `non_functional` / `business` / `performance` / `security`), Owner, Version.
- Detail shows linked test cases + linked defects (via Traceability logic).
- Save outside card (full-width) / Create + Cancel half/half on new.
- Delete with confirm.

**Example data in this workspace:**

- `REQ-101` — QA Studio project
- `REQ-PROD-001` … `REQ-PROD-005`, `REQ-106` … `REQ-111` — QA Management Platform project

**Coverage rule:** A requirement is **Covered** if ≥1 test case is linked via `test_case_requirements`. Otherwise **Not Covered**.

---

### 5. Test Plans — Test Design

**Routes:** `/test-plans`, `/test-plans/new`, `/test-plans/[id]`

**What it does:** The plan for testing a project / milestone — scope, dates, status, what suites / cases it covers.

**List page:**

- Cards / table: Title, Project, Status, Milestone, Start / End, Suites / Cases count.
- Filter by Project / Status.

**New / Detail:**

- Breadcrumb pattern (reference for all detail pages):
  ```
  ← Test Plans
  Production Readiness - P1 - Hardening   ← big bold title, outside card
  [ Test Plan Details card ]
  ```
- Card header: **Test Plan Details** + Delete (solid red, Bin).
- Fields: Title *, Scope (auto-growing textarea, no scrollbar), Status (`planning` / `active` / `completed` / `archived`), Start / End dates, Milestone (Release) dropdown, Project.
- **Saved.** banner inside card, subtle green (same as Project Details).
- Save full-width outside card; Create + Cancel half/half on new.
- Linked suites / cases section (where applicable) — Add / Remove with confirm.

**Example:** `Production Readiness - P1 - Hardening` — Project: QA Management Platform, Milestone: P1.

---

### 6. Test Suites — Test Design

**Routes:** `/test-suites`, `/test-suites/new`, `/test-suites/[id]`

**What it does:** A named group of test cases, usually inside a test plan. The unit you execute in a Test Run.

**List page:**

- Columns: Suite Name, Project, Test Plan, # Cases, Description.
- Filter by Project / Plan.
- **New Suite** button — purple.

**New page:**

- Fields: Project *, Test Plan (optional), Suite Name *, Description.
- Buttons outside card, half/half: **Create** + **Cancel**.

**Detail page (`/test-suites/[id]`) — heavily refined:**

- Breadcrumb + title (Test Plans pattern):
  ```
  ← Test Suites
  To Delete Test   ← big bold title, outside card
  [ Test Suite Details card ]
  ```
- Card 1 header: **Test Suite Details** + Delete (solid red, Bin icon). Subtitle: `{n} test case(s)`.
- Fields: Suite Name *, Description (auto-growing, no scrollbar).
- **Saved.** banner: subtle `bg-green-500/10 border-green-500/30 text-green-400`, inside card under header.
- Card 2: **Test Cases in this Suite**
  - Dropdown: `Select a test case to add...` + **Add Case** (purple, `#667eea`).
  - Each row: `TC-xxx - Title` (link to test case) + **Remove** (solid red, white text, just `Remove`, no `x`).
  - Remove opens confirm modal: “Remove this test case from the suite? … The test case itself is kept, you can add it back later.”
  - Empty state: “No test cases in this suite yet.”
- **Save Changes:** Full-width green button outside cards at page bottom. `Saving...` state while saving.
- **Delete:** Confirm modal — “This will permanently delete this suite and unlink its test cases. The test cases themselves are kept.”
- **Data loading:** Tries `/api/test-suites/[id]/cases` first, then falls back to `suite.cases` / `suite.testCases` / ID list, then to filtering all cases by `suite_id` / `suite_ids`. This makes the detail resilient to different API shapes.

---

### 7. Test Cases — Test Design

**Routes:** `/test-cases`, `/test-cases/new`, `/test-cases/[id]`

**What it does:** The actual test — steps + expected results, linked to requirements, grouped into suites.

**List page:**

- Columns: Case Key (`TC-P1-001`, `TC-001`), Title, Project, Category, Type, Priority, Status, Linked Requirements.
- Search + filters (Project, Status, Priority, Category).
- **New Test Case** button — purple.

**New page (`/test-cases/new`) — recently fixed:**

- Breadcrumb: `← Back to Test Cases`
- Card: **Add Test Case** header.
- Fields:
  - Project *, Test Plan (optional)
  - Case Key * (`TC-001`, auto-uppercased)
  - Title *, Description
  - Preconditions (auto-growing textarea)
  - **STEPS** — header row `flex justify-between items-center mb-2` (8px gap below `+ Add Step`, matching Defects / new). Each step row: `1.` + **Step** textarea (auto-grow, `rows=1`) + **Expected Result** textarea + **Remove** (solid red). `+ Add Step` (purple) adds a blank step. Remove opens confirm modal.
  - Category, Type (`functional` / `regression` / `smoke` / `security` / `performance` / `integration` / `ui` / `api` / `automation` / `e2e` / `uat` / `system` / `exploratory`), Priority (`low` / `medium` / `high` / `critical`), Status (`draft` / `ready` / `in_review` / `approved` / `archived`)
  - **Linked Requirements** — scrollable checkbox list (`max-h-40`), shows `REQ-xxx — Title`, count of selected.
- **Buttons outside the card:** `<form>` wraps the card + buttons. Buttons below card, `mt-4`, half/half: **Add Test Case** (green, 50%, `flex-1`) + **Cancel** (50%, `flex-1`, border, centered). Not `FormActions` (which rendered small left-aligned buttons) — explicit half/half.
- On submit: `POST /api/test-cases` with `steps` as `[{ step_number, action, expected_result }]` + `requirementIds`. Redirects to `/test-cases`.

**Detail page (`/test-cases/[id]`):**

- Same breadcrumb + title pattern, **Test Case Details** card.
- Steps editor (same as new), Preconditions, Category / Type / Priority / Status, Linked Requirements.
- **Remove** buttons for steps / linked requirements are solid red, no `x`.
- Save full-width outside card, Saved banner inside card.
- Delete with confirm.

**Example:** `TC-P1-001` — used in the P1 hardening run.

---

### 8. Test Runs & Results — Execution

**Routes:** `/test-runs`, `/test-runs/new`, `/test-runs/[id]`

**What it does:** Executing a suite / plan and recording per-case Pass / Fail / Blocked results.

**List page:**

- Columns: Run Name, Project, Suite / Plan, Status, Passed / Failed / Blocked / Total, Created date.
- **Project filter** (new): dropdown at top, filters runs to one project. Uses **UNION** logic — a run matches if its own `project_id` matches OR its suite/plan’s `project_id` matches. This fixes the bug where runs created from a suite showed under the wrong project.
- **EMPTY = NONE** rule: If a run has no cases (empty suite / empty selection), it shows **0 cases, 0%**, not a phantom 100% or 1/1. A clean run with only `TC-P1-001` correctly shows **1/1**.
- **New Run** button — purple.

**New page:**

- Fields: Project *, Test Suite * (or Test Plan), Run Name *, Environment, Notes.
- Selecting a suite loads its cases (via `/api/test-suites/[id]/cases` + fallbacks).
- Buttons outside card, half/half: **Create Run** + **Cancel**.

**Detail page (`/test-runs/[id]`):**

- Header: Run Name + Status pill + **Delete** / **Complete Run** actions.
- **Results table:** Each case row with result dropdown / buttons: `Passed` (green), `Failed` (red), `Blocked` (yellow), `Not Executed` / `Skipped` (gray).
- **Progress:** `X of Y cases completed` + % bar. `EMPTY = NONE` applies here too.
- **Summary:** Passed / Failed / Blocked / Not Executed counts.
- Save / Complete: Completing a run sets `status = completed` and freezes results (or prompts if incomplete).
- Defect creation: From a Failed result, **Create Defect** pre-fills requirement / case / steps.

**Statuses:** `in_progress` / `completed` (displayed as In Progress / Completed), plus per-result statuses above.

---

### 9. Defects — Execution

**Routes:** `/defects`, `/defects/new`, `/defects/[id]`

**What it does:** Bugs found during runs or manual testing, linked to requirements / cases / runs.

**List page:**

- Columns: Key (`DEF-001`), Title / Summary, Project, Severity, Priority, Status, Linked Requirement / Case.
- Filters: Project, Status, Severity, Priority.
- **Report Defect** button — purple.

**New page (`/defects/new`):**

- Fields: Project *, Title / Summary *, Description, Severity (`critical` / `high` / `medium` / `low`), Priority, Status (`open` / `in_progress` / `fixed` / `closed` / `resolved` / `rejected`), Environment, Linked Requirement, Linked Test Case.
- **Steps to Reproduce** — header `flex justify-between items-center mb-2` (reference for the STEPS gap fix). Each step: `1.` + textarea (`rows=2`, auto-grow) + **Remove** (solid red). `+ Add Step` (purple).
- Buttons outside card, half/half: **Report Defect** + **Cancel**.
- On submit: `POST /api/defects`, redirect to `/defects`.

**Detail page:**

- Same layout: Defect Details card, Steps to Reproduce, Linked items.
- Status transitions: Open → In Progress → Fixed → Closed / Resolved. Rejected is terminal.
- Save full-width outside card, Delete with confirm.
- **Defects by Status** on Reports uses these statuses.

---

### 10. Traceability — Execution

**Route:** `/traceability`

**What it does:** The audit view: **Requirement → Test Cases → Defects**. Answers “is every requirement tested, and where are the gaps?”

**Features:**

- Search: filter by requirement key / title.
- Header pill: `{covered} of {total} covered · {pct}%` — e.g. **8 of 12 covered · 67%**.
- Table columns: **Requirement** (`REQ-xxx — Title` + linked test cases listed below), **Project**, **Test Cases** (count), **Defects** (count + list), **Coverage** pill (`Covered` green / `Not Covered` gray).
- Each row shows linked test cases (`TC-xxx — Title`) and linked defects (`DEF-xxx — Summary`) inline.
- Footer note: *“Coverage = Covered if at least 1 test case is linked to the requirement. Defects count = defects linked to that requirement, or to any of its linked test cases.”*
- Project column repeats the project name per row — this is expected (11 requirements in QA Management Platform show that project 11 times; `REQ-101` shows `QA Studio` because it belongs to the other project).

**Data source:** `GET /api/traceability` — reads `requirements`, `test_cases`, `defects`, `projects` + join logic. Returns `{ rows, covered, total, coveragePct }`. Each row has `projectId`, `testCases`, `coverage`.

**Coverage definition (single source of truth):**

```
Covered = at least 1 test case linked via test_case_requirements
Coverage % = round(covered / total * 100)
```

**Example (current workspace):**

- Overall: 8 of 12 = 67%
- QA Management Platform: 7 of 11 = 64% — PROD-003 (5 cases), PROD-004 (4), PROD-005 (4), REQ-106 (1), REQ-111 (1), PROD-001 (5), PROD-002 (5)

---

### 11. Reports — Insights

**Route:** `/reports`

**What it does:** Summary of testing coverage and quality, filterable by project.

**Features:**

- **Project filter:** Dropdown `All Projects` / specific project. All cards + charts filter to that project.
- **4 cards (centered):**
  - **TOTAL REQUIREMENTS** — e.g. `11` for QA Management Platform, `12` for All Projects
  - **COVERAGE** — e.g. `64%` for QA Management Platform, `67%` for All Projects — **same definition as Traceability**
  - **FIXED DEFECTS** — defects with status `fixed` / `closed` / `resolved`
  - **OPEN DEFECTS** — defects with status not in `fixed` / `closed` / `resolved` / `rejected`
- **Subline:** `{total} requirements · {completed} of {totalRuns} runs completed.` — e.g. `11 requirements · 0 of 7 runs completed.` This is **execution**, not link coverage. 0 completed runs does not mean 0% coverage.
- **Defects by Status:** Grouped bars (Open red, In Progress yellow, Fixed/Closed green).
- **Recent Test Runs:** Latest 5 runs with status pills.
- Footer: *“Coverage = Covered if at least 1 test case is linked via test_case_requirements — same definition as Traceability.”*

**Bug fixed:** Reports previously recomputed coverage from `/api/test-cases` rows (which strip join-table links) and only used Traceability when **no** project was selected. Picking a project fell back to the broken calc → **0%** while Traceability showed **67%**. Now Reports **always** uses `/api/traceability` rows, filtered by `projectId`, for Coverage. `TOTAL REQUIREMENTS` uses the same denominator as Coverage, so `64% = 7/11` is consistent.

---

### 12. AI Assistant — Insights

**Route:** `/ai-assistant`

**What it does:** Generate test cases / test ideas from a requirement or free-text prompt, to speed up test design.

**Features:**

- Input: Select a requirement (or paste a description / acceptance criteria) + optional project / count.
- **Generate** button → `POST /api/ai-assistant/generate-test-cases` → returns draft test cases (Title, Steps, Expected Results).
- Review drafts in a table / list, edit inline, then **Add to Test Cases** / **Save as Draft**.
- History: Previous generations for the same requirement.
- Safety: AI output is always a draft — user must review and save. No auto-creation without confirmation.

> AI generation is an accelerator, not a replacement for review. Always verify steps against the actual requirement.

---

### 13. Settings — Insights

**Route:** `/settings`

**What it does:** Workspace + account configuration.

**Features:**

- **Organization:** Name, Slug, Plan. (Project Details pattern — Save outside card, Saved banner inside card.)
- **Profile:** Full Name, Email (read-only from Auth), Avatar URL.
- **Members:** List of `organization_members` with roles (`super_admin` / `org_admin` / `qa_manager` / `qa_engineer` / `developer` / `viewer`). Invite / remove (admin only).
- **Preferences:** Theme (Light / Dark / System), Default Project, Date format.
- **Danger Zone:** Delete organization (admin only, confirm modal).

**Additional settings and oversight routes:** `/audit-log` shows workspace audit entries, and `/settings/api-keys` manages API keys. Settings also contains two-factor setup, which is disabled for the demo account.

---

## Shared UI Conventions

These are enforced across all pages — if you add a new page, follow them.

### Branding

| Use | Color (light / dark) |
| --- | --- |
| **Primary brand (app)** | `#5b5cf0`, hover `#4c4de0`; accent text `#4f50e0` / `#a5b4fc` |
| **Soft accent bg** | `#eef0ff` / `rgba(99, 102, 241, .16)` |
| **Semantic green** | `#16a34a` — Passed / success / progress only. Do not use green for generic primary buttons. |
| **Danger** | `#dc2626`, hover `#c11f1f` (dark `#ef4444`) |
| **Warning** | `#d97706` |

- Landing + auth use the flat dark palette `#05060f` / `#0a0d1c`, accent gradient `#5468f0 → #5d5cf0 → #6d4ae0`, soft indigo `#a5b4fc`, Inter + Plus Jakarta Sans; tokens live in `.qmp` (`landing.css`) and `.qauth` (`login.css`).
- The authenticated app uses one shared design system: `src/app/app.css`, imported in `src/app/layout.tsx` after `globals.css`. Every authenticated `page.tsx` root carries the `.qmp-app` marker class.
- Legacy Tailwind palettes (`#667eea`, `#276fbf`, `#182232`, …) are remapped by override blocks in `app.css` — new UI should use the `.qmp-*` classes / CSS variables instead of hardcoded colours.

### App design system (`src/app/app.css`)

- **Tokens** (CSS variables, light / dark): `--app-bg` `#f6f7fb` / `#0a0d16`; `--app-surface` `#fff` / `#111726`; `--app-surface-2` `#f8f9fc` / `#151c2c`; `--app-surface-3` `#eef1f6` / `#1c2537`; `--app-hover` `#f1f3f8` / `#1a2234`; `--app-border` `#e6e9f0` / `#1f293d`; `--app-border-strong` `#d5dae4` / `#2c3950`; `--app-text` `#0f172a` / `#e8ecf5`; `--app-text-2` `#3b4658` / `#bcc6d8`; `--app-muted` `#667085` / `#8b95ab`; `--app-accent` `#5b5cf0`; `--app-accent-hover` `#4c4de0`; `--app-accent-text` `#4f50e0` / `#a5b4fc`; `--app-accent-soft` `#eef0ff` / `rgba(99,102,241,.16)`; `--app-accent-ring`; `--app-success` `#16a34a`; `--app-danger` `#dc2626` / `#ef4444`; `--app-warning` `#d97706`; `--app-input-bg` `#fff` / `#0e1422`; `--app-sidebar-bg` `#fff` / `#0d121d`; plus `-soft` / `-text` / `-border` variants for semantic colours.
- **Metrics**: card radius 12px, dialog radius 16px, control radius 8px, sidebar 240px, header 60px, base control font 13px, table font 13px.
- **Components**: `.qmp-sidebar`, `.qmp-brand` / `-mark` / `-name` / `-sub`, `.qmp-nav` / `-label` / `-item` (+ `.is-active`) / `-footer` / `-version`, `.qmp-header`, `.qmp-btn` + `-primary` / `-secondary` / `-danger` / `-sm` / `-lg`, `.qmp-icon-btn`, `.qmp-pill`, `.qmp-avatar`, `.qmp-menu` / `-item` (+ `.is-danger`), `.qmp-card`, `.qmp-stat-card` / `-head` / `-label` / `-icon` / `-value` / `-meta` / `-foot`, `.qmp-progress`, `.qmp-section-title`, `.qmp-quick-link`, `.qmp-activity-row`, `.qmp-empty`, `.qmp-dialog` / `-icon` / `-title` / `-message`, `.qmp-input-bare`.
- **Shared components already on the system**: `dashboard/sidebar.tsx`, `dashboard/header.tsx`, `ui/header-search.tsx`, `ui/header-language.tsx`, `ui/form-fields.tsx`, `ui/status-badge.tsx`, both `confirm-dialog.tsx` copies, `ui/qmp-toast.tsx`, `ui/button.tsx`, `ui/stats-card.tsx`, `ui/project-card.tsx`, `test-runs/step-execution-panel.tsx`.
- **Cascade note**: `app.css` is unlayered, so its rules beat Tailwind layered utilities regardless of specificity; element-level rules use `:where(...)` to keep specificity at (0,1,0) so utility classes like `.bg-green-100` still win. Keep it that way when adding overrides.
- **Base inputs** get `1px solid var(--app-border-strong)`, `--app-input-bg`, radius 8px, 13px text and an accent focus ring from `app.css`; header search uses `.qmp-input-bare` for the borderless look with no focus ring.
- **Themes**: every token has a `.dark` value; verify new UI in both light and dark.

### Save / Create buttons

| Page type | Pattern |
| --- | --- |
| **Detail** (`/x/[id]`) | **Save Changes** — `qmp-btn qmp-btn-primary`, outside cards at page bottom, `Saving...` while saving |
| **New** (`/x/new`) | **Half/half, outside card:** `Create` / `Add X` (`qmp-btn qmp-btn-primary flex-1`) + **Cancel** (`qmp-btn qmp-btn-secondary flex-1`, centered). `<form>` wraps card + buttons. |
| **List** (`/x`) | **New X** — `qmp-btn qmp-btn-primary`, top-right |

### Saved banner

- **Inside** the top card, under the header, above the first field.
- Subtle, **not** solid bright green: `bg-[var(--app-success-soft)] border border-[var(--app-success-border)] text-[var(--app-success-text)]` (legacy `bg-green-500/10 border-green-500/30 text-green-400` classes are mapped to the same tokens in `app.css`).
- Error banner is the red mirror.
- Auto-hides after 3s (`setTimeout(..., 3000)`).

### Breadcrumb + Title (detail pages)

```
← Test Plans                    ← link, text-xs, accent, on its own line
Production Readiness - P1 - Hardening   ← h1, normalized to 22px / 600 / -0.02em display, outside card
[ Test Plan Details card ]      ← card header is "Test Plan Details", not the title again
```

- Do **not** use `← Test Plans / Title` on one line (clips, duplicates title).
- Card header uses the entity name: `Project Details`, `Test Plan Details`, `Test Suite Details`, `Test Case Details`, `Defect Details`.

### Auth header (all auth pages)

```
[ Q ]  ← white circle, purple Q, w-12 h-12, on top
QA Management Platform  ← text-2xl font-bold text-white, centered
Test Management for your team  ← text-sm text-white/80, centered
```

- Container: `flex flex-col items-center text-center mb-8`, inner `mt-3 text-center`.
- Do not use horizontal header on auth pages.

### Remove / Delete

| Action | Style |
| --- | --- |
| **Remove** (remove from suite / step / link) | Solid red, white text, just `Remove`, **no `x`**: `qmp-btn qmp-btn-danger qmp-btn-sm` (legacy `bg-[#dc2626]` classes map to `--app-danger`) |
| **Delete** (delete entity) | Solid red button with Bin icon + `Delete` text, `qmp-btn qmp-btn-danger qmp-btn-sm` |
| **Confirm modals** | `.qmp-dialog`: warning icon (`.qmp-dialog-icon`) + title + explanation + **Cancel** (`qmp-btn-secondary`, first) + **Delete / Remove** (`qmp-btn-danger`, last). Centered, `max-w-md`, `bg-slate-950/45 backdrop-blur-[2px]` overlay. Escape, overlay click and Cancel all close. |

### Add Case / Add Step

- **Add Case** / **Add Step**: `qmp-btn qmp-btn-primary qmp-btn-sm` (or accent-mapped legacy purple), white text.
- **STEPS gap:** Header row must be `flex justify-between items-center mb-2` (8px gap) — same on Test Cases / new and Defects / new. Missing `mb-2` makes `+ Add Step` sit flush on `Remove`.

### Inputs

- Shared `Input` / `Select` / `Textarea` / `Field` in `src/components/ui/form-fields.tsx` — use these for new forms. Base `input`, `select`, `textarea` inside `.qmp-app` are also styled by `app.css` (13px, radius 8px, `--app-input-bg`, `--app-border-strong`, accent focus ring).
- `labelCls`: `text-[13px] font-medium text-[var(--app-text-2)]`; required marker `*` in `--app-danger`.
- Textareas: `resize-none overflow-hidden`, auto-grow via `onInput` (`height = auto; height = scrollHeight`), `rows=1..3` initial, no scrollbar.
- Auth inputs: `border-[#d8dee4] bg-white rounded px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]` (auth pages keep `.qauth` styling).

### Cards / Layout

- Page: `qmp-app flex h-screen bg-[#f5f7fb] dark:bg-[#101622]` (legacy roots) + `Sidebar` + `flex-1 flex flex-col overflow-hidden` + `Header` + `main flex-1 overflow-y-auto p-6`.
- Content: `w-full mx-auto` (detail / new) or `w-full max-w-none` (list / reports).
- Card: `.qmp-card` (`--app-surface`, 1px `--app-border`, radius 12px, subtle shadow). Legacy `bg-white dark:bg-[#182232] border ...` cards are remapped to the same tokens in `app.css`.
- Card header: `flex items-start justify-between px-5 py-4 border-b border-[var(--app-border)]`, title `text-sm font-semibold`, subtitle `text-xs text-[var(--app-muted)]`.
- Card body: `px-5 py-4 space-y-4` (detail) / `p-6 space-y-6` (new).
- Auth card: `w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6`, title `text-base font-bold text-slate-900`, subtitle `text-xs text-slate-500`.
- Landing: flat dark sections on `#05060f` with one accent colour; plain surfaces and a single raised preview panel — no glass cards, gradients, orbs or scroll animations.

### Font weights

- Page titles (outside card): normalized by `app.css` to 22px / 600 / -0.02em in the display face (Plus Jakarta Sans).
- Card headers: `text-sm font-semibold` (600) or `text-base font-bold` on legacy pages.
- Labels: `text-[13px] font-medium`.
- Body / inputs: `13px` regular (`--app-text` / `--app-text-2`), muted secondary text `--app-muted`.
- Do not use `font-medium` for page titles — 600/700 is the standard.

**Viewer UI:** Create, edit, delete, trash, export, save, and comment actions are hidden for viewers. This is a usability layer; write API routes enforce the same restriction on the server.

---

## Key Business Rules

1. **Coverage = Link Coverage (not execution)**
   ```
   Covered = ≥1 test case linked via test_case_requirements
   Coverage % = round(covered / total * 100)
   ```
   Reports, Dashboard, and Traceability all use this. Execution (`0 of 7 runs completed`) is separate.

2. **EMPTY = NONE**
   - A run / suite with 0 cases shows **0 cases, 0%**, never 100% or 1/1.
   - A clean run with only `TC-P1-001` shows **1/1**.

3. **Test Runs Project Filter = UNION**
   - A run matches a project filter if `run.project_id == filter` **OR** `suite.project_id == filter` **OR** `plan.project_id == filter`.
   - Fixes runs created from a suite showing under the wrong project.

4. **Test Case ↔ Requirement links live in the join table**
   - Never compute coverage from `test_cases.requirement_id`. Always use `/api/traceability` or `test_case_requirements`.

5. **Delete vs Remove**
   - **Delete** = permanently delete the entity (suite, case, project, etc.).
   - **Remove** = unlink from a parent (remove case from suite, remove step, remove requirement link). The child entity is kept and can be re-added.

6. **Save is explicit**
   - No auto-save. User clicks **Save Changes** / **Create** / **Add**. Saved banner confirms.

7. **Password rules are enforced on all password entry**
   - Sign Up, Reset Password, Update Password all use the same 8 / upper / lower / number / special rule + live feedback. No bypass via reset.

8. **Reset link is one-time**
   - Only the newest email works, each link works once. Expired / used links show the resend form.

9. **Copy-paste safety**
   - No raw SVG tags in pasted files (they get stripped by the editor). Use text glyphs (`🗑`, `!`, `←`) or Lucide components imported from `lucide-react`.

**Demo and oversight rules:** The public demo runs in a private sandbox cloned from the seeded Demo Workspace. Comments are hidden for viewers, audit entries record workspace activity, API keys are managed from Settings, and two-factor setup is disabled for the demo account.

---

## Folder Structure

```
src/
  app/
    (marketing)/  ← Landing route group: layout.tsx (landing fonts), page.tsx, landing.css
    layout.tsx  ← Root layout (theme script, providers, Toaster)
    login/  ← /login: layout.tsx (fonts + metadata), page.tsx → LoginScreen
    auth/
      login/  ← /auth/login: layout.tsx, page.tsx → LoginScreen
      signup/  ← /auth/signup: layout.tsx, page.tsx → SignupScreen
      forgot-password/  ← /auth/forgot-password: layout.tsx, page.tsx → ForgotPasswordScreen
      reset-password/page.tsx
      update-password/page.tsx
    dashboard/page.tsx
    projects/
      page.tsx
      new/page.tsx
      [id]/page.tsx
    milestones/
      page.tsx
      new/page.tsx
      [id]/page.tsx
    requirements/
      page.tsx
      new/page.tsx
      [id]/page.tsx
    test-plans/
      page.tsx
      new/page.tsx
      [id]/page.tsx
    test-suites/
      page.tsx
      new/page.tsx
      [id]/page.tsx
    test-cases/
      page.tsx
      new/page.tsx
      [id]/page.tsx
    test-runs/
      page.tsx
      new/page.tsx
      [id]/page.tsx
    defects/
      page.tsx
      new/page.tsx
      [id]/page.tsx
    traceability/page.tsx
    reports/page.tsx
    ai-assistant/page.tsx
    settings/
      page.tsx
      api-keys/page.tsx
    audit-log/page.tsx
    privacy/page.tsx
    terms/page.tsx
    icon.svg
    opengraph-image.png
    twitter-image.png
    api/
      ai-assistant/...
      api-keys/...
      audit-logs/route.ts
      auth/  ← sandbox-login and 2fa route handlers
      comments/route.ts
      dashboard/route.ts
      defects/...  ← includes [id]/restore
      health/route.ts
      milestones/...  ← includes [id]/restore
      organizations/...
      projects/...  ← includes [id]/restore
      releases/...  ← includes [id]/restore
      reports/route.ts
      requirements/...  ← includes [id]/restore
      test-cases/...  ← includes import, export, and [id]/restore
      test-executions/...
      test-plans/...  ← includes [id]/restore
      test-runs/...  ← includes [id]/executions and [id]/restore
      test-suites/...  ← includes [id]/cases and [id]/restore
      traceability/route.ts
      validate-key/route.ts
  components/
    auth/
      AuthShell.tsx  ← shared backdrop, top bar, card slot, AuthMissing, AuthSuccess
      LoginScreen.tsx  ← shared sign-in UI for /login and /auth/login
      SignupScreen.tsx  ← /auth/signup screen
      ForgotPasswordScreen.tsx  ← /auth/forgot-password screen
      login.css  ← .qauth-scoped dark single-column auth design
    dashboard/
      sidebar.tsx  ← QMP, Q logo w-10 h-10, no collapse button
      header.tsx
    ui/
      form-fields.tsx
      confirm-dialog.tsx
      # qmp-toast.tsx — REMOVED, do not re-add, use sonner directly
  lib/
    auth-fonts.ts  ← Inter + Plus Jakarta Sans for the login layouts
    supabase/
      route-client.ts
      browser-client.ts
    supabase.ts
docs/screenshots/  ← README screenshots
scripts/  ← screenshot and social-preview capture scripts
```

---

## Testing

### Automated

Commands: `npm test`, `npm run typecheck`, and `npx playwright test`.

- **Vitest:** 35 tests for API-key auth and policy, header search, Supabase env validation, and service client.
- **Playwright:** smoke and authentication specs in `tests/`. Use `PLAYWRIGHT_BASE_URL` for local or preview. External examples in `tests/demo/` are ignored.
- **Captures:** `node scripts/capture-screenshots.mjs` regenerates README screenshots through a private sandbox demo session. `node scripts/capture-og-image.mjs` regenerates the social preview image.

### Manual

- Use the app: Create Project → Requirement → Test Plan → Test Suite → Test Case → Test Run → Defect → Traceability → Reports. Verify counts match at each step.
- Auth manual: Sign Up with weak password → should show red rule → strong password → green `Strong password ✓` → create → Sign In → Forgot Password → check Inbox + Spam → click link → Reset Password with weak password → blocked → strong → success → Sign In with new password.
- Landing manual: Nav has Features / How it works anchors, language toggle, Sign in (`/login`) and Sign up (`/auth/signup`); hero has Try live sandbox demo + Create an account (`/auth/signup`) + See how it works (`#how-it-works`) and the static test-run preview; What you can do has 4 plain items; How it works has 3 steps + closing Create an account CTA + Sign in link; footer has brand, links and copyright; anchors scroll under the sticky nav; language toggle reloads in Finnish (EN / FI copy); no horizontal scroll at 320–1440px; reduced-motion disables the hover transitions and smooth scroll; page stays dark with light root theme.
- Auth pages manual (`/login`, `/auth/login`, `/auth/signup`, `/auth/forgot-password`): single-column layout with one QMP brand in the top bar, no marketing copy or preview card, card centred above the fold at 1280×720 (on short viewports Sign Up tightens spacing and field heights to fit the four fields without scrolling); show/hide password toggles work and update their labels; links keep the `?lang=<locale>` param (`Forgot password?`, `Create one`, `Create one` → `/auth/signup`, `Sign in` / `Return to sign in` → `/auth/login`); language toggle switches EN / FI copy and hrefs; invalid login shows the Sonner error toast; signup shows the red password rule / green `Strong password ✓`, rejects weak or mismatched passwords with a toast, and shows the confirmation panel (or lands on `/dashboard` with a session); forgot password shows the error toast on failure, and the success toast + confirmation panel + Spam note on success; pages stay dark in light root theme and have no horizontal scroll at 320–1440px; reduced-motion keeps everything visible with no animation.
- Sidebar manual: QMP brand mark + name/subtitle, grouped nav (OVERVIEW / WORKSPACE / TEST DESIGN / EXECUTION / INSIGHTS) with clear `.is-active` state, footer QMP v1.0; mobile drawer opens from the header menu button, closes on Escape / overlay / navigation; dark mode readable.
- App design-system manual: authenticated pages use `app.css` tokens — light and dark both readable; 22px page titles; 13px inputs/tables; accent primary buttons, secondary outline buttons, red destructive buttons; confirm dialogs use `.qmp-dialog` with Cancel first and Delete/Remove last; tables scroll horizontally inside their card on narrow widths without page-level horizontal scroll (390 / 768 / 1024 / 1440); header search dropdown, language menu, profile menu, and toasts styled consistently; no legacy `#667eea` bars or white-on-white headings.

### Playwright specs

- `tests/qmp-smoke.spec.ts`: login page smoke test.
- `tests/TC-001-login-valid.spec.ts`: valid login.
- `tests/TC-002-login-invalid.spec.ts`: invalid login.
- `tests/TC-004-login-otp.spec.ts`: OTP login.
- `tests/demo/`: external DemoBlaze examples, ignored by config.

### Type-check

```bash
npx tsc --noEmit
```

---

## Deployment

- **Vercel:** Production deploys from `main` through the Vercel 【entity-GitHub¦canonical_name=GitHub】 integration. Set the environment variables above in Vercel, with demo credentials and other secrets marked sensitive.
- **Supabase:** Run migrations from `supabase_migrations/` and enable Row Level Security on all tables. Configure Auth site URL and redirect URLs for the production domain. Update email templates with QMP wording and the Spam note.
- **【entity-GitHub¦canonical_name=GitHub】 Actions CI:** `.github/workflows/ci.yml` defines lint, type-check, build, unit-test, Playwright, and production-verification jobs on Node 24.
- **Database backups:** `.github/workflows/database-backup.yml` runs nightly at 02:17 UTC and stores encrypted backup artifacts for 90 days. It uses 【entity-GitHub¦canonical_name=GitHub】 secrets named `DATABASE_URL` and `BACKUP_PASSPHRASE`. A manual backup, decrypt, and restore-content test has passed.
- **Support email:** `support@anonmilo.org` forwards to the maintainer inbox through Cloudflare Email Routing.
- **Post-deploy checks:**
    1. Landing `/` loads in English and Finnish, with Try live sandbox demo, Create an account, and See how it works.
    2. Try live sandbox demo opens the seeded Demo Workspace as a read-only viewer without registration.
    3. Viewer can browse dashboard, cases, runs, defects, traceability, and reports. Write actions are hidden and write APIs reject changes.
    4. Owner sign-in still shows create, export, trash, save, and comment actions.
    5. `/api/health` returns an OK status.
    6. `/privacy` and `/terms` load.
    7. Browser tab shows the QMP favicon and link previews include the Open Graph image.

---

## What Is Implemented

- [x] Landing page simplification — calm flat dark page for small QA teams: hero ("Simple QA management for small teams") with static test-run preview, 4 plain "What you can do" items (Test cases, Test runs, Defects, Reports), 3 "How it works" steps with closing CTA, minimal footer; EN / FI copy; sticky flat nav with section anchors, language toggle, Sign in (`/login`) and Sign up (`/auth/signup`); responsive 320–1440px; reduced-motion support; former animated landing (orbs, scroll reveals, 4-tab product tour, 4 card feature grid, 5-step workflow + AI strip) removed
- [x] Authenticated app redesign (visual only) — shared design system in `src/app/app.css` scoped by `.qmp-app`; rewritten `globals.css`; new sidebar, header, search, language menu, form fields, status badges, confirm dialogs, toasts; redesigned dashboard, API keys settings, project/test-run filter bars, form action buttons, trash dialogs, step execution panel; light + dark tokens; responsive 390–1440px
- [x] Login page redesign — shared dark single-column `LoginScreen` for `/login` and `/auth/login`: top bar with brand, back-to-home and language toggle; centred glass form card with show/hide password, loading state, forgot-password and sign-up links; EN / FI copy under `auth.login.*`; responsive 320–1440px; reduced-motion support; auth logic unchanged
- [x] Sign Up and Forgot Password redesign — same dark `AuthShell` card layout as login: Sign Up with Full Name / Email / Password / Confirm Password, show/hide toggles, live password rules (red error / green `Strong password ✓`) and confirmation panel; Forgot Password with email field, Spam / Junk note, success toast + confirmation panel; EN / FI copy; responsive 320–1440px; auth behaviour unchanged
- [x] Auth unification (Sign In / Sign Up wording, centered Q header on Reset / Update Password, `QA Management Platform / Test Management for your team`)
- [x] Password rules on Sign Up, Reset Password, Update Password (8 / upper / lower / number / special + live red / green / hint, old `< 6` removed)
- [x] Forgot Password (Spam / Junk note in toast + green box + under button, centered header)
- [x] Reset Password (PKCE `token_hash` / `code` / `PASSWORD_RECOVERY`, no auto-redirect, one-time link, resend form, Spam note)
- [x] Update Password (same password rules, session check, resend link)
- [x] Sidebar QMP (renamed to fit one line, Q logo `w-10 h-10 text-xl`, no collapse button, dark mode white text)
- [x] Branding purple `#667eea` / `#5a6fd6` / `#eef2ff` across landing, auth, app; all New buttons purple; green kept only for Passed / success
- [x] Toasts: Sonner top-center `marginTop 72px`, no custom QMP toast, no Signed in toast
- [x] Auth (Supabase) + org / member roles
- [x] Dashboard with summary cards, recent runs, defects by status
- [x] Projects CRUD + detail (Save outside, Saved banner inside, Delete Bin)
- [x] Milestones CRUD
- [x] Requirements CRUD + linked cases / defects
- [x] Test Plans CRUD + milestone link + scope auto-grow
- [x] Test Suites CRUD + detail (Add Case, Remove solid red, Save outside, breadcrumb + title like Test Plans)
- [x] Test Cases CRUD + new (STEPS `mb-2` gap fix, buttons outside card half/half, Linked Requirements checkboxes, auto-grow steps)
- [x] Test Runs CRUD + Project filter (UNION) + EMPTY = NONE + results (Passed / Failed / Blocked / Not Executed)
- [x] Defects CRUD + Steps to Reproduce (`mb-2` reference) + severity / priority / status
- [x] Traceability (Requirements → Cases → Defects, Coverage from join table, 8/12 = 67%)
- [x] Reports (Coverage from Traceability, filtered by project, 11 · 64% for QA Management Platform, Defects by Status, Recent Runs)
- [x] AI Assistant (generate drafts from requirement)
- [x] Settings (Organization, Profile, Members, Preferences)
- [x] Shared UI conventions (Save outside, Saved subtle, Remove solid red, Delete Bin, breadcrumb + title, font-bold titles)
- [x] Dark mode (Tailwind `dark:`) across all pages
- [x] One-click live demo with a dedicated seeded Demo Workspace: 1 project, 6 requirements, 12 test cases, 1 test plan, 3 test suites, 1 test run, 12 executions, and 5 defects
- [x] Viewer read-only mode enforced in the UI and API routes, including hidden create, edit, delete, trash, export, and comment actions, plus redirects from direct create routes
- [x] Comments on test cases and defects, hidden for viewers
- [x] Two-factor authentication settings, disabled for the demo account
- [x] Audit log and API-key settings
- [x] Privacy Policy and Terms pages
- [x] Health endpoint, enforced Content Security Policy, rate limiting, and Sentry integration
- [x] Favicon, social preview image, README screenshots, and Playwright capture scripts
- [x] Nightly encrypted database backups with a tested decrypt and restore-content check
- [x] Support email forwarding

---

## Known Gaps / Roadmap

- [ ] **Email deliverability:** Decide on custom SMTP with a clean QMP domain in Resend and Supabase. Until then, reset emails may land in Spam, mitigated by in-app Spam notes.
- [ ] **REQ-107:** Needs full Title and Description text. It is currently a placeholder row with 0 linked cases.
- [ ] **Test Runs:** Bulk result entry, run cloning, and export to CSV / PDF.
- [ ] **Reports:** Export to CSV / PDF, trend charts over time, and execution coverage as a separate card from link coverage.
- [ ] **Defects:** Attachments / screenshots and Jira / 【entity-GitHub¦canonical_name=GitHub】 sync.
- [ ] **AI Assistant:** Save drafts directly as test cases with one click and bulk generation for a whole test plan.
- [ ] **Auth abuse controls:** Add captcha for sign-up and demo login. Rate limiting is already in place.
- [ ] **Two-factor login challenge:** Wire the existing `/api/auth/2fa/login-verify` endpoint into `LoginScreen`. Setup and disable are available in Settings, but sign-in does not yet prompt for a code.
- [ ] **Lint cleanup:** Resolve remaining ESLint errors so the CI lint job is a reliable gate.
- [ ] **Mobile and desktop polish:** Continue table, typography, and column-width refinement.
- [ ] **Tests:** Expand Playwright coverage for demo entry, viewer read-only behavior, and core CRUD workflows. Add unit tests for coverage and test-run filter rules.

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Reports shows `0%` but Traceability shows `67%` | Reports recomputed from `test_cases` rows instead of join table | Reports now uses `/api/traceability` rows (fixed). Re-deploy `src/app/reports/page.tsx`. |
| Test Run shows wrong project | Run filtered by `run.project_id` only | Use UNION: run OR suite OR plan `project_id` (fixed in Test Runs). |
| Run shows `1/1` when it should be `0/0` | Empty suite counted as 1 | Apply EMPTY = NONE: `total == 0 → 0%`, not `100%`. |
| Save banner is solid bright green | Old `bg-green-600 text-white` banner | Use subtle `bg-green-500/10 border-green-500/30 text-green-400` inside card. |
| Buttons are small / left-aligned | Using `FormActions` | Replace with explicit half/half `flex gap-2` + `flex-1` buttons outside card. |
| Buttons inside card | Buttons inside `<form>` inside card | Move `<form>` to wrap card + buttons, buttons in `flex gap-2 mt-4` below card. |
| STEPS gap different between Test Cases / Defects | Test Cases header missing `mb-2` | Header must be `flex justify-between items-center mb-2` on both. |
| Breadcrumb clips / duplicates title | `← Test Suites / Title` on one line + H1 inside card | Use two lines: `← Test Suites` + `h1` outside card, card header = `Test Suite Details`. |
| `401 Unauthorized` on API | No session / expired token | Re-login. Check `createRouteSupabaseClient()` + cookies. |
| `npx tsc` fails | Type mismatch / missing import | Fix types, remove unused `FormActions` import, re-run. |
| Password `12345` accepted on reset | Old `< 6` / `< 8` only check | All password pages now use full `passwordError` (8 / upper / lower / number / special). Re-deploy `signup`, `reset-password`, `update-password`. |
| Reset Password redirects to Dashboard, can't set new password | Page auto-redirects on session | Reset Password must NEVER auto-redirect. Recovery session is temporary. Remove `getSession → router.replace('/dashboard')` from that file. |
| Reset link says expired immediately | Used old email, or link already used | Only newest email works, each link works once. Request a new link, use it within minutes. |
| Reset email in Spam, not Inbox | Supabase default shared IP, no SPF / DKIM / DMARC for your domain | Expected. Check Spam + click Not Spam. Real fix: Resend custom SMTP with clean QMP domain, see [Authentication & Passwords](#authentication--passwords). Do not reuse a disposable-email domain. |
| Subtitle `Test Management for your team` not centered | Auth header still horizontal `flex items-center gap-3` | Use `flex flex-col items-center text-center`, Q on top, `mt-3 text-center` for title + subtitle. |
| New button still blue | Old `bg-qa-blue` / `bg-[#276fbf]` / `bg-[#3B82F6]` | Map all New buttons to `bg-[#667eea] hover:bg-[#5a6fd6]`. Check for `hover:hover` double-hover bug. |
| Toast at bottom / not centered | `Toaster` position wrong | `layout.tsx`: `Toaster position="top-center"`, `marginTop: 72px`. No custom `toast.custom` position needed. |
| Bracket classes missing after paste `[13px]` etc. | Terminal paste strips `[...]` | Paste full file in VS Code, not terminal. Verify `[#667eea]` classes still present after paste. |
| Sidebar shows `QA Management Platform` (too long, wraps) | Old sidebar brand | Sidebar brand is now `QMP` + Q logo `w-10 h-10`. Replace full sidebar file. |

### Demo login or viewer access looks wrong

- Check `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` are set as secret Production variables and that the demo user still has a viewer membership in the Demo Workspace.
- Viewer accounts cannot create, edit, delete, export, or comment by design.
- Check `/api/health` before debugging page-level errors.

---

## License

Internal / proprietary — QA Management Platform. Do not distribute without permission.

## Contributing

1. Branch from `main`.
2. Follow [Shared UI Conventions](#shared-ui-conventions).
3. Run `npx tsc --noEmit`.
4. Commit with `Area: what changed` message.
5. Open PR with screenshot for any UI change (especially Save / Delete / Remove / STEPS gap).
6. For any auth / password change, update **all three** password files (Sign Up, Reset, Update) with the same rule. Do not update only one.
7. For any email copy change, update **both** Forgot + Reset pages with the same Spam wording.
8. After push, check Vercel Ready + Incognito / localhost + Production. Do not paste patches in terminal — paste full files in VS Code, verify `[...]` classes survived.
