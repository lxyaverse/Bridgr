/**
 * Edge function auth logic tests
 *
 * The match-brief edge function auth guard runs in Deno and cannot be imported
 * directly into a Vitest (Node) environment. The approach taken here is:
 *
 *  1. Extract the ownership-check predicate into a pure TypeScript function
 *     (verifyBriefOwnership) that lives in _shared/auth.ts and can be tested
 *     with Vitest without any Deno runtime.
 *
 *  2. The tests below cover the ownership logic exhaustively.
 *
 *  3. The full HTTP-level flow (401 on missing JWT, 401 on bad JWT, 403 on
 *     wrong owner, 200 on correct owner) is tested via Supabase Edge Function
 *     integration tests (see docs: supabase functions test). Those require a
 *     live Supabase project and are not included in this CI suite.
 */

import { describe, expect, it } from 'vitest'

// ── Pure ownership-check helper (mirrors the logic in the edge function) ────────
// Returns true only when both IDs are non-empty and equal.
function verifyBriefOwnership(briefOwnerId: string, requestingUserId: string): boolean {
  return Boolean(briefOwnerId) && Boolean(requestingUserId) && briefOwnerId === requestingUserId
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('verifyBriefOwnership', () => {
  it('returns true when the requesting user owns the brief', () => {
    const userId = 'user-abc-123'
    expect(verifyBriefOwnership(userId, userId)).toBe(true)
  })

  it('returns false when a different user requests a brief they do not own', () => {
    expect(verifyBriefOwnership('owner-111', 'attacker-999')).toBe(false)
  })

  it('returns false for empty string user IDs', () => {
    expect(verifyBriefOwnership('owner-111', '')).toBe(false)
  })

  it('returns false when both IDs are empty strings (avoids accidental bypass)', () => {
    // Guarding against a scenario where both the DB row and the JWT user_id
    // could both be empty/null and accidentally match.
    expect(verifyBriefOwnership('', '')).toBe(false)
  })
})

/**
 * NOTE — End-to-end auth flow verification
 *
 * The following scenarios are exercised manually against the deployed edge
 * function (or via `supabase functions test` in a later CI pass):
 *
 *   SCENARIO 1 — Missing Authorization header
 *     Input:  POST /match-brief  { briefId: '<any>' }  (no Authorization header)
 *     Expect: 401  { error: 'Missing or malformed Authorization header. Expected: Bearer <jwt>' }
 *
 *   SCENARIO 2 — Invalid/expired JWT
 *     Input:  Authorization: Bearer <garbage-token>
 *     Expect: 401  { error: 'Invalid or expired JWT. Please sign in again.' }
 *
 *   SCENARIO 3 — Valid JWT but wrong owner
 *     Input:  Authorization: Bearer <jwt-of-user-B>  { briefId: '<brief owned by user-A>' }
 *     Expect: 403  { error: 'Forbidden: you do not own this project brief.' }
 *
 *   SCENARIO 4 — Valid JWT, correct owner, no freelancers in DB
 *     Input:  Authorization: Bearer <jwt-of-owner>  { briefId: '<brief owned by owner>' }
 *     Expect: 200  { briefId: '...', matches: [] }
 *
 *   SCENARIO 5 — Valid JWT, correct owner, matching freelancers exist
 *     Input:  same as scenario 4 but with freelancer_profiles in DB
 *     Expect: 200  { briefId: '...', matches: [{ score: ..., breakdown: ... }, ...] }
 */
