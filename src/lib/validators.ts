import { parseListField, isValidBudgetRange, isValidRateRange } from '@/lib/forms'

export interface ProjectBriefInput {
  title: string
  description: string
  requiredSkills: string
  budgetMin: number
  budgetMax: number
  timeline: string
}

export interface FreelancerProfileInput {
  name: string
  skillTags: string
  portfolioLinks: string
  availability: 'available' | 'unavailable'
  rateMin: number
  rateMax: number
  bio: string
}

export function validateProjectBriefInput(input: ProjectBriefInput): string[] {
  const errors: string[] = []

  if (!input.title.trim()) errors.push('Project title is required.')
  if (!input.description.trim()) errors.push('Project description is required.')
  if (!input.requiredSkills.trim()) errors.push('At least one required skill is required.')
  if (!input.timeline.trim()) errors.push('Timeline is required.')
  if (!isValidBudgetRange(input.budgetMin, input.budgetMax)) {
    errors.push('Budget min must be less than or equal to budget max.')
  }

  return errors
}

export function validateFreelancerProfileInput(input: FreelancerProfileInput): string[] {
  const errors: string[] = []

  if (!input.name.trim()) errors.push('Name is required.')
  if (!input.skillTags.trim()) errors.push('At least one skill tag is required.')
  if (!input.bio.trim()) errors.push('Bio is required.')
  if (!isValidRateRange(input.rateMin, input.rateMax)) {
    errors.push('Expected rate min must be less than or equal to max.')
  }

  return errors
}

export function parseCommaOrLineList(value: string): string[] {
  return parseListField(value)
}
