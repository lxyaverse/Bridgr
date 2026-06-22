import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import DashboardShell from '@/components/DashboardShell'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency } from '@/lib/forms'
import {
  mockFundMilestone,
  mockInitiatePayout,
  setForcePaymentFailure,
  setForcePayoutFailure,
} from '@/lib/payments'
import { summarizeContractProgress } from '@/lib/aiProjectManager'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Contract {
  id: string
  brief_id: string
  client_id: string
  freelancer_id: string
  total_amount: number
  status: 'active' | 'completed' | 'cancelled'
  created_at: string
  project_briefs: { title: string; description: string } | null
  freelancer_profiles: { id: string; name: string; user_id: string } | null
}

interface Milestone {
  id: string
  contract_id: string
  title: string
  description: string
  amount: number
  status: 'pending' | 'funded' | 'submitted' | 'approved' | 'paid' | 'disputed'
  due_date: string | null
  razorpay_order_id: string | null
  razorpay_payment_id: string | null
  razorpay_payout_id: string | null
  payout_error: string | null
  dispute_note: string | null
  created_at: string
}

// ── Status display helpers ─────────────────────────────────────────────────────

const STATUS_LABEL: Record<Milestone['status'], string> = {
  pending: 'Pending funding',
  funded: 'Funded — in progress',
  submitted: 'Submitted for review',
  approved: 'Approved',
  paid: 'Paid ✓',
  disputed: 'Disputed',
}

const STATUS_COLORS: Record<Milestone['status'], string> = {
  pending: 'border-white/10 bg-white/5 text-[#55534F]',
  funded: 'border-blue-500/20 bg-blue-500/10 text-blue-300',
  submitted: 'border-amber-500/20 bg-amber-500/10 text-[#E8A045]',
  approved: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
  paid: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  disputed: 'border-rose-500/20 bg-rose-500/10 text-rose-300',
}

// ── Progress bar ───────────────────────────────────────────────────────────────

function ProgressBar({ milestones }: { milestones: Milestone[] }) {
  const total = milestones.length
  if (total === 0) return null

  return (
    <div className="flex gap-1 h-2 rounded-full overflow-hidden">
      {milestones.map((m) => {
        const color = m.status === 'paid' ? 'bg-emerald-500' : 'bg-white/10'
        return <div key={m.id} className={`flex-1 ${color} transition-all duration-500`} />
      })}
    </div>
  )
}

// ── Milestone card ────────────────────────────────────────────────────────────

