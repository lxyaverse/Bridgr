/**
 * Edge function auth logic tests
 *
 * verifyBriefOwnership is shared with the match-brief Deno edge function via
 * supabase/functions/_shared/auth.ts. HTTP-level scenarios are covered by Deno
 * integration tests in supabase/functions/tests/match-brief.test.ts (CI).
 */

import { describe, expect, it } from 'vitest'
import { verifyBriefOwnership } from '../supabase/functions/_shared/auth.ts'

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
    expect(verifyBriefOwnership('', '')).toBe(false)
  })
})
