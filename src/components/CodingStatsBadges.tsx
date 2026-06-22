import type { CodeforcesStats } from '@/lib/codeforces'
import type { LeetCodeStats } from '@/lib/leetcode'

interface Props {
  leetcode: LeetCodeStats | null | undefined
  codeforces: CodeforcesStats | null | undefined
  compact?: boolean
}

export default function CodingStatsBadges({ leetcode, codeforces, compact = false }: Props) {
  const hasLeetCode = leetcode?.hasActivity
  const hasCodeforces = codeforces?.hasActivity

  if (!hasLeetCode && !hasCodeforces) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
        <span className="text-[#55534F] text-lg">○</span>
        <div>
          <p className="text-sm text-[#8A8780]">LeetCode / Codeforces not verified</p>
          {!compact && (
            <p className="mt-0.5 text-xs text-[#55534F]">
              No competitive programming profiles linked yet.
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {hasLeetCode && leetcode && (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="text-emerald-400">✓</span>
            <p className="font-medium text-emerald-300">LeetCode — {leetcode.username}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Total solved" value={leetcode.totalSolved} />
            <StatTile label="Easy" value={leetcode.easySolved} />
            <StatTile label="Medium" value={leetcode.mediumSolved} />
            <StatTile label="Hard" value={leetcode.hardSolved} />
          </div>
          {leetcode.ranking != null && (
            <p className="mt-2 text-xs text-[#55534F]">Global ranking #{leetcode.ranking.toLocaleString()}</p>
          )}
        </div>
      )}

      {hasCodeforces && codeforces && (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="text-emerald-400">✓</span>
            <p className="font-medium text-emerald-300">Codeforces — {codeforces.username}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile label="Rating" value={codeforces.rating ?? '—'} />
            <StatTile label="Max rating" value={codeforces.maxRating ?? '—'} />
            <StatTile label="Rank" value={codeforces.rank ?? codeforces.maxRank ?? '—'} />
          </div>
        </div>
      )}
    </div>
  )
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-center">
      <p className="font-display text-2xl font-bold text-[#F0EEE8]">{value}</p>
      <p className="mt-0.5 text-xs text-[#55534F]">{label}</p>
    </div>
  )
}
