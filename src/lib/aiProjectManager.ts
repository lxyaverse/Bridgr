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
  /** True when the plan was generated client-side because the AI service was unavailable. */
  isFallback?: boolean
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

/**
 * Returns true when an Edge Function invocation error or server-side payload
 * indicates the AI service is temporarily unavailable (503, missing key, network failure).
 */
function isServiceUnavailable(data: unknown, invokeError: Error | null): boolean {
  if (invokeError) {
    const msg = invokeError.message ?? ''
    if (
      msg.includes('503') ||
      msg.includes('Service Unavailable') ||
      msg.includes('Failed to fetch') ||
      msg.includes('NetworkError') ||
      msg.includes('non-2xx')
    ) {
      return true
    }
  }
  const payload = data as { error?: string } | null
  if (payload?.error) {
    const errMsg = payload.error.toLowerCase()
    if (
      errMsg.includes('nvidia_api_key') ||
      errMsg.includes('not configured') ||
      errMsg.includes('service unavailable') ||
      errMsg.includes('503')
    ) {
      return true
    }
  }
  return false
}

function mapEdgeFunctionError(data: unknown, invokeError: Error | null): never {
  if (invokeError) {
    // Surface only user-safe messages — never expose raw endpoint paths or internal details.
    const msg = invokeError.message ?? ''
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
      throw new ProjectPlanError(
        'Unable to generate project plan — network error. Check your connection and try again.',
      )
    }
    throw new ProjectPlanError(
      'Unable to generate project plan. The service is temporarily unavailable. Please try again later.',
    )
  }

  const payload = data as { error?: string } | null
  if (payload?.error) {
    const serverMsg = payload.error
    // Sanitise messages that would reveal internal implementation details.
    if (
      serverMsg.toLowerCase().includes('nvidia') ||
      serverMsg.toLowerCase().includes('api_key') ||
      serverMsg.toLowerCase().includes('edge function') ||
      serverMsg.toLowerCase().includes('/functions/')
    ) {
      throw new ProjectPlanError(
        'Unable to generate project plan. The service is temporarily unavailable. Please try again later.',
      )
    }
    throw new ProjectPlanError(serverMsg)
  }

  throw new ProjectPlanError('Unable to generate project plan. Please try again later.')
}

/**
 * Client-side fallback plan generator.
 * Produces a standard 4-milestone structure (discovery → design → implementation → handoff)
 * with amounts proportioned from the budget. Used when the AI service is unavailable.
 */
function generateFallbackPlan(briefTitle: string, budgetMax: number): ProjectPlan {
  const r = (pct: number) => Math.round(budgetMax * pct)

  const milestones: SuggestedMilestone[] = [
    {
      title: 'Discovery & Planning',
      description:
        'Define requirements, finalize scope, align on deliverables and communication channels.',
      suggestedAmount: r(0.15),
      suggestedDueDays: 7,
    },
    {
      title: 'Design & Architecture',
      description:
        'Produce wireframes, technical spec, or design prototype for review and sign-off.',
      suggestedAmount: r(0.20),
      suggestedDueDays: 14,
    },
    {
      title: 'Core Implementation',
      description:
        'Primary development work covering the main features and functionality described in the brief.',
      suggestedAmount: r(0.45),
      suggestedDueDays: 35,
    },
    {
      title: 'Testing, Revisions & Handoff',
      description:
        'QA, bug fixes, final revisions based on feedback, and delivery of all project assets.',
      suggestedAmount: r(0.20),
      suggestedDueDays: 45,
    },
  ]

  // Ensure amounts sum exactly to budgetMax (absorb rounding into last milestone).
  const sumSoFar = milestones.slice(0, -1).reduce((s, m) => s + m.suggestedAmount, 0)
  milestones[milestones.length - 1].suggestedAmount = Math.max(1, budgetMax - sumSoFar)

  return {
    milestones,
    totalSuggestedAmount: budgetMax,
    planSummary:
      `Standard milestone plan for "${briefTitle}". ` +
      'The AI project planner is temporarily unavailable — this template plan has been generated ' +
      'automatically based on your budget. Review and adjust the milestone titles, descriptions, ' +
      'amounts, and due dates before creating the contract.',
    isFallback: true,
  }
}

/**
 * Generates a structured milestone plan from brief content via NVIDIA NIM (Edge Function).
 * Falls back to a deterministic client-side plan if the AI service is unavailable.
 */
export async function generateProjectPlan(
  briefTitle: string,
  briefDescription: string,
  requiredSkills: string[],
  budgetMax: number,
): Promise<ProjectPlan> {
  validatePlanInputs(briefTitle, briefDescription, budgetMax)
  const accessToken = await getAccessToken()

  let data: unknown
  let invokeError: Error | null = null

  try {
    const result = await supabase.functions.invoke('generate-project-plan', {
      body: {
        briefTitle: briefTitle.trim(),
        briefDescription: briefDescription.trim(),
        requiredSkills,
        budgetMax,
      },
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    data = result.data
    invokeError = result.error
  } catch (fetchError) {
    // Network-level failure (e.g., offline, CORS) — fall back silently.
    return generateFallbackPlan(briefTitle, budgetMax)
  }

  // If the AI service is unavailable, fall back rather than surfacing a hard error.
  if (isServiceUnavailable(data, invokeError)) {
    return generateFallbackPlan(briefTitle, budgetMax)
  }

  if (invokeError || !data || (data as { error?: string }).error) {
    mapEdgeFunctionError(data, invokeError)
  }

  const plan = data as ProjectPlan
  if (!Array.isArray(plan.milestones) || plan.milestones.length === 0) {
    // Unexpected response shape — fall back rather than showing a cryptic error.
    return generateFallbackPlan(briefTitle, budgetMax)
  }

  return {
    milestones: plan.milestones,
    totalSuggestedAmount: plan.totalSuggestedAmount,
    planSummary: plan.planSummary,
    isFallback: false,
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
