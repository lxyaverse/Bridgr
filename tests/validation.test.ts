import { describe, expect, it } from 'vitest'
import { parseListField } from '@/lib/forms'
import {
  validateFreelancerProfileInput,
  validateProjectBriefInput,
} from '@/lib/validators'

describe('parseListField', () => {
  it('splits comma and newline separated values', () => {
    expect(parseListField('React, TypeScript\nNode.js')).toEqual(['React', 'TypeScript', 'Node.js'])
  })
})

describe('validateProjectBriefInput', () => {
  it('accepts valid brief data', () => {
    expect(
      validateProjectBriefInput({
        title: 'Dashboard refresh',
        description: 'Build a new analytics dashboard.',
        requiredSkills: 'React, TypeScript',
        budgetMin: 1000,
        budgetMax: 2000,
        timeline: '2 weeks',
      })
    ).toEqual([])
  })

  it('rejects invalid budget ordering', () => {
    expect(
      validateProjectBriefInput({
        title: 'Dashboard refresh',
        description: 'Build a new analytics dashboard.',
        requiredSkills: 'React, TypeScript',
        budgetMin: 3000,
        budgetMax: 2000,
        timeline: '2 weeks',
      })
    ).toContain('Budget min must be less than or equal to budget max.')
  })
})

describe('validateFreelancerProfileInput', () => {
  it('accepts valid freelancer profile data', () => {
    expect(
      validateFreelancerProfileInput({
        name: 'Avery Chen',
        skillTags: 'React, TypeScript',
        portfolioLinks: 'https://example.com',
        availability: 'available',
        rateMin: 40,
        rateMax: 80,
        bio: 'Frontend engineer with design systems experience.',
      })
    ).toEqual([])
  })

  it('rejects invalid expected rate ordering', () => {
    expect(
      validateFreelancerProfileInput({
        name: 'Avery Chen',
        skillTags: 'React, TypeScript',
        portfolioLinks: 'https://example.com',
        availability: 'available',
        rateMin: 120,
        rateMax: 80,
        bio: 'Frontend engineer with design systems experience.',
      })
    ).toContain('Expected rate min must be less than or equal to max.')
  })
})
