import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatCurrency, parseListField } from '@/lib/forms'
import { useAuth } from '@/lib/auth-context'
import { validateFreelancerProfileInput } from '@/lib/validators'

interface FreelancerProfileRow {
  id: string
  name: string
  skill_tags: string[]
  portfolio_links: string[]
  availability: 'available' | 'unavailable'
  expected_rate_min: number
  expected_rate_max: number
  bio: string
  github_stats: {
    login?: string
    publicRepoCount?: number
    commitsLast12Months?: number
    topLanguages?: Array<{ language: string; bytes: number }>
    hasActivity?: boolean
    verifiedAt?: string
  } | null
  created_at: string
}

export default function FreelancerProfileForm() {
  const { session, openSignup, connectGitHub, pendingGitHubStats, clearPendingGitHubStats } = useAuth()
  const [name, setName] = useState('')
  const [skillTags, setSkillTags] = useState('')
  const [portfolioLinks, setPortfolioLinks] = useState('')
  const [availability, setAvailability] = useState<'available' | 'unavailable'>('available')
  const [rateMin, setRateMin] = useState('')
  const [rateMax, setRateMax] = useState('')
  const [bio, setBio] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isConnectingGitHub, setIsConnectingGitHub] = useState(false)
  const [latestProfile, setLatestProfile] = useState<FreelancerProfileRow | null>(null)

  useEffect(() => {
    if (!session?.user) {
      setLatestProfile(null)
      return
    }

    let active = true

    supabase
      .from('freelancer_profiles')
      .select('id, name, skill_tags, portfolio_links, availability, expected_rate_min, expected_rate_max, bio, github_stats, created_at')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setLatestProfile(data as FreelancerProfileRow | null)
      })

    return () => {
      active = false
    }
  }, [session])

  // If pendingGitHubStats arrived (GitHub redirect returned), pre-populate a
  // status message to inform the user to save their profile.
  useEffect(() => {
    if (pendingGitHubStats) {
      setStatusMessage(
        `GitHub connected as @${pendingGitHubStats.login}. Save your profile below to store the verification.`
      )
    }
  }, [pendingGitHubStats])

  const handleSubmit = async () => {
    setStatusMessage('')

    if (!session?.user) {
      setStatusMessage('Please create an account first.')
      openSignup('freelancer')
      return
    }

    const parsedRateMin = Number(rateMin)
    const parsedRateMax = Number(rateMax)
    const validationErrors = validateFreelancerProfileInput({
      name,
      skillTags,
      portfolioLinks,
      availability,
      rateMin: parsedRateMin,
      rateMax: parsedRateMax,
      bio,
    })

    if (validationErrors.length > 0) {
      setStatusMessage(validationErrors[0])
      return
    }

    setIsSubmitting(true)
    try {
      // Priority: pending stats from the just-completed GitHub OAuth flow >
      // existing saved stats from the loaded profile row.
      const githubStats = pendingGitHubStats ?? latestProfile?.github_stats ?? null

      const { data, error } = await supabase
        .from('freelancer_profiles')
        .upsert(
          {
            user_id: session.user.id,
            name: name.trim(),
            skill_tags: parseListField(skillTags),
            portfolio_links: parseListField(portfolioLinks),
            availability,
            expected_rate_min: parsedRateMin,
            expected_rate_max: parsedRateMax,
            bio: bio.trim(),
            github_stats: githubStats,
          },
          { onConflict: 'user_id' }
        )
        .select('id, name, skill_tags, portfolio_links, availability, expected_rate_min, expected_rate_max, bio, github_stats, created_at')
        .single()

      if (error) throw error

      const savedProfile = data as FreelancerProfileRow
      setLatestProfile(savedProfile)
      clearPendingGitHubStats()
      setStatusMessage(
        savedProfile.github_stats?.hasActivity
          ? 'Profile saved with GitHub verification.'
          : 'Freelancer profile saved to Supabase.'
      )
      setName('')
      setSkillTags('')
      setPortfolioLinks('')
      setAvailability('available')
      setRateMin('')
      setRateMax('')
      setBio('')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Unable to save freelancer profile.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConnectGitHub = async () => {
    setIsConnectingGitHub(true)
    setStatusMessage('')
    try {
      await connectGitHub()
      // Execution may not reach here — connectGitHub redirects the page.
    } catch (error) {
      setIsConnectingGitHub(false)
      setStatusMessage(error instanceof Error ? error.message : 'Unable to start GitHub connect flow.')
    }
  }

  // Determine the GitHub verification state to render.
  const savedGitHubStats = latestProfile?.github_stats
  const activeGitHubStats = pendingGitHubStats ?? savedGitHubStats

  return (
    <div className="space-y-5 rounded-[24px] border border-white/10 bg-[#11131a] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.4),0_8px_24px_rgba(0,0,0,0.3)]">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045]">Freelancer signup/profile</p>
        <h3 className="font-display text-2xl text-[#F0EEE8]">Build your real freelancer profile</h3>
        <p className="text-sm leading-6 text-[#8A8780]">This writes to Supabase and feeds into the matching engine. GitHub verification boosts your ranking with real activity data.</p>
      </div>

      {/* GitHub verification panel */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="font-medium text-[#F0EEE8]">Build-in-public verification</p>
            {activeGitHubStats?.hasActivity ? (
              <div className="mt-2 space-y-1">
                <p className="text-sm font-medium text-emerald-400">
                  ✓ Verified as @{activeGitHubStats.login}
                </p>
                <p className="text-sm text-[#8A8780]">
                  {activeGitHubStats.commitsLast12Months ?? 0} commits in the last 12 months
                  {activeGitHubStats.publicRepoCount !== undefined
                    ? ` · ${activeGitHubStats.publicRepoCount} public repos`
                    : ''}
                </p>
                {activeGitHubStats.topLanguages && activeGitHubStats.topLanguages.length > 0 && (
                  <p className="text-sm text-[#8A8780]">
                    Top languages: {activeGitHubStats.topLanguages.slice(0, 3).map((l) => l.language).join(', ')}
                  </p>
                )}
                {pendingGitHubStats && !savedGitHubStats?.hasActivity && (
                  <p className="text-xs text-amber-400 mt-1">Save your profile below to persist this verification.</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#8A8780] mt-1">
                Connect GitHub to store public repo count, recent commits, and top languages on your profile. Verified freelancers get a matching boost.
              </p>
            )}
          </div>
          {!activeGitHubStats?.hasActivity && (
            <button
              className="flex-shrink-0 rounded-lg border border-white/15 px-4 py-2 text-sm text-[#F0EEE8] transition hover:border-white/25 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleConnectGitHub}
              disabled={isConnectingGitHub}
            >
              {isConnectingGitHub ? 'Redirecting…' : 'Connect GitHub'}
            </button>
          )}
        </div>
      </div>

      {!session?.user ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-[#8A8780]">
          <p className="font-medium text-[#F0EEE8]">Create your account first</p>
          <p className="mt-1">Use sign up to create your freelancer account, then return here to save your profile.</p>
          <button className="mt-3 rounded-lg border border-white/15 px-4 py-2 text-sm text-[#F0EEE8]" onClick={() => openSignup('freelancer')}>Sign up as freelancer</button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Name</label>
            <input id="freelancer-name" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your full name" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Skill tags</label>
            <input id="freelancer-skills" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={skillTags} onChange={(event) => setSkillTags(event.target.value)} placeholder="React, TypeScript, Next.js" />
            <p className="text-xs text-[#55534F]">Comma-separated. Must match brief's required_skills for skill-score credit.</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Portfolio links</label>
            <textarea id="freelancer-portfolio" className="min-h-20 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={portfolioLinks} onChange={(event) => setPortfolioLinks(event.target.value)} placeholder="https://your-portfolio.com, https://github.com/you" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Availability</label>
            <select id="freelancer-availability" className="w-full rounded-md border border-white/10 bg-[#11131a] px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={availability} onChange={(event) => setAvailability(event.target.value as 'available' | 'unavailable')}>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
            </select>
            <p className="text-xs text-[#55534F]">Unavailable freelancers are excluded from all match results.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Expected rate min ($/hr)</label>
              <input id="freelancer-rate-min" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" type="number" value={rateMin} onChange={(event) => setRateMin(event.target.value)} placeholder="40" />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Expected rate max ($/hr)</label>
              <input id="freelancer-rate-max" className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" type="number" value={rateMax} onChange={(event) => setRateMax(event.target.value)} placeholder="80" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#8A8780]">Bio</label>
            <textarea id="freelancer-bio" className="min-h-28 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25" value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Short intro, preferred projects, and experience." />
          </div>
          <button
            id="freelancer-submit"
            className="w-full rounded-lg bg-[#E8A045] px-4 py-3 font-semibold text-[#0C0D11] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            onClick={handleSubmit}
          >
            {isSubmitting ? 'Saving profile…' : 'Save freelancer profile'}
          </button>
        </div>
      )}

      <p className="min-h-6 text-sm text-[#8A8780]">{statusMessage}</p>

      {/* Latest saved profile display */}
      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#E8A045]">Latest saved profile</p>
          <span className="text-xs text-[#55534F]">Live Supabase data</span>
        </div>
        {latestProfile ? (
          <div className="space-y-3">
            <h4 className="font-display text-lg text-[#F0EEE8]">{latestProfile.name}</h4>
            <p className="text-sm leading-6 text-[#8A8780]">{latestProfile.bio}</p>

            {/* GitHub verification badge */}
            {latestProfile.github_stats?.hasActivity ? (
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                <p className="font-medium text-emerald-100">
                  ✓ GitHub Verified — @{latestProfile.github_stats.login}
                </p>
                <p className="mt-1">
                  {latestProfile.github_stats.commitsLast12Months ?? 0} commits in the last 12 months
                  {latestProfile.github_stats.publicRepoCount !== undefined
                    ? ` · ${latestProfile.github_stats.publicRepoCount} public repos`
                    : ''}
                </p>
                {latestProfile.github_stats.topLanguages && latestProfile.github_stats.topLanguages.length > 0 && (
                  <p className="mt-1">
                    Top languages: {latestProfile.github_stats.topLanguages.slice(0, 3).map((l) => l.language).join(', ')}
                  </p>
                )}
                <p className="mt-1 text-xs text-emerald-200/60">
                  Verified {latestProfile.github_stats.verifiedAt
                    ? new Date(latestProfile.github_stats.verifiedAt).toLocaleDateString()
                    : 'recently'}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-[#8A8780]">
                GitHub not connected. Connect above and re-save to add verified activity data and boost match rankings.
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {latestProfile.skill_tags.map((skill) => (
                <span key={skill} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-[#8A8780]">{skill}</span>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#55534F]">Availability</p>
                <p className={latestProfile.availability === 'available' ? 'text-emerald-400' : 'text-rose-400'}>
                  {latestProfile.availability}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#55534F]">Rate expectation</p>
                <p className="text-[#F0EEE8]">
                  {formatCurrency(latestProfile.expected_rate_min)} – {formatCurrency(latestProfile.expected_rate_max)}/hr
                </p>
              </div>
            </div>
            {latestProfile.portfolio_links.length > 0 && (
              <p className="text-xs text-[#55534F]">{latestProfile.portfolio_links.length} portfolio link(s)</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-[#8A8780]">No profile saved yet. Submit one to see the live database record here.</p>
        )}
      </div>
    </div>
  )
}
