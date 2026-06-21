import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { matchFreelancers } from '../_shared/matching.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // ── Auth: extract and verify the caller's JWT ──────────────────────────────
  const authHeader = request.headers.get('Authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return Response.json(
      { error: 'Missing or malformed Authorization header. Expected: Bearer <jwt>' },
      { status: 401, headers: corsHeaders }
    )
  }

  const jwt = authHeader.replace('Bearer ', '').trim()
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''

  // Use the anon key + Bearer JWT to verify the token via Supabase Auth.
  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  })
  const { data: { user }, error: authError } = await authClient.auth.getUser()

  if (authError || !user) {
    return Response.json(
      { error: 'Invalid or expired JWT. Please sign in again.' },
      { status: 401, headers: corsHeaders }
    )
  }

  // ── Main logic: service-role client for DB operations ─────────────────────
  const supabase = createClient(supabaseUrl, serviceRoleKey)

  try {
    const body = await request.json().catch(() => ({}))
    const { briefId } = body
    if (!briefId) {
      return Response.json({ error: 'briefId is required' }, { status: 400, headers: corsHeaders })
    }

    // Fetch the brief — include user_id so we can verify ownership.
    const { data: brief, error: briefError } = await supabase
      .from('project_briefs')
      .select('id, user_id, title, description, required_skills, budget_min, budget_max, timeline')
      .eq('id', briefId)
      .single()

    if (briefError || !brief) {
      return Response.json({ error: 'Project brief not found.' }, { status: 404, headers: corsHeaders })
    }

    // ── Authorization: only the brief's owner may trigger matching ─────────
    // Also guard against accidental empty-string bypass.
    if (!brief.user_id || !user.id || brief.user_id !== user.id) {
      return Response.json(
        { error: 'Forbidden: you do not own this project brief.' },
        { status: 403, headers: corsHeaders }
      )
    }

    // Fetch all freelancer profiles (service role bypasses RLS).
    const { data: freelancers, error: freelancerError } = await supabase
      .from('freelancer_profiles')
      .select('id, user_id, name, skill_tags, portfolio_links, availability, expected_rate_min, expected_rate_max, bio, github_stats')

    if (freelancerError) {
      throw freelancerError
    }

    // Run pure rules-based matching (no I/O — deterministic and testable).
    const matches = matchFreelancers(brief, freelancers ?? [])

    // Persist results into the matches table.
    if (matches.length > 0) {
      const { error: insertError } = await supabase.from('matches').upsert(
        matches.map((match) => ({
          brief_id: brief.id,
          freelancer_id: match.freelancerId,
          score: match.score,
          score_breakdown: match.breakdown,
        })),
        { onConflict: 'brief_id,freelancer_id' }
      )

      if (insertError) {
        // Log but don't fail — callers still receive usable match results.
        console.error('matches upsert error:', insertError.message)
      }
    }

    // Enrich with freelancer names / GitHub handles for the response.
    const freelancerById = new Map(
      (freelancers ?? []).map((f) => [
        f.id,
        { name: f.name, githubLogin: (f.github_stats as { login?: string } | null)?.login ?? null },
      ])
    )

    const enrichedMatches = matches.map((match) => ({
      ...match,
      freelancerName: freelancerById.get(match.freelancerId)?.name ?? null,
      githubLogin: freelancerById.get(match.freelancerId)?.githubLogin ?? null,
    }))

    return Response.json({ briefId: brief.id, matches: enrichedMatches }, { headers: corsHeaders })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to match freelancers'
    return Response.json({ error: message }, { status: 500, headers: corsHeaders })
  }
})
