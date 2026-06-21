import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/forms'
import type { CodeforcesStats } from '@/lib/codeforces'
import type { LeetCodeStats } from '@/lib/leetcode'
import CodingStatsBadges from '@/components/CodingStatsBadges'

interface GitHubStats {
  login?: string
  publicRepoCount?: number
  commitsLast12Months?: number
  topLanguages?: Array<{ language: string; bytes: number }>
  hasActivity?: boolean
  verifiedAt?: string
}

interface PublicProfile {
  id: string
  name: string
  bio: string
  skill_tags: string[]
  portfolio_links: string[]
  availability: 'available' | 'unavailable'
  expected_rate_min: number
  expected_rate_max: number
  github_stats: GitHubStats | null
  leetcode_stats: LeetCodeStats | null
  codeforces_stats: CodeforcesStats | null
}

type PageState = 'loading' | 'found' | 'not-found' | 'error'

export default function FreelancerProfilePage() {
  const { id } = useParams<{ id: string }>()
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [state, setState] = useState<PageState>('loading')

  useEffect(() => {
    if (!id) {
      setState('not-found')
      return
    }

    setState('loading')
    let mounted = true

    supabase
      .from('freelancer_profiles')
      .select('id, name, bio, skill_tags, portfolio_links, availability, expected_rate_min, expected_rate_max, github_stats, leetcode_stats, codeforces_stats')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!mounted) return
        if (error) { setState('error'); return }
        if (!data) { setState('not-found'); return }
        setProfile(data as PublicProfile)
        setState('found')
      })

    return () => { mounted = false }
  }, [id])

  // ── Loading ──
  if (state === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0C0D11]">
        <span className="text-sm text-[#55534F]">Loading profile…</span>
      </div>
    )
  }

  // ── Not found ──
  if (state === 'not-found' || state === 'error') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0C0D11] px-4 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045] mb-4">404</p>
        <h1 className="font-display text-3xl font-bold text-[#F0EEE8]">Profile not found</h1>
        <p className="mt-3 max-w-sm text-sm text-[#8A8780]">
          {state === 'error'
            ? 'Something went wrong loading this profile.'
            : "This freelancer profile doesn't exist or may have been removed."}
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center rounded-lg border border-white/10 px-5 py-2.5 text-sm text-[#F0EEE8] transition hover:border-white/20 hover:bg-white/5"
        >
          ← Back to Bridgr
        </Link>
      </div>
    )
  }

  if (!profile) return null
  const gh = profile.github_stats

  return (
    <div className="min-h-screen bg-[#0C0D11]">
      {/* Minimal top bar */}
      <header className="border-b border-white/[0.07] bg-[#0C0D11]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-[17px] font-bold tracking-tight text-[#F0EEE8] transition-opacity hover:opacity-80"
          >
            <span className="text-[#E8A045] text-sm">◆</span>
            BRIDGR
          </Link>
          <Link
            to="/"
            className="text-sm text-[#8A8780] transition hover:text-[#F0EEE8]"
          >
            ← Back
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        {/* Hero section */}
        <div className="mb-8">
          {/* Availability badge */}
          <div className="mb-4 flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                profile.availability === 'available'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                  : 'border-white/10 bg-white/5 text-[#55534F]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  profile.availability === 'available' ? 'bg-emerald-400' : 'bg-[#55534F]'
                }`}
              />
              {profile.availability === 'available' ? 'Available for work' : 'Currently unavailable'}
            </span>
          </div>

          <h1 className="font-display text-4xl font-bold text-[#F0EEE8] sm:text-5xl">
            {profile.name}
          </h1>

          {profile.bio && (
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#8A8780]">{profile.bio}</p>
          )}

          {/* Rate */}
          <div className="mt-4">
            <span className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-[#F0EEE8]">
              {formatCurrency(profile.expected_rate_min)} – {formatCurrency(profile.expected_rate_max)}/hr
            </span>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-[1fr_320px]">
          {/* Left column */}
          <div className="space-y-6">
            {/* Skills */}
            <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6">
              <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045]">
                Skills
              </h2>
              {profile.skill_tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {profile.skill_tags.map((s) => (
                    <span
                      key={s}
                      className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-[#F0EEE8]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#55534F]">No skills listed.</p>
              )}
            </section>

            {/* GitHub verification */}
            <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6">
              <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045]">
                Build-in-Public Verification
              </h2>
              {gh?.hasActivity ? (
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <span className="text-emerald-400">✓</span>
                    <p className="font-medium text-emerald-300">GitHub Verified — @{gh.login}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-center">
                      <p className="font-display text-2xl font-bold text-[#F0EEE8]">
                        {gh.commitsLast12Months ?? 0}
                      </p>
                      <p className="mt-0.5 text-xs text-[#55534F]">Commits (12 mo)</p>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-center">
                      <p className="font-display text-2xl font-bold text-[#F0EEE8]">
                        {gh.publicRepoCount ?? 0}
                      </p>
                      <p className="mt-0.5 text-xs text-[#55534F]">Public repos</p>
                    </div>
                    {gh.topLanguages && gh.topLanguages.length > 0 && (
                      <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-center col-span-2 sm:col-span-1">
                        <p className="font-display text-lg font-bold text-[#F0EEE8] truncate">
                          {gh.topLanguages[0].language}
                        </p>
                        <p className="mt-0.5 text-xs text-[#55534F]">Top language</p>
                      </div>
                    )}
                  </div>

                  {gh.topLanguages && gh.topLanguages.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {gh.topLanguages.map((l) => (
                        <span
                          key={l.language}
                          className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-[#8A8780]"
                        >
                          {l.language}
                        </span>
                      ))}
                    </div>
                  )}

                  {gh.verifiedAt && (
                    <p className="mt-3 text-xs text-[#55534F]">
                      Last verified {new Date(gh.verifiedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
                  <span className="text-[#55534F] text-lg">○</span>
                  <div>
                    <p className="text-sm text-[#8A8780]">GitHub not connected</p>
                    <p className="mt-0.5 text-xs text-[#55534F]">
                      This freelancer hasn't linked their GitHub account yet.
                    </p>
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6">
              <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045]">
                Competitive Programming
              </h2>
              <CodingStatsBadges
                leetcode={profile.leetcode_stats}
                codeforces={profile.codeforces_stats}
              />
            </section>
          </div>

          {/* Right column — portfolio */}
          <div className="space-y-4">
            {profile.portfolio_links.length > 0 && (
              <section className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-5">
                <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045]">
                  Portfolio
                </h2>
                <div className="space-y-2">
                  {profile.portfolio_links.map((link) => {
                    let display = link
                    try {
                      const u = new URL(link)
                      display = u.hostname + u.pathname.replace(/\/$/, '')
                    } catch {
                      // not a valid URL, show as-is
                    }
                    return (
                      <a
                        key={link}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 text-sm text-[#8A8780] transition hover:border-white/[0.12] hover:text-[#F0EEE8]"
                      >
                        <span className="text-[#E8A045] text-xs">↗</span>
                        <span className="truncate">{display}</span>
                      </a>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Hire CTA */}
            <div className="rounded-2xl border border-[#E8A045]/20 bg-[#E8A045]/5 p-5 text-center">
              <p className="text-sm font-medium text-[#F0EEE8]">Want to hire {profile.name.split(' ')[0]}?</p>
              <p className="mt-1 text-xs text-[#8A8780]">
                Post a project brief and the matching engine will surface the best fit.
              </p>
              <Link
                to="/#for-clients"
                className="mt-4 inline-flex items-center rounded-lg bg-[#E8A045] px-4 py-2 text-sm font-semibold text-[#0C0D11] transition hover:brightness-110"
              >
                Post a brief →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
