/**
 * HTTP integration tests for the match-brief edge function.
 *
 * Requires a running local Supabase stack:
 *   supabase start
 *   supabase db reset
 *   deno test --allow-all supabase/functions/tests/
 *
 * In CI these run automatically after `supabase start`.
 */

import { assertEquals, assertExists } from 'https://deno.land/std@0.224.0/assert/mod.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? 'http://127.0.0.1:54321'
const ANON_KEY =
  Deno.env.get('SUPABASE_ANON_KEY') ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
const SERVICE_ROLE_KEY =
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'

const MATCH_BRIEF_URL = `${SUPABASE_URL}/functions/v1/match-brief`
const OWNER_EMAIL = 'match-owner@test.bridgr.local'
const ATTACKER_EMAIL = 'match-attacker@test.bridgr.local'
const TEST_PASSWORD = 'test-password-123'

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function getAccessToken(email: string): Promise<string> {
  const client = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password: TEST_PASSWORD,
  })
  if (error || !data.session) throw error ?? new Error(`No session for ${email}`)
  return data.session.access_token
}

async function ensureTestUsers(): Promise<{ ownerId: string; attackerId: string }> {
  for (const email of [OWNER_EMAIL, ATTACKER_EMAIL]) {
    const { data: existing } = await admin.auth.admin.listUsers()
    const found = existing.users.find((user) => user.email === email)
    if (!found) {
      await admin.auth.admin.createUser({
        email,
        password: TEST_PASSWORD,
        email_confirm: true,
        user_metadata: { role: 'client', full_name: email.split('@')[0] },
      })
    }
  }

  const { data: users } = await admin.auth.admin.listUsers()
  const owner = users.users.find((user) => user.email === OWNER_EMAIL)
  const attacker = users.users.find((user) => user.email === ATTACKER_EMAIL)
  assertExists(owner)
  assertExists(attacker)
  return { ownerId: owner.id, attackerId: attacker.id }
}

async function createBrief(ownerId: string) {
  const { data, error } = await admin
    .from('project_briefs')
    .insert({
      user_id: ownerId,
      title: 'Integration test brief',
      description: 'Needs React and TypeScript expertise.',
      required_skills: ['React', 'TypeScript'],
      budget_min: 50,
      budget_max: 100,
      timeline: '4 weeks',
      status: 'open',
    })
    .select('id')
    .single()

  if (error) throw error
  return data.id as string
}

async function seedFreelancer() {
  const { data: freelancerUser, error: userError } = await admin.auth.admin.createUser({
    email: `freelancer-${crypto.randomUUID()}@test.bridgr.local`,
    password: TEST_PASSWORD,
    email_confirm: true,
    user_metadata: { role: 'freelancer', full_name: 'Test Freelancer' },
  })
  if (userError || !freelancerUser.user) throw userError ?? new Error('Freelancer user missing')

  const { data: profile, error } = await admin
    .from('freelancer_profiles')
    .insert({
      user_id: freelancerUser.user.id,
      name: 'Test Freelancer',
      skill_tags: ['React', 'TypeScript'],
      portfolio_links: [],
      availability: 'available',
      expected_rate_min: 60,
      expected_rate_max: 90,
      bio: 'Integration test freelancer',
      github_stats: { login: 'test-dev', hasActivity: true, commitsLast12Months: 10, publicRepoCount: 3, topLanguages: [], verifiedAt: new Date().toISOString() },
    })
    .select('id')
    .single()

  if (error) throw error
  return profile.id as string
}

function postMatchBrief(body: Record<string, unknown>, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: ANON_KEY,
  }
  if (token) headers.Authorization = `Bearer ${token}`

  return fetch(MATCH_BRIEF_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

Deno.test('match-brief: 401 when Authorization header is missing', async () => {
  const response = await postMatchBrief({ briefId: '00000000-0000-0000-0000-000000000001' })
  assertEquals(response.status, 401)
})

Deno.test('match-brief: 401 when JWT is invalid', async () => {
  const response = await postMatchBrief(
    { briefId: '00000000-0000-0000-0000-000000000001' },
    'not-a-real-jwt'
  )
  assertEquals(response.status, 401)
})

Deno.test('match-brief: 400 when briefId is missing', async () => {
  await ensureTestUsers()
  const ownerToken = await getAccessToken(OWNER_EMAIL)
  const response = await postMatchBrief({}, ownerToken)
  assertEquals(response.status, 400)
})

Deno.test('match-brief: 404 when briefId does not exist', async () => {
  await ensureTestUsers()
  const ownerToken = await getAccessToken(OWNER_EMAIL)
  const response = await postMatchBrief(
    { briefId: '00000000-0000-0000-0000-000000000099' },
    ownerToken
  )
  assertEquals(response.status, 404)
})

Deno.test('match-brief: 403 when caller does not own the brief', async () => {
  const { ownerId } = await ensureTestUsers()
  const briefId = await createBrief(ownerId)
  const attackerToken = await getAccessToken(ATTACKER_EMAIL)

  const response = await postMatchBrief({ briefId }, attackerToken)
  assertEquals(response.status, 403)
})

Deno.test('match-brief: 200 with ranked matches for brief owner', async () => {
  const { ownerId } = await ensureTestUsers()
  const briefId = await createBrief(ownerId)
  await seedFreelancer()
  const ownerToken = await getAccessToken(OWNER_EMAIL)

  const response = await postMatchBrief({ briefId }, ownerToken)
  assertEquals(response.status, 200)

  const payload = await response.json()
  assertEquals(payload.briefId, briefId)
  assertExists(payload.matches)
  assertEquals(Array.isArray(payload.matches), true)
  assertEquals(payload.matches.length >= 1, true)
  assertEquals(typeof payload.matches[0].score, 'number')
})
