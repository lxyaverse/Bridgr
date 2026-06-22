import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardShell from '@/components/DashboardShell'
import FreelancerProfileForm from '@/components/forms/FreelancerProfileForm'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency } from '@/lib/forms'
import type { MatchBreakdown } from '@/lib/matching'

// ── Types ─────────────────────────────────────────────────────────────────────

interface GitHubStats {
  login?: string
  publicRepoCount?: number
  commitsLast12Months?: number
  topLanguages?: Array<{ language: string; bytes: number }>
  hasActivity?: boolean
  verifiedAt?: string
}

interface FreelancerProfile {
  id: string
  name: string
  bio: string
  skill_tags: string[]
  portfolio_links: string[]
  availability: 'available' | 'unavailable'
  expected_rate_min: number
  expected_rate_max: number
  github_stats: GitHubStats | null
}

interface MatchedBrief {
  matchId: string
  score: number
  breakdown: MatchBreakdown
  brief: {
    id: string
    title: string
    description: string
    required_skills: string[]
    budget_min: number
    budget_max: number
    timeline: string
    status: string
  }
}

interface ActiveContract {
  id: string
  total_amount: number
  status: string
  created_at: string
  project_briefs: { title: string } | null
  milestones: Array<{ status: string }>
}

function scoreColor(score: number) {
  if (score >= 0.75) return '#4CAF82'
  if (score >= 0.5) return '#E8A045'
  return '#E05252'
}

function ScoreBadge({ score }: { score: number }) {
  const pct = Math.round(score * 100)
  const color = scoreColor(score)
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums"
      style={{ background: `${color}22`, color, border: `1px solid ${color}44` }}
    >
      {pct}%
    </span>
  )
}

// ── Profile summary card ───────────────────────────────────────────────────────

