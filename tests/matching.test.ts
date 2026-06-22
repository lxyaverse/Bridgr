import { describe, expect, it } from 'vitest'
import { matchFreelancers } from '@/lib/matching'

const brief = {
  title: 'Build a dashboard',
  description: 'Need a dashboard',
  required_skills: ['React', 'TypeScript', 'PostgreSQL'],
  budget_min: 1000,
  budget_max: 2500,
  timeline: '2 weeks',
}

describe('matchFreelancers', () => {
  it('ranks higher skill overlap above lower overlap', () => {
    const results = matchFreelancers(brief, [
      {
        id: 'f1',
        name: 'Alpha',
        skill_tags: ['React', 'TypeScript', 'PostgreSQL'],
        availability: 'available',
        expected_rate_min: 1000,
        expected_rate_max: 2000,
        github_stats: { hasActivity: true, commitsLast12Months: 10 },
      },
      {
        id: 'f2',
        name: 'Beta',
        skill_tags: ['React'],
        availability: 'available',
        expected_rate_min: 1000,
        expected_rate_max: 2000,
        github_stats: { hasActivity: true, commitsLast12Months: 50 },
      },
    ])

    expect(results[0].freelancerId).toBe('f1')
  })

  it('excludes unavailable freelancers', () => {
    const results = matchFreelancers(brief, [
      {
        id: 'f1',
        name: 'Offline',
        skill_tags: ['React', 'TypeScript', 'PostgreSQL'],
        availability: 'unavailable',
        expected_rate_min: 1000,
        expected_rate_max: 2000,
      },
    ])

    expect(results).toHaveLength(0)
  })

  it('applies the github boost when activity exists', () => {
    const results = matchFreelancers(brief, [
      {
        id: 'f1',
        name: 'Verified',
        skill_tags: ['React', 'TypeScript'],
        availability: 'available',
        expected_rate_min: 1000,
        expected_rate_max: 2000,
        github_stats: { hasActivity: true, commitsLast12Months: 80 },
      },
      {
        id: 'f2',
        name: 'Unverified',
        skill_tags: ['React', 'TypeScript'],
        availability: 'available',
        expected_rate_min: 1000,
        expected_rate_max: 2000,
      },
    ])

    expect(results[0].freelancerId).toBe('f1')
    expect(results[0].breakdown.githubVerified).toBe(true)
  })

  it('keeps budget compatible freelancers ahead of incompatible ones', () => {
    const results = matchFreelancers(brief, [
      {
        id: 'compatible',
        name: 'Compatible',
        skill_tags: ['React', 'TypeScript'],
        availability: 'available',
        expected_rate_min: 1200,
        expected_rate_max: 2200,
      },
      {
        id: 'incompatible',
        name: 'Incompatible',
        skill_tags: ['React', 'TypeScript'],
        availability: 'available',
        expected_rate_min: 3000,
        expected_rate_max: 4000,
      },
    ])

    expect(results[0].freelancerId).toBe('compatible')
    expect(results[0].breakdown.budgetCompatible).toBe(true)
    expect(results[1].breakdown.budgetCompatible).toBe(false)
  })

  it('sorts by score and returns at most five results', () => {
    const results = matchFreelancers(
      brief,
      Array.from({ length: 7 }).map((_, index) => ({
        id: `f${index}`,
        name: `Freelancer ${index}`,
        skill_tags: ['React', 'TypeScript', 'PostgreSQL'],
        availability: 'available',
        expected_rate_min: 1000,
        expected_rate_max: 2000,
        github_stats: index === 0 ? { hasActivity: true, commitsLast12Months: 100 } : undefined,
      }))
    )

    expect(results).toHaveLength(5)
    expect(results[0].freelancerId).toBe('f0')
  })
})
