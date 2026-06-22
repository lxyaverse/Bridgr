import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const NIM_BASE_URL = 'https://integrate.api.nvidia.com/v1'
const NIM_MODEL = 'meta/llama-3.3-70b-instruct'

const PLAN_JSON_SCHEMA = {
  type: 'object',
  properties: {
    milestones: {
      type: 'array',
      minItems: 2,
      maxItems: 8,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          suggestedAmount: { type: 'number' },
          suggestedDueDays: { type: 'integer' },
        },
        required: ['title', 'description', 'suggestedAmount', 'suggestedDueDays'],
      },
    },
    planSummary: { type: 'string' },
  },
  required: ['milestones', 'planSummary'],
}

interface PlanRequestBody {
  briefTitle?: string
  briefDescription?: string
  requiredSkills?: string[]
  budgetMax?: number
}

interface RawMilestone {
  title: string
  description: string
  suggestedAmount: number
  suggestedDueDays: number
}

function validateBriefInput(body: PlanRequestBody): string | null {
  const title = body.briefTitle?.trim() ?? ''
  const description = body.briefDescription?.trim() ?? ''
  const skills = body.requiredSkills ?? []
  const budgetMax = body.budgetMax

  if (!title) return 'Project title is required to generate a plan.'
  if (title.length < 3) return 'Project title is too short to generate a meaningful plan.'
  if (!description) return 'Project description is required to generate a plan.'
  if (description.length < 20) {
    return 'Project description is too short — add more detail about scope and deliverables.'
  }
  if (!Array.isArray(skills)) return 'requiredSkills must be an array.'
  if (typeof budgetMax !== 'number' || !Number.isFinite(budgetMax) || budgetMax <= 0) {
    return 'A positive budgetMax is required to suggest milestone amounts.'
  }

  return null
}

function stripMarkdownFences(text: string): string {
  const trimmed = text.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return fenced ? fenced[1].trim() : trimmed
}