function ProfileCard({
  profile,
  onToggleAvailability,
  toggling,
}: {
  profile: FreelancerProfile
  onToggleAvailability: () => void
  toggling: boolean
}) {
  const gh = profile.github_stats

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.4)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045] mb-1">
            Your Profile
          </p>
          <h2 className="font-display text-2xl font-bold text-[#F0EEE8]">{profile.name}</h2>
          {profile.bio && (
            <p className="mt-1 max-w-lg text-sm text-[#8A8780] leading-6">{profile.bio}</p>
          )}
        </div>

        {/* Availability toggle */}
        <div className="flex flex-col items-end gap-2">
          <p className="text-xs text-[#55534F]">Availability</p>
          <button
            onClick={onToggleAvailability}
            disabled={toggling}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
              profile.availability === 'available'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/15'
                : 'border-white/10 bg-white/5 text-[#8A8780] hover:border-white/20'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                profile.availability === 'available' ? 'bg-emerald-400' : 'bg-[#55534F]'
              }`}
            />
            {toggling ? 'Updating…' : profile.availability === 'available' ? 'Available' : 'Unavailable'}
          </button>
          <p className="text-xs text-[#55534F]">
            {profile.availability === 'available'
              ? 'You appear in match results'
              : 'Hidden from all matches'}
          </p>
        </div>
      </div>

      {/* Skills */}
      <div className="mt-4">
        <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[#55534F]">Skills</p>
        <div className="flex flex-wrap gap-1.5">
          {profile.skill_tags.length > 0 ? (
            profile.skill_tags.map((s) => (
              <span
                key={s}
                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-[#8A8780]"
              >
                {s}
              </span>
            ))
          ) : (
            <span className="text-xs text-[#55534F]">No skills added yet.</span>
          )}
        </div>
      </div>

      {/* Rate */}
      <div className="mt-4 flex flex-wrap gap-6 text-sm">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-[#55534F]">Rate</p>
          <p className="text-[#F0EEE8]">
            {formatCurrency(profile.expected_rate_min)} – {formatCurrency(profile.expected_rate_max)}/hr
          </p>
        </div>
        {profile.portfolio_links.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-[#55534F]">Portfolio</p>
            <div className="flex flex-wrap gap-2">
              {profile.portfolio_links.slice(0, 3).map((link) => (
                <a
                  key={link}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#8A8780] underline underline-offset-2 hover:text-[#F0EEE8]"
                >
                  {new URL(link).hostname}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* GitHub stats */}
      {gh?.hasActivity ? (
        <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/8 p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-emerald-400">✓</span>
            <p className="text-sm font-medium text-emerald-300">GitHub Verified — @{gh.login}</p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-emerald-300/70">
            <span>{gh.commitsLast12Months ?? 0} commits (12 mo)</span>
            <span>{gh.publicRepoCount ?? 0} public repos</span>
            {gh.topLanguages && gh.topLanguages.length > 0 && (
              <span>Top: {gh.topLanguages.slice(0, 3).map((l) => l.language).join(', ')}</span>
            )}
          </div>
          {gh.verifiedAt && (
            <p className="mt-1 text-xs text-emerald-300/40">
              Verified {new Date(gh.verifiedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-sm text-[#55534F]">
          GitHub not connected — connect from your profile section on the landing page to boost match rankings.
        </div>
      )}
    </div>
  )
}

// ── Matched brief card ─────────────────────────────────────────────────────────

function MatchedBriefCard({ item }: { item: MatchedBrief }) {
  const { brief, score, breakdown } = item

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-5 transition hover:border-white/[0.12]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-base font-semibold text-[#F0EEE8] truncate">
            {brief.title}
          </h3>
          <p className="mt-1 text-xs text-[#55534F]">
            {formatCurrency(brief.budget_min)} – {formatCurrency(brief.budget_max)} · {brief.timeline}
          </p>
        </div>
        <ScoreBadge score={score} />
      </div>

      <p className="mt-2 text-sm text-[#8A8780] line-clamp-2">{brief.description}</p>

      {/* Required skills */}
      <div className="mt-3 flex flex-wrap gap-1">
        {brief.required_skills.map((s) => {
          const isMatched = breakdown.matchedSkills.includes(s)
          return (
            <span
              key={s}
              className={`rounded-full px-2 py-0.5 text-xs ${
                isMatched
                  ? 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
                  : 'border border-white/10 bg-white/5 text-[#55534F]'
              }`}
            >
              {s}
            </span>
          )
        })}
      </div>

      {/* Match breakdown */}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#55534F]">
        <span className={breakdown.budgetCompatible ? 'text-emerald-400/80' : 'text-rose-400/80'}>
          {breakdown.budgetCompatible ? '✓' : '✗'} budget fit
        </span>
        <span>
          {breakdown.matchedSkills.length}/{breakdown.totalRequiredSkills} skills matched
        </span>
        {breakdown.githubVerified && (
          <span className="text-emerald-400/80">✓ GitHub boost applied</span>
        )}
      </div>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function FreelancerDashboard() {
  const { session } = useAuth()
  const [profile, setProfile] = useState<FreelancerProfile | null>(null)
  const [matchedBriefs, setMatchedBriefs] = useState<MatchedBrief[]>([])
  const [contracts, setContracts] = useState<ActiveContract[]>([])
  const [pageLoading, setPageLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [noProfile, setNoProfile] = useState(false)

  const load = useCallback(async () => {
    if (!session?.user) return
    setPageLoading(true)

    // 1. Load freelancer profile.
    const { data: fp } = await supabase
      .from('freelancer_profiles')
      .select('id, name, bio, skill_tags, portfolio_links, availability, expected_rate_min, expected_rate_max, github_stats')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (!fp) {
      setNoProfile(true)
      setProfile(null)
      setPageLoading(false)
      return
    }

    setNoProfile(false)
    setProfile(fp as FreelancerProfile)

    // 2. Load matches where this freelancer appears.
    const { data: matchRows } = await supabase
      .from('matches')
      .select(`
        id,
        score,
        score_breakdown,
        project_briefs (
          id,
          title,
          description,
          required_skills,
          budget_min,
          budget_max,
          timeline,
          status
        )
      `)
      .eq('freelancer_id', fp.id)
      .order('score', { ascending: false })

    const mapped: MatchedBrief[] = ((matchRows ?? []) as unknown as Array<{
      id: string
      score: number
      score_breakdown: MatchBreakdown
      project_briefs: MatchedBrief['brief'] | null
    }>)
      .filter((r) => r.project_briefs !== null)
      .map((r) => ({
        matchId: r.id,
        score: r.score,
        breakdown: r.score_breakdown,
        brief: r.project_briefs!,
      }))

    setMatchedBriefs(mapped)

    // 3. Load contracts for this freelancer.
    const { data: contractRows } = await supabase
      .from('contracts')
      .select(`
        id, total_amount, status, created_at,
        project_briefs ( title ),
        milestones ( status )
      `)
      .eq('freelancer_id', fp.id)
      .order('created_at', { ascending: false })

    setContracts((contractRows ?? []) as unknown as ActiveContract[])
    setPageLoading(false)
  }, [session])

  useEffect(() => { load() }, [load])

  // Realtime: refresh when this freelancer is matched to a new brief.
  useEffect(() => {
    if (!profile?.id) return

    const channel = supabase
      .channel(`freelancer-matches-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `freelancer_id=eq.${profile.id}`,
        },
        () => {
          load()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [profile?.id, load])

  const handleToggleAvailability = async () => {
    if (!session?.user || !profile) return
    setToggling(true)
    const next = profile.availability === 'available' ? 'unavailable' : 'available'
    const { error } = await supabase
      .from('freelancer_profiles')
      .update({ availability: next })
      .eq('user_id', session.user.id)

    if (!error) {
      setProfile((p) => p ? { ...p, availability: next } : p)
    }
    setToggling(false)
  }

  if (pageLoading) {
    return (
      <DashboardShell title="My Dashboard">
        <div className="flex items-center justify-center py-24">
          <span className="text-sm text-[#55534F]">Loading your profile…</span>
        </div>
      </DashboardShell>
    )
  }

  if (noProfile) {
    return (
      <DashboardShell title="My Dashboard">
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="text-center">
            <p className="font-display text-xl text-[#F0EEE8]">Create your freelancer profile</p>
            <p className="mt-2 text-sm text-[#55534F]">
              Your profile powers matching against client briefs. Add skills, rates, and verification below.
            </p>
          </div>
          <FreelancerProfileForm onSaved={load} />
        </div>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell
      title="My Dashboard"
      subtitle="Your profile summary and the briefs you've been matched to."
    >
      <div className="space-y-8">
        {/* Profile summary */}
        {profile && (
          <ProfileCard
            profile={profile}
            onToggleAvailability={handleToggleAvailability}
            toggling={toggling}
          />
        )}

        {/* Matched briefs */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#F0EEE8]">
              Briefs you've been matched to
            </h2>
            <span className="font-mono text-xs text-[#55534F]">{matchedBriefs.length} total</span>
          </div>

          {matchedBriefs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
              <p className="text-sm text-[#55534F]">No matches yet.</p>
              <p className="mt-1 text-xs text-[#55534F]">
                Matches appear here when clients run the matching engine and you qualify.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {matchedBriefs.map((item) => (
                <MatchedBriefCard key={item.matchId} item={item} />
              ))}
            </div>
          )}
        </section>

        {/* Active contracts */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#F0EEE8]">Active contracts</h2>
            <Link
              to="/payout-details"
              className="text-xs text-[#8A8780] underline underline-offset-2 hover:text-[#F0EEE8]"
            >
              Payout details →
            </Link>
          </div>
          {contracts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center">
              <p className="text-sm text-[#55534F]">No contracts yet.</p>
              <p className="mt-1 text-xs text-[#55534F]">A client will create a contract once they choose you from a match result.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {contracts.map((c) => {
                const total = c.milestones?.length ?? 0
                const paid = c.milestones?.filter((m) => m.status === 'paid').length ?? 0
                const needsAction = c.milestones?.some((m) => m.status === 'funded') ?? false
                return (
                  <Link
                    key={c.id}
                    to={`/contracts/${c.id}`}
                    className="block rounded-2xl border border-white/[0.07] bg-[#11131a] p-5 transition hover:border-white/[0.12]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-[#F0EEE8] text-sm">
                          {c.project_briefs?.title ?? 'Contract'}
                        </p>
                        <p className="mt-0.5 text-xs text-[#55534F]">
                          {formatCurrency(c.total_amount)} · {paid}/{total} milestones paid
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {needsAction && (
                          <span className="rounded-full border border-[#E8A045]/30 bg-[#E8A045]/10 px-2 py-0.5 text-xs text-[#E8A045]">
                            action needed
                          </span>
                        )}
                        <span className={`rounded-full border px-2 py-0.5 text-xs ${
                          c.status === 'active' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-white/10 bg-white/5 text-[#55534F]'
                        }`}>{c.status}</span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        {/* Score weights info */}
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-5 py-4 text-xs text-[#55534F]">
          <p className="mb-1 font-medium text-[#8A8780]">How your match score is calculated</p>
          <p>Skills overlap: 62% · Budget compatibility: 22% · GitHub activity: 16%</p>
          <p className="mt-1">
            {profile?.github_stats?.hasActivity
              ? '✓ GitHub boost is active on your profile.'
              : 'Connect GitHub from the landing page to gain the 16% verification boost.'}
          </p>
        </div>
      </div>
    </DashboardShell>
  )
}
