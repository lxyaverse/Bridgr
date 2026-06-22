import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DashboardShell from '@/components/DashboardShell'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency } from '@/lib/forms'
import { generateProjectPlan, type SuggestedMilestone } from '@/lib/aiProjectManager'

interface Brief {
  id: string
  title: string
  description: string
  required_skills: string[]
  budget_min: number
  budget_max: number
  timeline: string
}

interface FreelancerProfile {
  id: string
  name: string
  skill_tags: string[]
  expected_rate_min: number
  expected_rate_max: number
}

interface MilestoneInput {
  title: string
  description: string
  amount: string
  due_date: string
}

export default function CreateContractPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Read briefId + freelancerId from URL params (passed from client dashboard)
  const briefId = searchParams.get('briefId') ?? ''
  const freelancerId = searchParams.get('freelancerId') ?? ''

  const [brief, setBrief] = useState<Brief | null>(null)
  const [freelancer, setFreelancer] = useState<FreelancerProfile | null>(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)

  const [milestones, setMilestones] = useState<MilestoneInput[]>([
    { title: '', description: '', amount: '', due_date: '' },
  ])

  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiPlan, setAiPlan] = useState<SuggestedMilestone[] | null>(null)
  const [aiPlanSummary, setAiPlanSummary] = useState('')
  const [aiPlanIsFallback, setAiPlanIsFallback] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  // ── Load brief + freelancer ──────────────────────────────────────────────────

  useEffect(() => {
    if (!briefId || !freelancerId || !session?.user) return
    let mounted = true

    const load = async () => {
      const [{ data: b }, { data: f }] = await Promise.all([
        supabase
          .from('project_briefs')
          .select('id, title, description, required_skills, budget_min, budget_max, timeline')
          .eq('id', briefId)
          .eq('user_id', session.user.id)   // only the owner can create a contract
          .single(),
        supabase
          .from('freelancer_profiles')
          .select('id, name, skill_tags, expected_rate_min, expected_rate_max')
          .eq('id', freelancerId)
          .single(),
      ])

      if (!mounted) return
      if (!b || !f) {
        setLoadError('Brief or freelancer profile not found.')
      } else {
        setBrief(b as Brief)
        setFreelancer(f as FreelancerProfile)
      }
      setLoading(false)
    }

    load()
    return () => { mounted = false }
  }, [briefId, freelancerId, session])

  // ── AI plan generation ───────────────────────────────────────────────────────

  const handleGeneratePlan = async () => {
    if (!brief) return
    setAiGenerating(true)
    setAiError('')
    setAiPlan(null)
    setAiPlanSummary('')
    setAiPlanIsFallback(false)

    try {
      const plan = await generateProjectPlan(
        brief.title,
        brief.description,
        brief.required_skills,
        brief.budget_max,
      )

      setAiPlan(plan.milestones)
      setAiPlanSummary(plan.planSummary)
      setAiPlanIsFallback(plan.isFallback ?? false)
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate project plan.')
    } finally {
      setAiGenerating(false)
    }
  }

  const handleApplyPlan = () => {
    if (!aiPlan) return
    const today = new Date()
    setMilestones(
      aiPlan.map((m) => {
        const due = new Date(today)
        due.setDate(due.getDate() + m.suggestedDueDays)
        return {
          title: m.title,
          description: m.description,
          amount: String(m.suggestedAmount),
          due_date: due.toISOString().split('T')[0],
        }
      })
    )
    setAiPlan(null)
  }

  // ── Milestone editing ────────────────────────────────────────────────────────

  const updateMilestone = (index: number, field: keyof MilestoneInput, value: string) => {
    setMilestones((prev) => prev.map((m, i) => i === index ? { ...m, [field]: value } : m))
  }

  const addMilestone = () => {
    setMilestones((prev) => [...prev, { title: '', description: '', amount: '', due_date: '' }])
  }

  const removeMilestone = (index: number) => {
    setMilestones((prev) => prev.filter((_, i) => i !== index))
  }

  const totalAmount = milestones.reduce((s, m) => s + (Number(m.amount) || 0), 0)

  // Warn when milestones total is outside the brief budget range.
  const budgetMismatch = brief && totalAmount > 0 && (
    totalAmount < brief.budget_min || totalAmount > brief.budget_max
  )

  // ── Contract submission ──────────────────────────────────────────────────────

  const handleCreate = async () => {
    setSubmitError('')

    // Validate milestones
    if (milestones.some((m) => !m.title.trim() || !m.amount || Number(m.amount) <= 0)) {
      setSubmitError('All milestones need a title and a positive amount.')
      return
    }
    if (totalAmount <= 0) {
      setSubmitError('Total amount must be greater than zero.')
      return
    }
    if (!session?.user || !brief || !freelancer) return

    setSubmitting(true)
    try {
      // 1. Insert contract
      const { data: contract, error: contractError } = await supabase
        .from('contracts')
        .insert({
          brief_id: brief.id,
          client_id: session.user.id,
          freelancer_id: freelancer.id,
          total_amount: totalAmount,
          status: 'active',
        })
        .select('id')
        .single()

      if (contractError) throw contractError

      // 2. Insert milestones
      const { error: msError } = await supabase.from('milestones').insert(
        milestones.map((m) => ({
          contract_id: contract.id,
          title: m.title.trim(),
          description: m.description.trim(),
          amount: Number(m.amount),
          due_date: m.due_date || null,
          status: 'pending',
        }))
      )

      if (msError) throw msError

      navigate(`/contracts/${contract.id}`)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create contract.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <DashboardShell title="Create Contract">
        <div className="flex items-center justify-center py-24">
          <span className="text-sm text-[#55534F]">Loading…</span>
        </div>
      </DashboardShell>
    )
  }

  if (loadError || !brief || !freelancer) {
    return (
      <DashboardShell title="Create Contract">
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          {loadError || 'Missing brief or freelancer ID. Navigate here from a match result.'}
        </div>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell
      title="Create Contract"
      subtitle={`${brief.title} × ${freelancer.name}`}
    >
      <div className="mx-auto max-w-3xl space-y-6">

        {/* Contract overview */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6">
          <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045] mb-3">
            Contract summary
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#55534F]">Project</p>
              <p className="mt-0.5 font-medium text-[#F0EEE8]">{brief.title}</p>
            </div>
            <div>
              <p className="text-xs text-[#55534F]">Freelancer</p>
              <p className="mt-0.5 font-medium text-[#F0EEE8]">{freelancer.name}</p>
            </div>
            <div>
              <p className="text-xs text-[#55534F]">Brief budget</p>
              <p className="mt-0.5 font-medium text-[#F0EEE8]">
                {formatCurrency(brief.budget_min)} – {formatCurrency(brief.budget_max)}
              </p>
            </div>
          </div>
        </section>

        {/* AI plan generator */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045] mb-1">
                AI project planner
              </p>
              <p className="text-sm text-[#8A8780]">
                Generate a suggested milestone breakdown from your brief. Review and edit before applying.
              </p>
            </div>
            <button
              onClick={handleGeneratePlan}
              disabled={aiGenerating}
              className="flex-shrink-0 rounded-lg border border-white/10 px-4 py-2 text-sm text-[#F0EEE8] transition hover:border-white/20 hover:bg-white/5 disabled:opacity-50"
            >
              {aiGenerating ? 'Generating plan…' : '✦ Generate plan'}
            </button>
          </div>

          {aiGenerating && (
            <p className="mt-4 text-sm text-[#8A8780]">
              Analyzing your brief and drafting milestones — this usually takes 10–30 seconds.
            </p>
          )}

          {aiError && (
            <div className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              {aiError}
            </div>
          )}

          {/* Fallback plan warning */}
          {aiPlanIsFallback && aiPlan && (
            <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
              <p className="font-medium mb-1">⚠ AI Planner Temporarily Unavailable</p>
              <p className="text-xs text-amber-300/80">
                The AI project planner is offline right now. We've generated a standard template
                plan based on your budget. Please review and adjust the milestones to fit your project.
              </p>
            </div>
          )}

          {aiPlan && (
            <div className="mt-4 space-y-3">
              {aiPlanSummary && (
                <p className="text-sm text-[#8A8780] leading-6">{aiPlanSummary}</p>
              )}
              <div className="space-y-2">
                {aiPlan.map((m, i) => (
                  <div key={i} className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-[#F0EEE8] text-sm">{m.title}</p>
                        <p className="mt-0.5 text-xs text-[#8A8780] line-clamp-2">{m.description}</p>
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <p className="font-mono text-sm text-[#E8A045]">{formatCurrency(m.suggestedAmount)}</p>
                        <p className="text-xs text-[#55534F]">{m.suggestedDueDays}d</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={handleApplyPlan}
                className="w-full rounded-lg bg-[#E8A045]/10 border border-[#E8A045]/20 px-4 py-2.5 text-sm font-medium text-[#E8A045] transition hover:bg-[#E8A045]/15"
              >
                Apply this plan to milestones →
              </button>
            </div>
          )}
        </section>

        {/* Milestones editor */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045]">
              Milestones
            </p>
            <p className="text-sm text-[#8A8780]">
              Total: <span className="font-medium text-[#F0EEE8]">{formatCurrency(totalAmount)}</span>
            </p>
          </div>

          <div className="space-y-4">
            {milestones.map((m, i) => (
              <div key={i} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium text-[#8A8780]">Milestone {i + 1}</p>
                  {milestones.length > 1 && (
                    <button
                      onClick={() => removeMilestone(i)}
                      className="text-xs text-[#55534F] transition hover:text-rose-400"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  <input
                    id={`milestone-title-${i}`}
                    className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-[#F0EEE8] outline-none focus:border-white/25"
                    placeholder="Milestone title"
                    value={m.title}
                    onChange={(e) => updateMilestone(i, 'title', e.target.value)}
                  />
                  <textarea
                    id={`milestone-desc-${i}`}
                    className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-[#F0EEE8] outline-none focus:border-white/25 min-h-16"
                    placeholder="What should be delivered? (optional)"
                    value={m.description}
                    onChange={(e) => updateMilestone(i, 'description', e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-[#55534F]">Amount ($)</label>
                      <input
                        id={`milestone-amount-${i}`}
                        type="number"
                        min="1"
                        className="mt-1 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-[#F0EEE8] outline-none focus:border-white/25"
                        placeholder="500"
                        value={m.amount}
                        onChange={(e) => updateMilestone(i, 'amount', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#55534F]">Due date (optional)</label>
                      <input
                        id={`milestone-due-${i}`}
                        type="date"
                        className="mt-1 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-[#F0EEE8] outline-none focus:border-white/25"
                        value={m.due_date}
                        onChange={(e) => updateMilestone(i, 'due_date', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={addMilestone}
            className="mt-4 w-full rounded-lg border border-dashed border-white/10 py-2.5 text-sm text-[#55534F] transition hover:border-white/20 hover:text-[#8A8780]"
          >
            + Add milestone
          </button>
        </section>

        {/* Budget mismatch warning */}
        {budgetMismatch && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
            <p className="font-medium mb-0.5">⚠ Budget mismatch</p>
            <p className="text-xs text-amber-300/80">
              Your milestone total ({formatCurrency(totalAmount)}) is outside the brief's budget range
              ({formatCurrency(brief!.budget_min)} – {formatCurrency(brief!.budget_max)}).
              Adjust your milestone amounts before creating the contract.
            </p>
          </div>
        )}

        {/* Error + submit */}
        {submitError && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {submitError}
          </div>
        )}

        <button
          id="create-contract-submit"
          onClick={handleCreate}
          disabled={submitting}
          className="w-full rounded-xl bg-[#E8A045] py-3.5 text-base font-semibold text-[#0C0D11] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Creating contract…' : `Create contract · ${formatCurrency(totalAmount)}`}
        </button>

        <p className="text-center text-xs text-[#55534F]">
          Once created, both parties can view the contract. The client funds each milestone individually.
        </p>
      </div>
    </DashboardShell>
  )
}