function parsePlanContent(content: string): { milestones: RawMilestone[]; planSummary: string } {
  const parsed = JSON.parse(stripMarkdownFences(content)) as {
    milestones?: unknown
    planSummary?: unknown
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('AI response was not a JSON object.')
  }
  if (typeof parsed.planSummary !== 'string' || !parsed.planSummary.trim()) {
    throw new Error('AI response missing planSummary.')
  }
  if (!Array.isArray(parsed.milestones) || parsed.milestones.length === 0) {
    throw new Error('AI response missing milestones array.')
  }

  const milestones: RawMilestone[] = parsed.milestones.map((item, index) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Milestone ${index + 1} is invalid.`)
    }
    const m = item as Record<string, unknown>
    const title = typeof m.title === 'string' ? m.title.trim() : ''
    const description = typeof m.description === 'string' ? m.description.trim() : ''
    const suggestedAmount = Number(m.suggestedAmount)
    const suggestedDueDays = Number(m.suggestedDueDays)

    if (!title) throw new Error(`Milestone ${index + 1} is missing a title.`)
    if (!description) throw new Error(`Milestone ${index + 1} is missing a description.`)
    if (!Number.isFinite(suggestedAmount) || suggestedAmount <= 0) {
      throw new Error(`Milestone ${index + 1} has an invalid suggestedAmount.`)
    }
    if (!Number.isInteger(suggestedDueDays) || suggestedDueDays <= 0) {
      throw new Error(`Milestone ${index + 1} has an invalid suggestedDueDays.`)
    }

    return { title, description, suggestedAmount, suggestedDueDays }
  })

  return { milestones, planSummary: parsed.planSummary.trim() }
}

function normalizeBudget(milestones: RawMilestone[], budgetMax: number): RawMilestone[] {
  const total = milestones.reduce((sum, m) => sum + m.suggestedAmount, 0)
  if (total === budgetMax) return milestones

  const scaled = milestones.map((m) => ({
    ...m,
    suggestedAmount: Math.max(1, Math.round((m.suggestedAmount / total) * budgetMax)),
  }))

  const scaledTotal = scaled.reduce((sum, m) => sum + m.suggestedAmount, 0)
  const remainder = budgetMax - scaledTotal
  if (scaled.length > 0) {
    scaled[scaled.length - 1].suggestedAmount = Math.max(
      1,
      scaled[scaled.length - 1].suggestedAmount + remainder,
    )
  }

  return scaled
}

function nimErrorMessage(status: number, bodyText: string): string {
  if (status === 402) {
    return 'AI credits exhausted. Check your NVIDIA build.nvidia.com account or try again later.'
  }
  if (status === 429) {
    return 'AI rate limit reached (~40 requests/min on free tier). Wait a minute and try again.'
  }
  if (status === 401 || status === 403) {
    return 'AI service authentication failed. The server API key may be missing or invalid.'
  }

  try {
    const parsed = JSON.parse(bodyText) as { error?: { message?: string } | string }
    const message =
      typeof parsed.error === 'string'
        ? parsed.error
        : parsed.error?.message
    if (message) return `AI service error: ${message}`
  } catch {
    // fall through
  }

  return `AI service returned an unexpected error (${status}). Please try again.`
}

async function callNimChatCompletions(
  apiKey: string,
  briefTitle: string,
  briefDescription: string,
  requiredSkills: string[],
  budgetMax: number,
): Promise<string> {
  const skillsText =
    requiredSkills.length > 0 ? requiredSkills.join(', ') : 'No specific skills listed'

  const systemPrompt =
    'You are an expert freelance project manager. Break client project briefs into clear, ' +
    'actionable milestones for contract escrow. Each milestone must have a deliverable-focused ' +
    'title, a concrete description, a suggested payment amount in USD, and suggested due days ' +
    'from project start (integer). Amounts must sum to the total budget exactly. Return only ' +
    'valid JSON matching the provided schema.'

  const userPrompt =
    `Project title: ${briefTitle}\n\n` +
    `Description:\n${briefDescription}\n\n` +
    `Required skills: ${skillsText}\n` +
    `Total budget (USD): ${budgetMax}\n\n` +
    'Create 3–6 milestones that cover discovery, core delivery work, and final handoff/deployment. ' +
    'Allocate the full budget across milestones. Use realistic due-day offsets (e.g. 7, 14, 21).'

  const response = await fetch(`${NIM_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: NIM_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 4096,
      stream: false,
      nvext: {
        guided_json: PLAN_JSON_SCHEMA,
      },
    }),
  })

  const bodyText = await response.text()

  if (!response.ok) {
    throw new Error(nimErrorMessage(response.status, bodyText))
  }

  let payload: {
    choices?: Array<{ message?: { content?: string }; finish_reason?: string }>
  }
  try {
    payload = JSON.parse(bodyText)
  } catch {
    throw new Error('AI service returned a non-JSON response.')
  }

  const content = payload.choices?.[0]?.message?.content
  if (!content?.trim()) {
    throw new Error('AI service returned an empty response.')
  }

  if (payload.choices?.[0]?.finish_reason === 'length') {
    throw new Error('AI response was truncated. Try a shorter brief description and retry.')
  }

  return content
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return Response.json(
      { error: 'Missing or malformed Authorization header. Expected: Bearer <jwt>' },
      { status: 401, headers: corsHeaders },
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
      { status: 401, headers: corsHeaders },
    )
  }

  const nvidiaApiKey = Deno.env.get('NVIDIA_API_KEY')
  if (!nvidiaApiKey) {
    return Response.json(
      { error: 'AI service is not configured. NVIDIA_API_KEY secret is missing on the server.' },
      { status: 503, headers: corsHeaders },
    )
  }

  try {
    const body = (await request.json().catch(() => ({}))) as PlanRequestBody
    const validationError = validateBriefInput(body)
    if (validationError) {
      return Response.json({ error: validationError }, { status: 400, headers: corsHeaders })
    }

    const briefTitle = body.briefTitle!.trim()
    const briefDescription = body.briefDescription!.trim()
    const requiredSkills = body.requiredSkills ?? []
    const budgetMax = body.budgetMax!

    let content: string
    try {
      content = await callNimChatCompletions(
        nvidiaApiKey,
        briefTitle,
        briefDescription,
        requiredSkills,
        budgetMax,
      )
    } catch (err) {
      if (err instanceof TypeError) {
        return Response.json(
          { error: 'Could not reach the AI service. Check your network and try again.' },
          { status: 502, headers: corsHeaders },
        )
      }
      throw err
    }

    let milestones: RawMilestone[]
    let planSummary: string
    try {
      const parsed = parsePlanContent(content)
      milestones = normalizeBudget(parsed.milestones, budgetMax)
      planSummary = parsed.planSummary
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'AI returned an unparseable response.'
      return Response.json(
        { error: `${message} Please try generating again.` },
        { status: 502, headers: corsHeaders },
      )
    }

    const totalSuggestedAmount = milestones.reduce((sum, m) => sum + m.suggestedAmount, 0)

    return Response.json(
      { milestones, totalSuggestedAmount, planSummary },
      { headers: corsHeaders },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate project plan.'
    return Response.json({ error: message }, { status: 500, headers: corsHeaders })
  }
})
