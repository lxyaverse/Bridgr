# Bridgr — Backlog

## What's already done

| Area | Detail |
|---|---|
| DB schema + RLS | `freelancer_profiles`, `project_briefs`, `matches` tables; RLS on all four tables including public-read on freelancer profiles |
| Auth | Signup/login via Supabase Auth; role-stamped `profiles` row on signup; auth context with session + profile state |
| Real forms | `FreelancerProfileForm` and `ProjectBriefForm` write to Supabase (no mocks) |
| GitHub OAuth verification | `connectGitHub()` flow via `signInWithOAuth`; fetches commits (12 mo), repo count, top languages; stored as `github_stats jsonb` on `freelancer_profiles`; displayed on profile and in match results |
| Rules-based matching | Pure `matchFreelancers()` function — Skills 62% / Budget 22% / GitHub 16%; availability hard-filter; top-5 output; 14 passing tests |
| Edge function | `match-brief` Supabase Edge Function: JWT auth (401/403 on bad/missing/wrong-owner token), runs matching, upserts into `matches`, returns enriched results |
| Routing | React Router v7; `/`, `/dashboard/client`, `/dashboard/freelancer`, `/profile/:id`; `ProtectedRoute` guards with role redirect |
| Client dashboard | Lists all briefs with collapsible match cards; re-run matching; score breakdown; Create Contract button per match; contracts list with mini progress bars and AI summary headlines |
| Freelancer dashboard | Profile summary; availability toggle; matched briefs; contracts list with action-needed badge; payout details link |
| Public profile page | `/profile/:id` — no auth required; GitHub verification stats; 404 state |
| Contracts + milestones schema | `contracts`, `milestones`, `freelancer_payout_details` tables; full RLS (party-only visibility); migration `20260621000002_contracts_milestones.sql` |
| Milestone payments (mocked) | Full lifecycle: pending → funded → submitted → approved → paid / disputed; mock Razorpay via `lib/payments.ts`; test failure buttons for payment and payout paths |
| Contract creation + AI plan | `/contracts/new` — AI plan generator (mocked, content-aware) suggests milestones from brief text; client edits then creates; navigates to `/contracts/:id` |
| Payout details | `/payout-details` — freelancer stores UPI ID or bank account; isolated table; RazorpayX registration steps documented in code |
| AI project manager (mocked) | `lib/aiProjectManager.ts` — content-aware plan generation; deterministic progress summarization; both isolated for LLM wiring |
| Progress UI | Per-contract progress bar + AI summary on dashboards; full progress view + next-action prompt on contract page |

---

## Deferred features

### 1. Email confirmation UX

| | |
|---|---|
| **What** | "Check your email" screen shown after signup when Supabase's "Confirm email" setting is enabled. Currently the profile row may not exist yet if the user hasn't clicked the confirmation link, causing a blank dashboard. |
| **Why deferred** | Supabase "Confirm email" is currently **off** in the project settings. The bug doesn't exist until that's turned on. |
| **Trigger to build** | Before enabling email confirmation in production, or before inviting outside testers who won't know to check Supabase logs. |

---

### 2. LeetCode / Codeforces verification

| | |
|---|---|
| **What** | Additional build-in-public verification sources using the same pattern as GitHub OAuth: OAuth or API key flow → fetch stats → store structured data on `freelancer_profiles` → display on profile + feed into match score. |
| **Why deferred** | Additive, not core. GitHub verification alone is sufficient to validate the pattern end-to-end. |
| **Trigger to build** | Once GitHub verification is proven useful with real freelancer signups — i.e., when there's demand for additional signal beyond GitHub. |

---

### 3. Edge function E2E tests + CI

| | |
|---|---|
| **What** | `supabase functions test` wired into a CI pipeline (e.g. GitHub Actions) running against a shadow/test Supabase project. Would cover the five HTTP-level scenarios already documented in `tests/edge-function-auth.test.ts`: missing JWT → 401, bad JWT → 401, wrong owner → 403, correct owner + no freelancers → 200 `[]`, correct owner + matching freelancers → 200 with ranked results. |
| **Why deferred** | Team-development infrastructure, not user-facing. A solo developer can verify manually against the deployed function. |
| **Trigger to build** | Before adding a co-founder or collaborator who will be pushing code independently alongside the current developer. |

---

### 4. Wire in real Razorpay (payments + payouts)

| | |
|---|---|
| **What** | Replace `mockFundMilestone()` and `mockInitiatePayout()` in `lib/payments.ts` with real Razorpay Checkout (create order via Edge Function → open `window.Razorpay` → verify webhook signature → mark funded) and RazorpayX Payouts (create contact + fund account → POST payout → handle webhook state changes). The seams are clearly marked in `lib/payments.ts`. |
| **Why deferred** | Requires registered business entity + Razorpay KYC + RazorpayX activation. Currently operating pre-incorporation. |
| **Trigger to build** | Once a business entity is registered, a current account is open, and there is a real client + freelancer ready to transact. See `lib/payments.ts` header for the full 5-step integration checklist. |

---

### 5. Real-time match notifications

| | |
|---|---|
| **What** | Supabase Realtime subscriptions on the `matches` table so freelancers see new matches without a manual page refresh, and clients see match results appear as the engine runs. |
| **Why deferred** | UX polish, not core. Current flow (submit brief → results appear on same screen) is sufficient at low match volume. |
| **Trigger to build** | Once match volume is high enough that manual refresh feels slow, or once the freelancer dashboard is the primary surface for discovering new briefs. |

---

### 6. Wire in real LLM (AI project manager)

| | |
|---|---|
| **What** | Replace `mockGenerateProjectPlan()` in `lib/aiProjectManager.ts` with a real Anthropic/OpenAI API call via a Supabase Edge Function. The seam is clearly marked. `summarizeContractProgress()` can optionally also call the LLM for richer natural language (currently deterministic). |
| **Why deferred** | Adds API cost + latency without changing the UX until real users are using the system. Mock output is realistic enough to build and test the full UI. |
| **Trigger to build** | Once there are real contracts being created and clients find the mock suggestions genuinely useful. |

---

### 7. Dispute resolution workflow

| | |
|---|---|
| **What** | Currently disputes are a status + note field only — resolution is manual by the platform owner. A real workflow would include: a platform admin view of all disputed milestones, a resolution action (release to freelancer, refund to client, or split), and notifications to both parties. |
| **Why deferred** | Zero disputes until there are real contracts. Building a resolution workflow now is pure speculation. |
| **Trigger to build** | First time a real dispute is raised that the platform owner needs to resolve programmatically. |
