import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { formatCurrency, parseListField } from '@/lib/forms'
import { useAuth } from '@/lib/auth-context'
import { getDashboardPath } from '@/lib/auth-routes'
import { validateProjectBriefInput } from '@/lib/validators'

interface ProjectBriefRow {
  id: string
  title: string
  description: string
  required_skills: string[]
  budget_min: number
  budget_max: number
  timeline: string
  status: string
  created_at: string
}

interface MatchBreakdown {
  matchedSkills: string[]
  totalRequiredSkills: number
  skillScore: number
  budgetCompatible: boolean
  budgetScore: number
  availability: 'available' | 'unavailable'
  githubVerified: boolean
  githubScore: number
  explanation: string
}

interface RankedMatchRow {
  freelancerId: string
  // Name and githubLogin are optionally returned by the edge function directly.
  freelancerName?: string | null
  githubLogin?: string | null
  score: number
  breakdown: MatchBreakdown
}

// Resolved match augments the raw result with a human-readable name.
interface ResolvedMatch extends RankedMatchRow {
  freelancerName: string
  githubLogin?: string
}

export default function ProjectBriefForm({ onBriefCreated }: { onBriefCreated?: () => void }) {
  const { session, openLogin, profile } = useAuth()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [requiredSkills, setRequiredSkills] = useState('')
  const [budgetMin, setBudgetMin] = useState('')
  const [budgetMax, setBudgetMax] = useState('')
  const [timeline, setTimeline] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [latestBrief, setLatestBrief] = useState<ProjectBriefRow | null>(null)
  const [latestMatches, setLatestMatches] = useState<ResolvedMatch[]>([])

  useEffect(() => {
    if (!session?.user) {
      setLatestBrief(null)
      return
    }

    let active = true

    supabase
      .from('project_briefs')
      .select('id, title, description, required_skills, budget_min, budget_max, timeline, status, created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setLatestBrief(data as ProjectBriefRow | null)
      })

    return () => {
      active = false
    }
  }, [session])

  // Given raw match rows, resolve freelancer names.
  // The edge function now includes names in the response, so we only need to
  // query Supabase for any rows that are missing a name (graceful degradation).
  const resolveMatchNames = async (matches: RankedMatchRow[]): Promise<ResolvedMatch[]> => {
    if (matches.length === 0) return []

    const missingIds = matches.filter((m) => !m.freelancerName).map((m) => m.freelancerId)

    let extraNames = new Map<string, { name: string; github_login?: string }>()
    if (missingIds.length > 0) {
      const { data } = await supabase
        .from('freelancer_profiles')
        .select('id, name, github_stats')
        .in('id', missingIds)

      extraNames = new Map(
        (data ?? []).map((row) => [
          row.id,
          {
            name: row.name as string,
            github_login: (row.github_stats as { login?: string } | null)?.login,
          },
        ])
      )
    }

    return matches.map((match) => ({
      ...match,
      freelancerName:
        match.freelancerName ??
        extraNames.get(match.freelancerId)?.name ??
        `Freelancer #${match.freelancerId.slice(0, 6)}`,
      githubLogin:
        (match.githubLogin ?? extraNames.get(match.freelancerId)?.github_login) ?? undefined,
    }))
  }

  const handleSubmit = async () => {
    setStatusMessage('')

    if (!session?.user) {
      setStatusMessage('Please sign in first.')
      openLogin()
      return
    }

    if (profile?.role === 'freelancer') {
      setStatusMessage('Only client accounts can post project briefs.')
      return
    }

    const parsedBudgetMin = Number(budgetMin)
    const parsedBudgetMax = Number(budgetMax)
    const validationErrors = validateProjectBriefInput({
      title,
      description,
      requiredSkills,
      budgetMin: parsedBudgetMin,
      budgetMax: parsedBudgetMax,
      timeline,
    })

    if (validationErrors.length > 0) {
      setStatusMessage(validationErrors[0])
      return
    }

    setIsSubmitting(true)
    try {
      // 1. Insert the brief.
      const { data, error } = await supabase
        .from('project_briefs')
        .insert({
          user_id: session.user.id,
          title: title.trim(),
          description: description.trim(),
          required_skills: parseListField(requiredSkills),
          budget_min: parsedBudgetMin,
          budget_max: parsedBudgetMax,
          timeline: timeline.trim(),
          status: 'open',
        })
        .select('id, title, description, required_skills, budget_min, budget_max, timeline, status, created_at')
        .single()

      if (error) throw error

      setLatestBrief(data as ProjectBriefRow)

      // 2. Invoke the match-brief edge function with the user's JWT so the
      //    ownership check passes. session.access_token is the Supabase JWT.
      const { data: matchData, error: matchError } = await supabase.functions.invoke('match-brief', {
        body: { briefId: data.id },
        headers: { Authorization: `Bearer ${session.access_token}` },
      })

      if (matchError) throw matchError

      const rawMatches: RankedMatchRow[] = (matchData?.matches ?? []) as RankedMatchRow[]
      const resolved = await resolveMatchNames(rawMatches)
      setLatestMatches(resolved)

      const matchSummary =
        resolved.length > 0
          ? `Found ${resolved.length} ranked match${resolved.length > 1 ? 'es' : ''}.`
          : 'No matching freelancers found yet — try adding freelancer profiles.'

      setStatusMessage(`Project brief saved. ${matchSummary}`)
      onBriefCreated?.()
      setTitle('')
      setDescription('')
      setRequiredSkills('')
      setBudgetMin('')
      setBudgetMax('')
      setTimeline('')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Unable to save the project brief.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const scoreColor = (score: number) => {
    if (score >= 0.75) return 'text-emerald-400'
    if (score >= 0.5) return 'text-[#E8A045]'
    return 'text-rose-400'
  }

  if (session?.user && profile?.role === 'freelancer') {
    return (
      <div className="space-y-4 rounded-[24px] border border-white/10 bg-[#11131a] p-6 text-sm text-[#8A8780]">
        <p className="font-medium text-[#F0EEE8]">Clients only</p>
        <p>Project briefs can only be posted by client accounts.</p>
        <Link
          to={getDashboardPath('freelancer')}
          className="inline-flex rounded-lg border border-white/15 px-4 py-2 text-sm text-[#F0EEE8]"
        >
          Go to freelancer dashboard
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5 rounded-[24px] border border-white/10 bg-[#11131a] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.4),0_8px_24px_rgba(0,0,0,0.3)]">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045]">Post a project brief</p>
        <h3 className="font-display text-2xl text-[#F0EEE8]">Create a real client brief</h3>
        <p className="text-sm leading-6 text-[#8A8780]">This writes directly to Supabase and immediately runs the rules-based matching engine. Top 5 matched freelancers are shown below.</p>
      </div>

      {!session?.user ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-[#8A8780]">
          <p className="font-medium text-[#F0EEE8]">Sign in required</p>
          <p className="mt-1">Create an account and sign in before posting a brief.</p>
          <button className="mt-3 rounded-lg border border-white/15 px-4 py-2 text-sm text-[#F0EEE8]" onClick={openLogin}>Sign in</button>
        </div>
      ) : (
        <div className="space-y-4">
          {profile?.role && (
            <p className="text-xs uppercase tracking-[0.14em] text-[#55534F]">Signed in as {profile.role}</p>
          )}
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Project title</label>
            <input id="brief-title" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="E-commerce dashboard refactor" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Description</label>
            <textarea id="brief-description" className="min-h-28 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the scope, deliverables, and constraints." />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Required skills</label>
            <input id="brief-skills" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={requiredSkills} onChange={(event) => setRequiredSkills(event.target.value)} placeholder="React, TypeScript, PostgreSQL" />
            <p className="text-xs text-[#55534F]">Comma-separated. Skill overlap is weighted at 62% of the match score.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Budget min ($)</label>
              <input id="brief-budget-min" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" type="number" value={budgetMin} onChange={(event) => setBudgetMin(event.target.value)} placeholder="1500" />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Budget max ($)</label>
              <input id="brief-budget-max" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" type="number" value={budgetMax} onChange={(event) => setBudgetMax(event.target.value)} placeholder="3000" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Timeline</label>
            <input id="brief-timeline" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={timeline} onChange={(event) => setTimeline(event.target.value)} placeholder="2–3 weeks" />
          </div>
          <button
            id="brief-submit"
            className="w-full rounded-lg bg-[#E8A045] px-4 py-3 font-semibold text-[#0C0D11] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            onClick={handleSubmit}
          >
            {isSubmitting ? 'Saving brief & matching…' : 'Save brief + find matches'}
          </button>
        </div>
      )}

      <p className="min-h-6 text-sm text-[#8A8780]">{statusMessage}</p>

      {/* Latest saved brief */}
      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#E8A045]">Latest saved brief</p>
          <span className="text-xs text-[#55534F]">Live Supabase data</span>
        </div>
        {latestBrief ? (
          <div className="space-y-3">
            <h4 className="font-display text-lg text-[#F0EEE8]">{latestBrief.title}</h4>
            <p className="text-sm leading-6 text-[#8A8780]">{latestBrief.description}</p>
            <div className="flex flex-wrap gap-2">
              {latestBrief.required_skills.map((skill) => (
                <span key={skill} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-[#8A8780]">{skill}</span>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#55534F]">Budget</p>
                <p className="text-[#F0EEE8]">{formatCurrency(latestBrief.budget_min)} – {formatCurrency(latestBrief.budget_max)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#55534F]">Timeline</p>
                <p className="text-[#F0EEE8]">{latestBrief.timeline}</p>
              </div>
            </div>
            <p className="text-xs uppercase tracking-[0.12em] text-[#55534F]">Status: {latestBrief.status}</p>
          </div>
        ) : (
          <p className="text-sm text-[#8A8780]">No brief saved yet. Submit one to see the live database record here.</p>
        )}
      </div>

      {/* Ranked match results */}
      {latestMatches.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#E8A045]">Ranked matches</p>
            <span className="text-xs text-[#55534F]">Top {latestMatches.length} · real scores</span>
          </div>
          <div className="space-y-2">
            {latestMatches.map((match, index) => (
              <div key={match.freelancerId} className="rounded-lg border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs text-[#55534F] tabular-nums">#{index + 1}</span>
                    <div className="min-w-0">
                      <p className="font-medium text-[#F0EEE8] truncate">{match.freelancerName}</p>
                      {match.githubLogin && (
                        <p className="text-xs text-emerald-400">✓ @{match.githubLogin}</p>
                      )}
                    </div>
                  </div>
                  <p className={`font-mono text-lg font-bold tabular-nums flex-shrink-0 ${scoreColor(match.score)}`}>
                    {Math.round(match.score * 100)}%
                  </p>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#55534F]">
                  <span className={match.breakdown.budgetCompatible ? 'text-emerald-400/80' : 'text-rose-400/80'}>
                    {match.breakdown.budgetCompatible ? '✓ budget' : '✗ budget'}
                  </span>
                  <span>
                    {match.breakdown.matchedSkills.length}/{match.breakdown.totalRequiredSkills} skills
                  </span>
                  {match.breakdown.githubVerified && (
                    <span className="text-emerald-400/80">✓ GitHub verified</span>
                  )}
                </div>
                {match.breakdown.matchedSkills.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {match.breakdown.matchedSkills.map((skill) => (
                      <span key={skill} className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">{skill}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-[#55534F]">
            <p className="font-medium text-[#8A8780] mb-1">Score weights</p>
            <p>Skills: 62% · Budget: 22% · GitHub verified: 16%</p>
          </div>
        </div>
      )}
    </div>
  )
}
