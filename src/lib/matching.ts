export const MATCHING_WEIGHTS = {
  SKILL_MATCH: 0.62,
  BUDGET_COMPATIBILITY: 0.22,
  GITHUB_VERIFICATION: 0.16,
} as const

export interface ProjectBriefForMatching {
  id?: string
  title: string
  description: string
  required_skills: string[]
  budget_min: number
  budget_max: number
  timeline: string
}

export interface FreelancerProfileForMatching {
  id: string
  user_id?: string
  name: string
  skill_tags: string[]
  portfolio_links?: string[]
  availability: 'available' | 'unavailable'
  expected_rate_min: number
  expected_rate_max: number
  bio?: string
  github_stats?: {
    login?: string
    publicRepoCount?: number
    commitsLast12Months?: number
    topLanguages?: Array<{ language: string; bytes: number }>
    hasActivity?: boolean
    verifiedAt?: string
  } | null
}

export interface MatchBreakdown {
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

export interface MatchResult {
  freelancerId: string
  score: number
  breakdown: MatchBreakdown
}

const NORMALIZATION_DENOMINATOR = MATCHING_WEIGHTS.SKILL_MATCH + MATCHING_WEIGHTS.BUDGET_COMPATIBILITY + MATCHING_WEIGHTS.GITHUB_VERIFICATION

function normalize(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(1, value / NORMALIZATION_DENOMINATOR))
}

function toComparableSet(values: string[]): Set<string> {
  return new Set(values.map((value) => value.trim().toLowerCase()).filter(Boolean))
}

export function matchFreelancers(
  brief: ProjectBriefForMatching,
  freelancers: FreelancerProfileForMatching[]
): MatchResult[] {
  return freelancers
    .filter((freelancer) => freelancer.availability === 'available')
    .map((freelancer) => {
      const freelancerSkills = toComparableSet(freelancer.skill_tags)
      const matchedSkills = brief.required_skills.filter((skill) => freelancerSkills.has(skill.trim().toLowerCase()))
      const skillScore = brief.required_skills.length > 0 ? matchedSkills.length / brief.required_skills.length : 0

      const budgetCompatible = freelancer.expected_rate_min <= brief.budget_max && freelancer.expected_rate_max >= brief.budget_min
      const budgetScore = budgetCompatible ? 1 : 0

      const githubVerified = Boolean(freelancer.github_stats?.hasActivity && (freelancer.github_stats?.commitsLast12Months ?? 0) > 0)
      const githubScore = githubVerified ? 1 : 0

      const rawScore =
        skillScore * MATCHING_WEIGHTS.SKILL_MATCH +
        budgetScore * MATCHING_WEIGHTS.BUDGET_COMPATIBILITY +
        githubScore * MATCHING_WEIGHTS.GITHUB_VERIFICATION

      const normalizedScore = normalize(rawScore)

      const explanationParts = [`${matchedSkills.length}/${brief.required_skills.length} skills matched`]
      explanationParts.push(budgetCompatible ? 'budget compatible' : 'budget incompatible')
      explanationParts.push('available')
      explanationParts.push(githubVerified ? 'GitHub verified' : 'not GitHub verified')

      return {
        freelancerId: freelancer.id,
        score: Number(normalizedScore.toFixed(3)),
        breakdown: {
          matchedSkills,
          totalRequiredSkills: brief.required_skills.length,
          skillScore: Number(skillScore.toFixed(3)),
          budgetCompatible,
          budgetScore,
          availability: freelancer.availability,
          githubVerified,
          githubScore,
          explanation: explanationParts.join(', '),
        },
      }
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, 5)
}
