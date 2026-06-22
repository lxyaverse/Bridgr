export interface CodeforcesStats {
  username: string
  rating: number | null
  maxRating: number | null
  rank: string | null
  maxRank: string | null
  hasActivity: boolean
  verifiedAt: string
}

export function isCodeforcesStats(value: unknown): value is CodeforcesStats {
  if (!value || typeof value !== 'object') return false
  const stats = value as CodeforcesStats
  return typeof stats.username === 'string' && typeof stats.hasActivity === 'boolean'
}
