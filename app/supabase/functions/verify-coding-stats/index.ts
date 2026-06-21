import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { fetchCodeforcesStats, fetchLeetCodeStats } from '../_shared/coding-stats.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const authHeader = request.headers.get('Authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return Response.json(
      { error: 'Missing or malformed Authorization header. Expected: Bearer <jwt>' },
      { status: 401, headers: corsHeaders }
    )
  }

  const jwt = authHeader.replace('Bearer ', '').trim()
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''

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

  try {
    const body = await request.json().catch(() => ({}))
    const platform = body.platform as string | undefined
    const username = typeof body.username === 'string' ? body.username.trim() : ''

    if (!platform || !username) {
      return Response.json(
        { error: 'platform and username are required.' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (platform === 'leetcode') {
      const stats = await fetchLeetCodeStats(username)
      return Response.json({ platform, stats }, { headers: corsHeaders })
    }

    if (platform === 'codeforces') {
      const stats = await fetchCodeforcesStats(username)
      return Response.json({ platform, stats }, { headers: corsHeaders })
    }

    return Response.json({ error: 'platform must be "leetcode" or "codeforces".' }, { status: 400, headers: corsHeaders })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to verify coding profile.'
    return Response.json({ error: message }, { status: 422, headers: corsHeaders })
  }
})
