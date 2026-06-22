import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardShell from '@/components/DashboardShell'
import ProjectBriefForm from '@/components/forms/ProjectBriefForm'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency } from '@/lib/forms'
import type { MatchBreakdown } from '@/lib/matching'
import { summarizeContractProgress } from '@/lib/aiProjectManager'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Brief {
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

interface StoredMatch {
  id: string
  freelancer_id: string
  score: number
  score_breakdown: MatchBreakdown
  freelancer_profiles: {
    id: string
    name: string
    github_stats: {
      login?: string
      publicRepoCount?: number
      commitsLast12Months?: number
      topLanguages?: Array<{ language: string; bytes: number }>
      hasActivity?: boolean
    } | null
  } | null
}

interface BriefWithMatches {
  brief: Brief
  matches: StoredMatch[]
  loading: boolean
  error: string | null
}

interface ClientContract {
  id: string
  total_amount: number
  status: string
  created_at: string
  project_briefs: { title: string } | null
  freelancer_profiles: { name: string } | null
  milestones: Array<{ status: string; amount: number; title: string }>
}

// ── Score helpers ──────────────────────────────────────────────────────────────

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

// ── Match card ─────────────────────────────────────────────────────────────────

function MatchCard({ match, briefId }: { match: StoredMatch; briefId: string }) {
  const fp = match.freelancer_profiles
  const bd = match.score_breakdown

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4 transition hover:border-white/[0.12] hover:bg-white/[0.05]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-medium text-[#F0EEE8] truncate">
              {fp?.name ?? `Freelancer #${match.freelancer_id.slice(0, 6)}`}
            </p>
            {fp?.github_stats?.hasActivity && (
              <span className="flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                ✓ GitHub
              </span>
            )}
          </div>
          {fp?.github_stats?.login && (
            <p className="mt-0.5 text-xs text-emerald-400/80">@{fp.github_stats.login}</p>
          )}
        </div>
        <ScoreBadge score={match.score} />
      </div>

      {/* Score breakdown */}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#55534F]">
        <span className={bd.budgetCompatible ? 'text-emerald-400/80' : 'text-rose-400/80'}>
          {bd.budgetCompatible ? '✓' : '✗'} budget
        </span>
        <span>
          {bd.matchedSkills.length}/{bd.totalRequiredSkills} skills
        </span>
        {bd.githubVerified && (
          <span className="text-emerald-400/80">✓ verified</span>
        )}
      </div>

      {/* Matched skill pills */}
      {bd.matchedSkills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {bd.matchedSkills.map((s) => (
            <span
              key={s}
              className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300"
            >
              {s}
            </span>
          ))}
        </div>
      )}

      {/* GitHub stats inline */}
      {fp?.github_stats?.hasActivity && (
        <div className="mt-2 rounded-lg border border-emerald-500/15 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-300/80">
          {fp.github_stats.commitsLast12Months ?? 0} commits · {fp.github_stats.publicRepoCount ?? 0} repos
          {fp.github_stats.topLanguages?.slice(0, 2).map((l) => ` · ${l.language}`)}
        </div>
      )}

      {/* Profile link + Create contract */}
      {fp?.id && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link
            to={`/profile/${fp.id}`}
            className="text-xs text-[#8A8780] underline underline-offset-2 transition hover:text-[#F0EEE8]"
          >
            View profile →
          </Link>
          <Link
            to={`/contracts/new?briefId=${briefId}&freelancerId=${fp.id}`}
            className="rounded-lg bg-[#E8A045]/10 border border-[#E8A045]/20 px-3 py-1 text-xs font-medium text-[#E8A045] transition hover:bg-[#E8A045]/15"
          >
            Create contract →
          </Link>
        </div>
      )}
    </div>
  )
}

// ── Brief card ─────────────────────────────────────────────────────────────────

