export interface GitHubLanguageStat {
  language: string
  bytes: number
}

export interface GitHubStats {
  login: string
  publicRepoCount: number
  commitsLast12Months: number
  topLanguages: GitHubLanguageStat[]
  hasActivity: boolean
  verifiedAt: string
}

interface GitHubUserResponse {
  login: string
  public_repos: number
}

interface GitHubRepoResponse {
  name: string
  languages_url: string
}

async function fetchJson<T>(url: string, token: string, headers: Record<string, string> = {}): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...headers,
    },
  })

  if (!response.ok) {
    throw new Error(`GitHub request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

export async function fetchGitHubStats(accessToken: string): Promise<GitHubStats> {
  const user = await fetchJson<GitHubUserResponse>('https://api.github.com/user', accessToken)
  const repos = await fetchAllRepos(accessToken)
  const topLanguagesMap = new Map<string, number>()

  await Promise.all(
    repos.map(async (repo) => {
      const languages = await fetchJson<Record<string, number>>(repo.languages_url, accessToken)
      Object.entries(languages).forEach(([language, bytes]) => {
        topLanguagesMap.set(language, (topLanguagesMap.get(language) ?? 0) + bytes)
      })
    })
  )

  const commitsLast12Months = await fetchCommitCount(accessToken, user.login)

  const topLanguages = [...topLanguagesMap.entries()]
    .map(([language, bytes]) => ({ language, bytes }))
    .sort((left, right) => right.bytes - left.bytes)
    .slice(0, 5)

  return {
    login: user.login,
    publicRepoCount: user.public_repos,
    commitsLast12Months,
    topLanguages,
    hasActivity: commitsLast12Months > 0 || topLanguages.length > 0 || user.public_repos > 0,
    verifiedAt: new Date().toISOString(),
  }
}

async function fetchAllRepos(accessToken: string): Promise<GitHubRepoResponse[]> {
  const repos: GitHubRepoResponse[] = []
  let page = 1
  const perPage = 100

  while (page <= 5) {
    const pageRepos = await fetchJson<GitHubRepoResponse[]>(
      `https://api.github.com/user/repos?visibility=public&per_page=${perPage}&page=${page}&sort=updated`,
      accessToken
    )

    repos.push(...pageRepos)
    if (pageRepos.length < perPage) break
    page += 1
  }

  return repos
}

async function fetchCommitCount(accessToken: string, login: string): Promise<number> {
  const since = new Date()
  since.setFullYear(since.getFullYear() - 1)
  const sinceIso = since.toISOString().split('T')[0]
  const query = encodeURIComponent(`author:${login} committer-date:>=${sinceIso}`)

  const response = await fetch(`https://api.github.com/search/commits?q=${query}&per_page=1`, {
    headers: {
      Accept: 'application/vnd.github.cloak-preview+json',
      Authorization: `Bearer ${accessToken}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
  })

  if (!response.ok) {
    return 0
  }

  const data = (await response.json()) as { total_count?: number }
  return data.total_count ?? 0
}
