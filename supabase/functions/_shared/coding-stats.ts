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

export interface CodeforcesStats {
  username: string
  rating: number | null
  maxRating: number | null
  rank: string | null
  maxRank: string | null
  hasActivity: boolean
  verifiedAt: string
}

interface LeetCodeGraphQLResponse {
  data?: {
    matchedUser?: {
      username?: string
      profile?: { ranking?: number | null }
      submitStats?: {
        acSubmissionNum?: Array<{ difficulty: string; count: number }>
      }
    } | null
  }
}

interface CodeforcesUserInfoResponse {
  status: string
  result?: Array<{
    handle: string
    rating?: number
    maxRating?: number
    rank?: string
    maxRank?: string
  }>
}

function countByDifficulty(
  submissions: Array<{ difficulty: string; count: number }> | undefined,
  difficulty: string
): number {
  return submissions?.find((entry) => entry.difficulty === difficulty)?.count ?? 0
}

export async function fetchLeetCodeStats(username: string): Promise<LeetCodeStats> {
  const trimmed = username.trim()
  if (!trimmed) {
    throw new Error('LeetCode username is required.')
  }

  const response = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `
        query userPublicProfile($username: String!) {
          matchedUser(username: $username) {
            username
            profile { ranking }
            submitStats {
              acSubmissionNum { difficulty count }
            }
          }
        }
      `,
      variables: { username: trimmed },
    }),
  })

  if (!response.ok) {
    throw new Error(`LeetCode request failed (${response.status}).`)
  }

  const payload = (await response.json()) as LeetCodeGraphQLResponse
  const matched = payload.data?.matchedUser
  if (!matched?.username) {
    throw new Error(`LeetCode user "${trimmed}" not found.`)
  }

  const submissions = matched.submitStats?.acSubmissionNum ?? []
  const easySolved = countByDifficulty(submissions, 'Easy')
  const mediumSolved = countByDifficulty(submissions, 'Medium')
  const hardSolved = countByDifficulty(submissions, 'Hard')
  const totalSolved = countByDifficulty(submissions, 'All')

  return {
    username: matched.username,
    totalSolved,
    easySolved,
    mediumSolved,
    hardSolved,
    ranking: matched.profile?.ranking ?? null,
    hasActivity: totalSolved > 0,
    verifiedAt: new Date().toISOString(),
  }
}

export async function fetchCodeforcesStats(username: string): Promise<CodeforcesStats> {
  const trimmed = username.trim()
  if (!trimmed) {
    throw new Error('Codeforces username is required.')
  }

  const response = await fetch(
    `https://codeforces.com/api/user.info?handles=${encodeURIComponent(trimmed)}`
  )

  if (!response.ok) {
    throw new Error(`Codeforces request failed (${response.status}).`)
  }

  const payload = (await response.json()) as CodeforcesUserInfoResponse
  if (payload.status !== 'OK' || !payload.result?.[0]) {
    throw new Error(`Codeforces user "${trimmed}" not found.`)
  }

  const user = payload.result[0]

  return {
    username: user.handle,
    rating: user.rating ?? null,
    maxRating: user.maxRating ?? null,
    rank: user.rank ?? null,
    maxRank: user.maxRank ?? null,
    hasActivity: user.maxRating != null || user.rating != null,
    verifiedAt: new Date().toISOString(),
  }
}