function BriefCard({
  item,
  onRunMatching,
}: {
  item: BriefWithMatches
  onRunMatching: (briefId: string) => void
}) {
  const { brief, matches, loading, error } = item
  const [open, setOpen] = useState(true)

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#11131a] shadow-[0_1px_3px_rgba(0,0,0,0.4),0_8px_24px_rgba(0,0,0,0.3)]">
      {/* Brief header */}
      <button
        className="flex w-full items-start justify-between gap-4 p-5 text-left"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-lg font-semibold text-[#F0EEE8] truncate">
              {brief.title}
            </h2>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                brief.status === 'open'
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-white/5 text-[#55534F]'
              }`}
            >
              {brief.status}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-[#55534F]">
            <span>{formatCurrency(brief.budget_min)} – {formatCurrency(brief.budget_max)}</span>
            <span>{brief.timeline}</span>
            <span>{new Date(brief.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {matches.length > 0 && (
            <span className="text-xs text-[#55534F]">{matches.length} match{matches.length > 1 ? 'es' : ''}</span>
          )}
          <span className="text-[#55534F] text-sm">{open ? '▲' : '▼'}</span>
        </div>
      </button>

      {open && (
        <div className="border-t border-white/[0.05] px-5 pb-5 pt-4">
          {/* Skills */}
          <div className="mb-4 flex flex-wrap gap-1.5">
            {brief.required_skills.map((s) => (
              <span key={s} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-[#8A8780]">
                {s}
              </span>
            ))}
          </div>

          {/* Matches section */}
          <div className="flex items-center justify-between mb-3">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#E8A045]">
              {loading ? 'Loading matches…' : `Top matches (${matches.length})`}
            </p>
            <button
              onClick={() => onRunMatching(brief.id)}
              disabled={loading}
              className="rounded-lg border border-white/10 px-3 py-1 text-xs text-[#8A8780] transition hover:border-white/20 hover:text-[#F0EEE8] disabled:opacity-40"
            >
              {loading ? 'Matching…' : 'Re-run matching'}
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          {matches.length === 0 && !loading && !error && (
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-6 text-center">
              <p className="text-sm text-[#55534F]">No matches yet.</p>
              <p className="mt-1 text-xs text-[#55534F]">
                Click "Re-run matching" to find freelancers for this brief.
              </p>
            </div>
          )}

          {matches.length > 0 && (
            <div className="space-y-2">
              {matches.map((m) => (
                <MatchCard key={m.id} match={m} briefId={brief.id} />
              ))}
            </div>
          )}

          {/* Score weights legend */}
          {matches.length > 0 && (
            <p className="mt-3 text-xs text-[#55534F]">
              Score weights: Skills 62% · Budget 22% · GitHub 16%
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function ClientDashboard() {
  const { session } = useAuth()
  const [items, setItems] = useState<BriefWithMatches[]>([])
  const [contracts, setContracts] = useState<ClientContract[]>([])
  const [contractsLoading, setContractsLoading] = useState(true)
  const [pageLoading, setPageLoading] = useState(true)

  // Fetch stored matches for a brief from the matches table.
  const fetchMatches = useCallback(async (briefId: string): Promise<StoredMatch[]> => {
    const { data } = await supabase
      .from('matches')
      .select(`
        id,
        freelancer_id,
        score,
        score_breakdown,
        freelancer_profiles (
          id,
          name,
          github_stats
        )
      `)
      .eq('brief_id', briefId)
      .order('score', { ascending: false })
      .limit(5)

    return (data ?? []) as unknown as StoredMatch[]
  }, [])

  // Call the edge function to run matching and persist results, then refresh.
  const runMatching = useCallback(
    async (briefId: string) => {
      if (!session?.access_token) return

      setItems((prev) =>
        prev.map((item) =>
          item.brief.id === briefId ? { ...item, loading: true, error: null } : item
        )
      )

      try {
        const { data, error } = await supabase.functions.invoke('match-brief', {
          body: { briefId },
          headers: { Authorization: `Bearer ${session.access_token}` },
        })

        if (error) throw error
        if (data?.error) throw new Error(data.error)

        // Refresh from the matches table to get the freelancer join.
        const fresh = await fetchMatches(briefId)
        setItems((prev) =>
          prev.map((item) =>
            item.brief.id === briefId ? { ...item, matches: fresh, loading: false } : item
          )
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Matching failed.'
        setItems((prev) =>
          prev.map((item) =>
            item.brief.id === briefId ? { ...item, loading: false, error: msg } : item
          )
        )
      }
    },
    [session, fetchMatches]
  )

  // Initial load: fetch all briefs + their existing matches in parallel.
  const loadBriefs = useCallback(async () => {
    if (!session?.user) return

    setPageLoading(true)

    const { data: briefs } = await supabase
      .from('project_briefs')
      .select('id, title, description, required_skills, budget_min, budget_max, timeline, status, created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })

    const briefList = (briefs ?? []) as Brief[]

    setItems(briefList.map((b) => ({ brief: b, matches: [], loading: true, error: null })))
    setPageLoading(false)

    await Promise.all(
      briefList.map(async (b) => {
        const matches = await fetchMatches(b.id)
        setItems((prev) =>
          prev.map((item) =>
            item.brief.id === b.id ? { ...item, matches, loading: false } : item
          )
        )
      })
    )
  }, [session, fetchMatches])

  useEffect(() => {
    if (!session?.user) return

    let mounted = true

    const load = async () => {
      await loadBriefs()
      if (!mounted) return
    }

    load()
    return () => { mounted = false }
  }, [session, loadBriefs])

  // Realtime: refresh match lists when new rows are inserted/updated (RLS-scoped).
  useEffect(() => {
    if (!session?.user) return

    const channel = supabase
      .channel(`client-matches-${session.user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches' },
        async (payload) => {
          const briefId = (payload.new as { brief_id?: string } | null)?.brief_id
            ?? (payload.old as { brief_id?: string } | null)?.brief_id
          if (!briefId) return

          const matches = await fetchMatches(briefId)
          setItems((prev) =>
            prev.map((item) =>
              item.brief.id === briefId ? { ...item, matches, loading: false } : item
            )
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [session, fetchMatches])

  // Load contracts the client has created.
  useEffect(() => {
    if (!session?.user) return
    let mounted = true
    setContractsLoading(true)

    supabase
      .from('contracts')
      .select(`
        id, total_amount, status, created_at,
        project_briefs ( title ),
        freelancer_profiles ( name ),
        milestones ( status, amount, title )
      `)
      .eq('client_id', session.user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!mounted) return
        setContracts((data ?? []) as unknown as ClientContract[])
        setContractsLoading(false)
      })

    return () => { mounted = false }
  }, [session])

  return (
    <DashboardShell
      title="My Projects"
      subtitle="All briefs you've posted, with live match rankings from the matching engine."
    >
      {pageLoading ? (
        <div className="flex items-center justify-center py-24">
          <span className="text-sm text-[#55534F]">Loading your briefs…</span>
        </div>
      ) : items.length === 0 ? (
        <div className="space-y-8">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 py-16 text-center">
            <p className="font-display text-xl text-[#F0EEE8]">No project briefs yet</p>
            <p className="mt-2 max-w-md text-sm text-[#55534F]">
              Post your first brief below to start finding matched freelancers.
            </p>
          </div>
          <ProjectBriefForm onBriefCreated={loadBriefs} />
        </div>
      ) : (
        <div className="space-y-8">
          <div className="space-y-5">
            {items.map((item) => (
              <BriefCard key={item.brief.id} item={item} onRunMatching={runMatching} />
            ))}
          </div>
          <section>
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.15em] text-[#55534F]">
              Post another brief
            </p>
            <ProjectBriefForm onBriefCreated={loadBriefs} />
          </section>
        </div>
      )}

      {/* Contracts section */}
      <div className="mt-12">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#F0EEE8]">Contracts</h2>
          <span className="font-mono text-xs text-[#55534F]">{contracts.length} total</span>
        </div>

        {contractsLoading ? (
          <div className="flex items-center justify-center py-10">
            <span className="text-sm text-[#55534F]">Loading contracts…</span>
          </div>
        ) : contracts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center">
            <p className="text-sm text-[#55534F]">No contracts yet.</p>
            <p className="mt-1 text-xs text-[#55534F]">Select a freelancer from a match result to create a contract.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {contracts.map((c) => {
              const summary = summarizeContractProgress(
                (c.milestones ?? []).map((m) => ({ status: m.status, title: m.title, amount: m.amount }))
              )
              return (
                <Link
                  key={c.id}
                  to={`/contracts/${c.id}`}
                  className="block rounded-2xl border border-white/[0.07] bg-[#11131a] p-5 transition hover:border-white/[0.12]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#F0EEE8] text-sm truncate">
                        {c.project_briefs?.title ?? 'Contract'}
                      </p>
                      <p className="mt-0.5 text-xs text-[#55534F]">
                        {c.freelancer_profiles?.name ?? '—'} · {formatCurrency(c.total_amount)}
                      </p>
                      <p className="mt-1 text-xs text-[#8A8780]">{summary.headline}</p>
                    </div>
                    <div className="flex-shrink-0 flex items-center gap-2">
                      {summary.needsAttention && (
                        <span className="rounded-full border border-[#E8A045]/30 bg-[#E8A045]/10 px-2 py-0.5 text-xs text-[#E8A045]">
                          review needed
                        </span>
                      )}
                      <span className={`rounded-full border px-2 py-0.5 text-xs ${
                        c.status === 'active'
                          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                          : 'border-white/10 bg-white/5 text-[#55534F]'
                      }`}>{c.status}</span>
                    </div>
                  </div>
                  {/* Mini progress bar */}
                  {(c.milestones?.length ?? 0) > 0 && (
                    <div className="mt-3 flex gap-1 h-1 rounded-full overflow-hidden">
                      {(c.milestones ?? []).map((m, i) => (
                        <div
                          key={i}
                          className={`flex-1 ${
                            m.status === 'paid' ? 'bg-emerald-500' :
                            m.status === 'approved' ? 'bg-emerald-400' :
                            m.status === 'submitted' ? 'bg-[#E8A045]' :
                            m.status === 'funded' ? 'bg-blue-500' :
                            m.status === 'disputed' ? 'bg-rose-500' : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
