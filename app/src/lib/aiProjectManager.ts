/**
 * lib/aiProjectManager.ts — AI project management integration layer
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * THIS FILE IS THE ONLY PLACE LLM INTEGRATION NEEDS TO CHANGE.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * Currently: all functions return structured mock data. No LLM is called.
 * The mock output is deliberately plausible (derived from actual brief content)
 * rather than lorem ipsum, so the UI can be tested with realistic data.
 *
 * To wire in a real LLM (e.g. Anthropic Claude):
 *
 *   1. REQUIREMENTS GENERATION (generateProjectPlan):
 *      Replace mockGenerateProjectPlan() with a call to your backend Edge Function:
 *        POST /ai/generate-plan { briefId, briefTitle, briefDescription, requiredSkills }
 *      The Edge Function calls:
 *        Anthropic.messages.create({ model: 'claude-opus-4-5', messages: [...], ... })
 *      With a prompt that asks for a structured JSON milestone breakdown.
 *      Parse and validate the response before returning — LLM output is not guaranteed
 *      to be valid JSON. Use a Zod schema or manual validation.
 *      Return shape: SuggestedMilestone[] (unchanged).
 *
 *   2. PROGRESS SUMMARIZATION (summarizeContractProgress):
 *      The current implementation computes a deterministic summary from milestone
 *      statuses — this is actually sufficient for the core use case.
 *      To add richer natural language: call the Edge Function with milestone state
 *      and ask the LLM to generate a short paragraph. The function signature stays
 *      identical; only the internals change.
 *
 *   Required env vars (Supabase Edge Function secrets):
 *     ANTHROPIC_API_KEY — from console.anthropic.com
 *
 *   Cost note: generate-plan is called once per contract creation (user-initiated).
 *   summarizeContractProgress is called per page load — consider caching the summary
 *   in contracts.ai_project_plan to avoid repeated LLM calls.
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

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

// ── Helpers ────────────────────────────────────────────────────────────────────

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Derives a plausible set of milestones from the brief's actual content.
// This is intentionally content-aware (not random) so the UI looks realistic.
function deriveMockMilestones(
  briefTitle: string,
  requiredSkills: string[],
  totalBudget: number,
): SuggestedMilestone[] {
  const t = briefTitle.toLowerCase()
  const hasDesign = requiredSkills.some((s) => /design|figma|ui|ux/i.test(s))
  const hasBackend = requiredSkills.some((s) => /node|express|postgres|supabase|api|backend|django|rails/i.test(s))
  const hasFrontend = requiredSkills.some((s) => /react|vue|angular|next|svelte|typescript|frontend/i.test(s))
  const hasMobile = requiredSkills.some((s) => /flutter|swift|kotlin|react native|mobile/i.test(s))
  const hasData = requiredSkills.some((s) => /sql|postgres|mysql|mongo|data|analytics/i.test(s))

  const milestones: Omit<SuggestedMilestone, 'suggestedAmount'>[] = []

  // Always starts with discovery/scoping
  milestones.push({
    title: 'Discovery & Technical Specification',
    description: `Review requirements, clarify scope for "${briefTitle}", and produce a written technical spec document covering architecture decisions, API contracts, and acceptance criteria.`,
    suggestedDueDays: 7,
  })

  if (hasDesign) {
    milestones.push({
      title: 'UI/UX Design & Prototyping',
      description: 'Deliver wireframes and high-fidelity mockups for key screens. Includes one revision round based on client feedback before development begins.',
      suggestedDueDays: 14,
    })
  }

  if (hasBackend || hasData) {
    milestones.push({
      title: 'Backend & Database Implementation',
      description: `Set up ${hasData ? 'database schema, ' : ''}API endpoints, authentication, and business logic. Deliverable: working API with basic test coverage and a Postman/OpenAPI collection.`,
      suggestedDueDays: hasDesign ? 28 : 21,
    })
  }

  if (hasFrontend || hasMobile) {
    milestones.push({
      title: hasMobile ? 'Mobile App Development' : 'Frontend Implementation',
      description: `Build the ${hasMobile ? 'mobile application' : 'user interface'} against the ${hasBackend ? 'implemented API' : 'agreed API contract'}. Includes responsive layout and basic accessibility.`,
      suggestedDueDays: hasFrontend && hasBackend ? 35 : 28,
    })
  }

  if (milestones.length < 3 && !t.includes('simple') && !t.includes('small')) {
    milestones.push({
      title: 'Integration & End-to-End Testing',
      description: 'Connect all components, run integration tests, fix critical bugs, and verify all acceptance criteria from the spec document are met.',
      suggestedDueDays: 42,
    })
  }

  // Final milestone: delivery
  milestones.push({
    title: 'Final Delivery, Deployment & Handoff',
    description: 'Deploy to production (or staging as agreed), provide environment setup docs, credentials handoff, and a recorded walkthrough of the completed work.',
    suggestedDueDays: milestones.length > 0 ? 49 : 14,
  })

  // Distribute budget roughly: 10% discovery, equal split for middle, 20% final
  const n = milestones.length
  const amounts = milestones.map((_, i) => {
    if (i === 0) return Math.round(totalBudget * 0.1)
    if (i === n - 1) return Math.round(totalBudget * 0.2)
    const middleShare = 0.7 / Math.max(1, n - 2)
    return Math.round(totalBudget * middleShare)
  })

  // Correct rounding errors by adding remainder to the second-to-last milestone.
  const allocated = amounts.reduce((s, a) => s + a, 0)
  if (amounts.length > 1) amounts[amounts.length - 2] += totalBudget - allocated

  return milestones.map((m, i) => ({
    ...m,
    suggestedAmount: amounts[i],
  }))
}

// ── Mock: generate project plan from brief ────────────────────────────────────

/**
 * MOCK — derives a structured milestone plan from brief content.
 *
 * In production, replaced by an Anthropic/OpenAI API call via a Supabase Edge
 * Function. The return shape (ProjectPlan) stays identical.
 *
 * @param briefTitle       - The project brief title
 * @param briefDescription - Full brief description (would be sent to LLM in prod)
 * @param requiredSkills   - Skill tags from the brief
 * @param budgetMax        - Client's maximum budget (used to size milestone amounts)
 */
export async function mockGenerateProjectPlan(
  briefTitle: string,
  briefDescription: string,
  requiredSkills: string[],
  budgetMax: number,
): Promise<ProjectPlan> {
  // Simulate LLM API latency (~1.2s).
  await delay(1200)

  const milestones = deriveMockMilestones(briefTitle, requiredSkills, budgetMax)
  const total = milestones.reduce((s, m) => s + m.suggestedAmount, 0)

  console.debug(
    `[aiProjectManager.ts MOCK] Generated ${milestones.length} milestones for "${briefTitle}". ` +
    `Total: $${total}. Description length: ${briefDescription.length} chars.`
  )

  return {
    milestones,
    totalSuggestedAmount: total,
    planSummary:
      `Based on the requirements in "${briefTitle}", this plan breaks the project into ` +
      `${milestones.length} milestones totalling $${total.toLocaleString()}. ` +
      `Review and adjust amounts and due dates before creating the contract.`,
  }
}

// ── Progress summarization (mostly deterministic, LLM-replaceable) ────────────

/**
 * Computes a plain-language progress summary from milestone statuses.
 *
 * Currently deterministic (no LLM). The comment above explains how to add
 * richer LLM-generated summaries. The function signature stays identical.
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
