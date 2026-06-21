export interface LeetCodeStats {
  username: string
  totalSolved: number
  easySolved: number
  mediumSolved: number
  hardSolved: number
  ranking: number | null
  hasActivity: boolean
  verifiedAt: string
}

export function isLeetCodeStats(value: unknown): value is LeetCodeStats {
  if (!value || typeof value !== 'object') return false
  const stats = value as LeetCodeStats
  return typeof stats.username === 'string' && typeof stats.hasActivity === 'boolean'
}
