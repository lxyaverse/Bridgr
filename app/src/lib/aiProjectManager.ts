/**
 * lib/aiProjectManager.ts — AI project management integration layer
 *
 * Project plan generation calls the `generate-project-plan` Supabase Edge Function,
 * which proxies to NVIDIA NIM (OpenAI-compatible chat completions).
 *
 * Required Supabase Edge Function secret:
 *   NVIDIA_API_KEY — nvapi-… key from build.nvidia.com
 *
 * Progress summarization is deterministic (no LLM) — see summarizeContractProgress().
 */

import { supabase } from '@/lib/supabase'

export interface SuggestedMilestone {
  title: string
  description: string
  suggestedAmount: number
  suggestedDueDays: number  // days from contract start date
}

export interface ProjectPlan {
  milestones: SuggestedMilestone[]
  totalSuggestedAmount: number
  planSummary: string
}

export interface ContractProgressSummary {
  headline: string       // e.g. "2 of 4 milestones complete"
  detail: string         // longer plain-language description
  percentComplete: number
  nextAction: string     // what should happen next, for either party
  needsAttention: boolean
}

export class ProjectPlanError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProjectPlanError'
  }
}

function validatePlanInputs(
  briefTitle: string,
  briefDescription: string,
  budgetMax: number,
): void {
  if (!briefTitle.trim()) {
    throw new ProjectPlanError('Project title is required to generate a plan.')
  }
  if (!briefDescription.trim()) {
    throw new ProjectPlanError('Project description is required to generate a plan.')
  }
  if (briefDescription.trim().length < 20) {
    throw new ProjectPlanError(
      'Project description is too short — add more detail about scope and deliverables.',
    )
  }
  if (!Number.isFinite(budgetMax) || budgetMax <= 0) {
    throw new ProjectPlanError('A positive budget is required to suggest milestone amounts.')
  }
}

async function getAccessToken(): Promise<string> {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw new ProjectPlanError('Could not verify your session. Please sign in again.')
  const token = data.session?.access_token
  if (!token) throw new ProjectPlanError('You must be signed in to generate a project plan.')
  return token
}

function mapEdgeFunctionError(data: unknown, invokeError: Error | null): never {
  if (invokeError) {
    if (invokeError.message.includes('Failed to fetch') || invokeError.message.includes('NetworkError')) {
      throw new ProjectPlanError('Network error — could not reach the AI service. Check your connection and try again.')
    }
    throw new ProjectPlanError(invokeError.message || 'Failed to generate project plan.')
  }

  const payload = data as { error?: string } | null
  if (payload?.error) {
    throw new ProjectPlanError(payload.error)
  }

  throw new ProjectPlanError('Unexpected empty response from AI service.')
}

/**
 * Generates a structured milestone plan from brief content via NVIDIA NIM (Edge Function).
 */
export async function generateProjectPlan(
  briefTitle: string,
  briefDescription: string,
  requiredSkills: string[],
  budgetMax: number,
): Promise<ProjectPlan> {
  validatePlanInputs(briefTitle, briefDescription, budgetMax)
  const accessToken = await getAccessToken()

  const { data, error } = await supabase.functions.invoke('generate-project-plan', {
    body: {
      briefTitle: briefTitle.trim(),
      briefDescription: briefDescription.trim(),
      requiredSkills,
      budgetMax,
    },
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (error || !data || data.error) {
    mapEdgeFunctionError(data, error)
  }

  const plan = data as ProjectPlan
  if (!Array.isArray(plan.milestones) || plan.milestones.length === 0) {
    throw new ProjectPlanError('AI returned an invalid plan with no milestones.')
  }

  return {
    milestones: plan.milestones,
    totalSuggestedAmount: plan.totalSuggestedAmount,
    planSummary: plan.planSummary,
  }
}

/** @deprecated Use generateProjectPlan — kept for any stale imports during migration. */
export const mockGenerateProjectPlan = generateProjectPlan

/**
 * Computes a plain-language progress summary from milestone statuses.
 * Deterministic — no LLM call.
 */
export function summarizeContractProgress(
  milestones: Array<{ status: string; title: string; amount: number }>
): ContractProgressSummary {
  const total = milestones.length
  if (total === 0) {
    return {
      headline: 'No milestones defined',
      detail: 'This contract has no milestones. Add milestones to begin work.',
      percentComplete: 0,
      nextAction: 'Define milestones for this contract.',
      needsAttention: true,
    }
  }

  const counts = {
    pending: milestones.filter((m) => m.status === 'pending').length,
    funded: milestones.filter((m) => m.status === 'funded').length,
    submitted: milestones.filter((m) => m.status === 'submitted').length,
    approved: milestones.filter((m) => m.status === 'approved').length,
    paid: milestones.filter((m) => m.status === 'paid').length,
    disputed: milestones.filter((m) => m.status === 'disputed').length,
  }

  const done = counts.paid
  const percentComplete = Math.round((done / total) * 100)
  const hasDispute = counts.disputed > 0
  const awaitingApproval = counts.submitted > 0
  const awaitingPayment = counts.funded > 0

  let headline = `${done} of ${total} milestone${total > 1 ? 's' : ''} complete`
  if (percentComplete === 100) headline = 'All milestones complete ✓'
  if (hasDispute) headline += ` · ${counts.disputed} disputed`

  let detail = ''
  if (percentComplete === 100) {
    detail = 'All work has been delivered and paid. The contract is ready to be marked complete.'
  } else if (hasDispute) {
    detail = `${counts.disputed} milestone${counts.disputed > 1 ? 's are' : ' is'} in dispute and require${counts.disputed > 1 ? '' : 's'} platform review before proceeding.`
  } else if (awaitingApproval) {
    detail = `${counts.submitted} milestone${counts.submitted > 1 ? 's have' : ' has'} been submitted for your review. Approve to release payment to the freelancer.`
  } else if (awaitingPayment) {
    detail = `${counts.funded} milestone${counts.funded > 1 ? 's are' : ' is'} funded and in progress. Waiting for the freelancer to submit work.`
  } else if (counts.pending > 0 && done === 0) {
    detail = 'Contract is active. Fund the first milestone to kick off the project.'
  } else {
    detail = `${done} of ${total} milestones paid. ${counts.pending + counts.funded} remaining.`
  }

  let nextAction = ''
  if (hasDispute) nextAction = 'Resolve disputed milestones before proceeding.'
  else if (awaitingApproval) nextAction = 'Review submitted work and approve to release payment.'
  else if (awaitingPayment) nextAction = 'Work is in progress — await freelancer submission.'
  else if (counts.pending > 0) nextAction = 'Fund the next milestone to continue.'
  else if (percentComplete === 100) nextAction = 'Mark contract as complete.'
  else nextAction = 'No action needed right now.'

  return {
    headline,
    detail,
    percentComplete,
    nextAction,
    needsAttention: hasDispute || awaitingApproval,
  }
}