function MilestoneCard({
  milestone,
  isClient,
  isFreelancer,
  onAction,
}: {
  milestone: Milestone
  isClient: boolean
  isFreelancer: boolean
  onAction: (milestoneId: string, action: string, payload?: string) => void
}) {
  const [disputeNote, setDisputeNote] = useState('')
  const [showDisputeInput, setShowDisputeInput] = useState(false)
  const [acting, setActing] = useState(false)

  const act = async (action: string, payload?: string) => {
    setActing(true)
    await onAction(milestone.id, action, payload)
    setActing(false)
    setShowDisputeInput(false)
    setDisputeNote('')
  }

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium text-[#F0EEE8] text-sm">{milestone.title}</p>
          {milestone.description && (
            <p className="mt-0.5 text-xs text-[#8A8780] line-clamp-2">{milestone.description}</p>
          )}
          {milestone.due_date && (
            <p className="mt-1 text-xs text-[#55534F]">
              Due {new Date(milestone.due_date).toLocaleDateString()}
            </p>
          )}
        </div>
        <div className="flex-shrink-0 text-right">
          <p className="font-mono text-base font-bold text-[#F0EEE8]">{formatCurrency(milestone.amount)}</p>
          <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-xs ${STATUS_COLORS[milestone.status]}`}>
            {STATUS_LABEL[milestone.status]}
          </span>
        </div>
      </div>

      {/* Mock IDs for transparency */}
      {(milestone.razorpay_payment_id || milestone.razorpay_payout_id) && (
        <div className="mt-2 rounded-md bg-white/[0.03] px-3 py-2 text-xs text-[#55534F] space-y-0.5">
          {milestone.razorpay_payment_id && (
            <p>Payment: <span className="font-mono">{milestone.razorpay_payment_id}</span></p>
          )}
          {milestone.razorpay_payout_id && (
            <p>Payout: <span className="font-mono">{milestone.razorpay_payout_id}</span></p>
          )}
        </div>
      )}

      {/* Payout error banner */}
      {milestone.payout_error && (
        <div className="mt-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          ⚠ Payout failed: {milestone.payout_error}
        </div>
      )}

      {/* Dispute note */}
      {milestone.dispute_note && (
        <div className="mt-2 rounded-lg border border-rose-500/15 bg-rose-500/8 px-3 py-2 text-xs text-rose-300">
          Dispute: {milestone.dispute_note}
        </div>
      )}

      {/* Action buttons */}
      <div className="mt-4 flex flex-wrap gap-2">
        {/* CLIENT: fund a pending milestone */}
        {isClient && milestone.status === 'pending' && (
          <>
            <button
              onClick={() => act('fund')}
              disabled={acting}
              className="rounded-lg bg-[#E8A045] px-4 py-2 text-xs font-semibold text-[#0C0D11] transition hover:brightness-110 disabled:opacity-50"
            >
              {acting ? 'Processing…' : 'Fund milestone'}
            </button>
            {/* Test failure path */}
            <button
              onClick={() => { setForcePaymentFailure(true); act('fund') }}
              disabled={acting}
              className="rounded-lg border border-rose-500/20 px-3 py-2 text-xs text-rose-400 transition hover:border-rose-500/40"
            >
              Test failure
            </button>
          </>
        )}

        {/* FREELANCER: mark funded milestone as submitted */}
        {isFreelancer && milestone.status === 'funded' && (
          <button
            onClick={() => act('submit')}
            disabled={acting}
            className="rounded-lg border border-[#E8A045]/30 bg-[#E8A045]/10 px-4 py-2 text-xs font-medium text-[#E8A045] transition hover:bg-[#E8A045]/15 disabled:opacity-50"
          >
            {acting ? 'Submitting…' : 'Mark as submitted'}
          </button>
        )}

        {/* CLIENT: approve or dispute a submitted milestone */}
        {isClient && milestone.status === 'submitted' && (
          <>
            <button
              onClick={() => act('approve')}
              disabled={acting}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {acting ? 'Approving…' : 'Approve & pay freelancer'}
            </button>
            {/* Test payout failure */}
            <button
              onClick={() => { setForcePayoutFailure(true); act('approve') }}
              disabled={acting}
              className="rounded-lg border border-rose-500/20 px-3 py-2 text-xs text-rose-400 transition hover:border-rose-500/40"
            >
              Test payout failure
            </button>
            {!showDisputeInput && (
              <button
                onClick={() => setShowDisputeInput(true)}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs text-[#55534F] transition hover:text-[#8A8780]"
              >
                Raise dispute
              </button>
            )}
          </>
        )}

        {/* Dispute input for freelancer on funded milestone */}
        {isFreelancer && milestone.status === 'funded' && !showDisputeInput && (
          <button
            onClick={() => setShowDisputeInput(true)}
            className="rounded-lg border border-white/10 px-3 py-2 text-xs text-[#55534F] transition hover:text-[#8A8780]"
          >
            Raise dispute
          </button>
        )}

        {/* Retry payout if it failed */}
        {isClient && milestone.status === 'approved' && milestone.payout_error && (
          <button
            onClick={() => act('retry-payout')}
            disabled={acting}
            className="rounded-lg border border-[#E8A045]/30 bg-[#E8A045]/10 px-4 py-2 text-xs font-medium text-[#E8A045] transition hover:bg-[#E8A045]/15 disabled:opacity-50"
          >
            {acting ? 'Retrying…' : 'Retry payout'}
          </button>
        )}
      </div>

      {/* Dispute note input */}
      {showDisputeInput && milestone.status !== 'disputed' && (
        <div className="mt-3 space-y-2">
          <textarea
            className="w-full rounded-md border border-rose-500/20 bg-rose-500/5 px-3 py-2 text-sm text-[#F0EEE8] outline-none focus:border-rose-500/40 min-h-20"
            placeholder="Describe the issue. Platform owner will review and resolve manually."
            value={disputeNote}
            onChange={(e) => setDisputeNote(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              onClick={() => act('dispute', disputeNote)}
              disabled={acting || !disputeNote.trim()}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/15 disabled:opacity-50"
            >
              {acting ? 'Submitting…' : 'Submit dispute'}
            </button>
            <button
              onClick={() => { setShowDisputeInput(false); setDisputeNote('') }}
              className="text-xs text-[#55534F] hover:text-[#8A8780]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function ContractPage() {
  const { id } = useParams<{ id: string }>()
  const { session } = useAuth()

  const [contract, setContract] = useState<Contract | null>(null)
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [actionError, setActionError] = useState('')

  // Payout details lookup (for freelancer's fund_account_id)
  const [freelancerPayoutId, setFreelancerPayoutId] = useState<string | null>(null)

  const isClient = contract?.client_id === session?.user?.id
  const isFreelancer = !isClient && (
    (contract?.freelancer_profiles as unknown as { user_id?: string } | null)?.user_id === session?.user?.id
  )
  const isAuthorized = isClient || isFreelancer

  // ── Fetch contract + milestones ────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    if (!id || !session?.user) return

    const { data, error } = await supabase
      .from('contracts')
      .select(`
        id, brief_id, client_id, freelancer_id, total_amount, status, created_at,
        project_briefs ( title, description ),
        freelancer_profiles ( id, name, user_id )
      `)
      .eq('id', id)
      .maybeSingle()

    if (error || !data) { setNotFound(true); setLoading(false); return }

    const c = data as unknown as Contract
    setContract(c)

    const { data: ms } = await supabase
      .from('milestones')
      .select('*')
      .eq('contract_id', id)
      .order('created_at', { ascending: true })

    setMilestones((ms ?? []) as Milestone[])
    setLoading(false)

    // Load freelancer's payout details (only needed for payout flow)
    if (c.freelancer_profiles?.id) {
      const { data: pd } = await supabase
        .from('freelancer_payout_details')
        .select('razorpay_fund_account_id')
        .eq('freelancer_id', c.freelancer_profiles.id)
        .maybeSingle()
      setFreelancerPayoutId((pd as { razorpay_fund_account_id: string | null } | null)?.razorpay_fund_account_id ?? null)
    }
  }, [id, session])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Milestone state machine ────────────────────────────────────────────────

  const handleMilestoneAction = useCallback(async (
    milestoneId: string,
    action: string,
    payload?: string,
  ) => {
    setActionError('')
    const ms = milestones.find((m) => m.id === milestoneId)
    if (!ms) return

    try {
      if (action === 'fund') {
        // Step 3: mock Razorpay Checkout
        const result = await mockFundMilestone(milestoneId, Math.round(ms.amount * 100))
        if (!result.success) {
          setActionError(result.error ?? 'Payment failed.')
          return
        }
        const { error } = await supabase
          .from('milestones')
          .update({
            status: 'funded',
            razorpay_order_id: result.razorpayOrderId,
            razorpay_payment_id: result.razorpayPaymentId,
          })
          .eq('id', milestoneId)
        if (error) throw error
      }

      else if (action === 'submit') {
        // Step 4a: freelancer submits work
        const { error } = await supabase
          .from('milestones')
          .update({ status: 'submitted' })
          .eq('id', milestoneId)
        if (error) throw error
      }

      else if (action === 'approve') {
        // Step 4b/5: client approves → trigger mock payout
        // Mark approved first (regardless of payout outcome — approved means client signed off)
        const { error: approveError } = await supabase
          .from('milestones')
          .update({ status: 'approved', payout_error: null })
          .eq('id', milestoneId)
        if (approveError) throw approveError

        // Initiate payout (mock)
        const payoutResult = await mockInitiatePayout(
          milestoneId,
          Math.round(ms.amount * 100),
          freelancerPayoutId ?? 'mock_fund_account',
        )

        if (!payoutResult.success) {
          // CRITICAL: do NOT mark as paid. Store the error — platform owner must intervene.
          await supabase
            .from('milestones')
            .update({ payout_error: payoutResult.error ?? 'Payout failed.' })
            .eq('id', milestoneId)
          setActionError(`Payout failed: ${payoutResult.error}. Platform owner has been notified.`)
        } else {
          // Payout confirmed — mark as paid
          await supabase
            .from('milestones')
            .update({ status: 'paid', razorpay_payout_id: payoutResult.razorpayPayoutId })
            .eq('id', milestoneId)
        }
      }

      else if (action === 'retry-payout') {
        // Retry a failed payout without re-approving
        const payoutResult = await mockInitiatePayout(
          milestoneId,
          Math.round(ms.amount * 100),
          freelancerPayoutId ?? 'mock_fund_account',
        )
        if (!payoutResult.success) {
          await supabase
            .from('milestones')
            .update({ payout_error: payoutResult.error ?? 'Payout failed again.' })
            .eq('id', milestoneId)
          setActionError(`Retry failed: ${payoutResult.error}`)
        } else {
          await supabase
            .from('milestones')
            .update({ status: 'paid', razorpay_payout_id: payoutResult.razorpayPayoutId, payout_error: null })
            .eq('id', milestoneId)
        }
      }

      else if (action === 'dispute') {
        // Step 6: either party raises dispute
        const { error } = await supabase
          .from('milestones')
          .update({ status: 'disputed', dispute_note: payload ?? '' })
          .eq('id', milestoneId)
        if (error) throw error
      }

      // Refresh milestones after any action
      await fetchData()

    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.')
    }
  }, [milestones, freelancerPayoutId, fetchData])

  // ── AI progress summary ───────────────────────────────────────────────────

  const progressSummary = milestones.length > 0
    ? summarizeContractProgress(milestones.map((m) => ({ status: m.status, title: m.title, amount: m.amount })))
    : null

  const totalFunded = milestones.filter((m) => ['funded', 'submitted', 'approved', 'paid'].includes(m.status))
    .reduce((s, m) => s + m.amount, 0)
  const totalPaid = milestones.filter((m) => m.status === 'paid').reduce((s, m) => s + m.amount, 0)

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <DashboardShell title="Contract">
        <div className="flex items-center justify-center py-24">
          <span className="text-sm text-[#55534F]">Loading contract…</span>
        </div>
      </DashboardShell>
    )
  }

  if (notFound || !contract) {
    return (
      <DashboardShell title="Contract">
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          Contract not found or you don't have access to it.
        </div>
      </DashboardShell>
    )
  }

  if (!isAuthorized) {
    return (
      <DashboardShell title="Contract">
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          Contract not found or you don't have access to it.
        </div>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell
      title={contract.project_briefs?.title ?? 'Contract'}
      subtitle={`With ${isClient ? contract.freelancer_profiles?.name : 'Client'} · ${contract.status}`}
    >
      <div className="mx-auto max-w-3xl space-y-6">

        {/* AI progress summary (Part B Step 2) */}
        {progressSummary && (
          <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045] mb-1">
                  Project status <span className="text-[#55534F]">(AI summary)</span>
                </p>
                <p className="font-display text-base font-semibold text-[#F0EEE8]">
                  {progressSummary.headline}
                </p>
                <p className="mt-1 text-sm text-[#8A8780] leading-6">{progressSummary.detail}</p>
                {progressSummary.needsAttention && (
                  <p className="mt-2 text-xs font-medium text-[#E8A045]">
                    ⚡ {progressSummary.nextAction}
                  </p>
                )}
              </div>
              <div className="flex-shrink-0 text-right">
                <p className="font-display text-2xl font-bold text-[#F0EEE8]">
                  {progressSummary.percentComplete}%
                </p>
                <p className="text-xs text-[#55534F]">complete</p>
              </div>
            </div>

            {/* Part B Step 3: Progress bar */}
            <div className="mt-4">
              <ProgressBar milestones={milestones} />
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#55534F]">
                <span>Funded: {formatCurrency(totalFunded)}</span>
                <span>Paid out: {formatCurrency(totalPaid)}</span>
                <span>Total: {formatCurrency(contract.total_amount)}</span>
              </div>
            </div>
          </section>
        )}

        {/* Contract meta */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-5">
          <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045] mb-3">
            Contract details
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#55534F]">Freelancer</p>
              <Link
                to={`/profile/${contract.freelancer_profiles?.id}`}
                className="mt-0.5 text-sm font-medium text-[#F0EEE8] underline underline-offset-2 hover:text-[#E8A045]"
              >
                {contract.freelancer_profiles?.name ?? '—'}
              </Link>
            </div>
            <div>
              <p className="text-xs text-[#55534F]">Total amount</p>
              <p className="mt-0.5 font-medium text-[#F0EEE8]">{formatCurrency(contract.total_amount)}</p>
            </div>
            <div>
              <p className="text-xs text-[#55534F]">Created</p>
              <p className="mt-0.5 text-[#F0EEE8]">
                {new Date(contract.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </section>

        {/* Action error banner */}
        {actionError && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {actionError}
            <button
              onClick={() => setActionError('')}
              className="ml-3 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Milestones (Steps 3–6) */}
        <section>
          <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045] mb-4">
            Milestones ({milestones.length})
          </p>
          {milestones.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
              <p className="text-sm text-[#55534F]">No milestones defined.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {milestones.map((m) => (
                <MilestoneCard
                  key={m.id}
                  milestone={m}
                  isClient={isClient}
                  isFreelancer={isFreelancer}
                  onAction={handleMilestoneAction}
                />
              ))}
            </div>
          )}
        </section>

        {/* Role note */}
        <p className="text-center text-xs text-[#55534F]">
          {isClient ? 'You are the client on this contract.' : 'You are the freelancer on this contract.'}
          {' '}Payment calls are mocked — no real money moves in test mode.
        </p>
      </div>
    </DashboardShell>
  )
}
