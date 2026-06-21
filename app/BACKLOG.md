# Bridgr — Backlog

## What's already done

| Area | Detail |
|---|---|
| DB schema + RLS | `freelancer_profiles`, `project_briefs`, `matches` tables; RLS on all four tables including public-read on freelancer profiles |
| Auth | Signup/login via Supabase Auth; role-stamped `profiles` row on signup; auth context with session + profile state |
| Email confirmation UX | "Check your email" screen after signup when confirm-email is ON; resend with cooldown; `/auth/callback` redirect to role dashboard; confirm-OFF flow unchanged |
| Real forms | `FreelancerProfileForm` and `ProjectBriefForm` write to Supabase (no mocks) |
| GitHub OAuth verification | `connectGitHub()` flow via `signInWithOAuth`; fetches commits (12 mo), repo count, top languages; stored as `github_stats jsonb` on `freelancer_profiles`; displayed on profile and in match results |
| LeetCode / Codeforces verification | Username-based verification via `verify-coding-stats` edge function (proxies public APIs); stored as `leetcode_stats` / `codeforces_stats` jsonb; badges on profile form + public profile page; does not affect matching weights |
| Rules-based matching | Pure `matchFreelancers()` function — Skills 62% / Budget 22% / GitHub 16%; availability hard-filter; top-5 output; 14 passing tests |
| Edge function | `match-brief` Supabase Edge Function: JWT auth (401/403 on bad/missing/wrong-owner token), runs matching, upserts into `matches`, returns enriched results |
| Edge function CI tests | Deno HTTP integration tests in `supabase/functions/tests/match-brief.test.ts`; GitHub Actions workflow runs Vitest + local `supabase start` + Deno tests on push/PR |
| Real-time match notifications | Supabase Realtime on `matches` table; client + freelancer dashboards live-update match lists without refresh; subscriptions cleaned up on unmount |
| Routing | React Router v7; `/`, `/auth/callback`, `/dashboard/client`, `/dashboard/freelancer`, `/profile/:id`; `ProtectedRoute` guards with role redirect |
| Client dashboard | Lists all briefs with collapsible match cards; re-run matching; score breakdown; Create Contract button per match; contracts list with mini progress bars and AI summary headlines |
| Freelancer dashboard | Profile summary; availability toggle; matched briefs; contracts list with action-needed badge; payout details link |
| Public profile page | `/profile/:id` — no auth required; GitHub + LeetCode + Codeforces verification stats; 404 state |
| Contracts + milestones schema | `contracts`, `milestones`, `freelancer_payout_details` tables; full RLS (party-only visibility); migration `20260621000002_contracts_milestones.sql` |
| Milestone payments (mocked) | Full lifecycle: pending → funded → submitted → approved → paid / disputed; mock Razorpay via `lib/payments.ts`; test failure buttons for payment and payout paths |
| Contract creation + AI plan | `/contracts/new` — AI plan generator (mocked, content-aware) suggests milestones from brief text; client edits then creates; navigates to `/contracts/:id` |
| Payout details | `/payout-details` — freelancer stores UPI ID or bank account; isolated table; RazorpayX registration steps documented in code |
| AI project manager (mocked) | `lib/aiProjectManager.ts` — content-aware plan generation; deterministic progress summarization; both isolated for LLM wiring |
| Progress UI | Per-contract progress bar + AI summary on dashboards; full progress view + next-action prompt on contract page |

---

## Deferred features

### 1. Wire in real Razorpay (payments + payouts)

| | |
|---|---|
| **What** | Replace `mockFundMilestone()` and `mockInitiatePayout()` in `lib/payments.ts` with real Razorpay Checkout (create order via Edge Function → open `window.Razorpay` → verify webhook signature → mark funded) and RazorpayX Payouts (create contact + fund account → POST payout → handle webhook state changes). The seams are clearly marked in `lib/payments.ts`. |
| **Why deferred** | Requires registered business entity + Razorpay KYC + RazorpayX activation. Currently operating pre-incorporation. |
| **Trigger to build** | Once a business entity is registered, a current account is open, and there is a real client + freelancer ready to transact. See `lib/payments.ts` header for the full 5-step integration checklist. |

---

### 2. Wire in real LLM (AI project manager)

| | |
|---|---|
| **What** | Replace `mockGenerateProjectPlan()` in `lib/aiProjectManager.ts` with a real Anthropic/OpenAI API call via a Supabase Edge Function. The seam is clearly marked. `summarizeContractProgress()` can optionally also call the LLM for richer natural language (currently deterministic). |
| **Why deferred** | Adds API cost + latency without changing the UX until real users are using the system. Mock output is realistic enough to build and test the full UI. |
| **Trigger to build** | Once there are real contracts being created and clients find the mock suggestions genuinely useful. |

---

### 3. Dispute resolution workflow

| | |
|---|---|
| **What** | Currently disputes are a status + note field only — resolution is manual by the platform owner. A real workflow would include: a platform admin view of all disputed milestones, a resolution action (release to freelancer, refund to client, or split), and notifications to both parties. |
| **Why deferred** | Zero disputes until there are real contracts. Building a resolution workflow now is pure speculation. |
| **Trigger to build** | First time a real dispute is raised that the platform owner needs to resolve programmatically. |

---

## Manual setup notes

| Item | Action required |
|---|---|
| Email confirmation | In Supabase Dashboard → Authentication → URL Configuration: set Site URL and add `https://your-domain/auth/callback` to Redirect URLs |
| Realtime | Run migration `20260621000003_coding_stats_realtime.sql` (adds `matches` to `supabase_realtime` publication). Verify Realtime is enabled for the project. |
| Edge functions | Deploy `match-brief` and `verify-coding-stats` via `supabase functions deploy` |
| CI edge tests | GitHub Actions uses local `supabase start` — no shadow cloud project required. Docker must be available on GitHub-hosted runners (default). |
| LeetCode/Codeforces | Stats fetched server-side via edge function to avoid browser CORS; requires deployed `verify-coding-stats` function |
