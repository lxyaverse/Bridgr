import { useEffect, useState } from 'react'
import DashboardShell from '@/components/DashboardShell'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'

/**
 * Freelancer payout details form.
 *
 * Stores bank account or UPI ID in freelancer_payout_details (separate table
 * from freelancer_profiles — see migration for why this isolation matters).
 *
 * PRODUCTION NOTE: Before going live, this form should:
 *   1. After saving UPI/bank details, call the RazorpayX Contacts API to create
 *      a contact and Fund Account for this freelancer. Store the returned
 *      razorpay_contact_id and razorpay_fund_account_id in this row.
 *   2. The razorpay_fund_account_id is what mockInitiatePayout() (in lib/payments.ts)
 *      replaces with a real RazorpayX Payout API call.
 *   3. Consider encrypting bank_account_number at rest (Supabase Vault or similar).
 */

type PayoutMethod = 'upi' | 'bank'

interface PayoutDetails {
  upi_id: string | null
  bank_account_number: string | null
  bank_ifsc: string | null
  bank_account_name: string | null
  razorpay_fund_account_id: string | null
}

export default function PayoutDetailsPage() {
  const { session } = useAuth()
  const [method, setMethod] = useState<PayoutMethod>('upi')
  const [upiId, setUpiId] = useState('')
  const [bankNumber, setBankNumber] = useState('')
  const [bankIfsc, setBankIfsc] = useState('')
  const [bankName, setBankName] = useState('')
  const [existing, setExisting] = useState<PayoutDetails | null>(null)
  const [freelancerProfileId, setFreelancerProfileId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    if (!session?.user) return

    const load = async () => {
      // Get the freelancer_profiles.id for this user
      const { data: fp } = await supabase
        .from('freelancer_profiles')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle()

      if (!fp) { setLoading(false); return }
      setFreelancerProfileId(fp.id as string)

      // Load existing payout details if any
      const { data: pd } = await supabase
        .from('freelancer_payout_details')
        .select('upi_id, bank_account_number, bank_ifsc, bank_account_name, razorpay_fund_account_id')
        .eq('freelancer_id', fp.id)
        .maybeSingle()

      if (pd) {
        const det = pd as PayoutDetails
        setExisting(det)
        if (det.upi_id) {
          setMethod('upi')
          setUpiId(det.upi_id)
        } else if (det.bank_account_number) {
          setMethod('bank')
          setBankNumber(det.bank_account_number)
          setBankIfsc(det.bank_ifsc ?? '')
          setBankName(det.bank_account_name ?? '')
        }
      }

      setLoading(false)
    }

    load()
  }, [session])

  const handleSave = async () => {
    if (!session?.user || !freelancerProfileId) return
    setMessage('')

    if (method === 'upi' && !upiId.trim()) {
      setMessage('Enter your UPI ID.')
      setIsError(true)
      return
    }
    if (method === 'bank' && (!bankNumber.trim() || !bankIfsc.trim() || !bankName.trim())) {
      setMessage('Fill in all bank details.')
      setIsError(true)
      return
    }

    setSaving(true)
    const payload =
      method === 'upi'
        ? {
            freelancer_id: freelancerProfileId,
            user_id: session.user.id,
            upi_id: upiId.trim(),
            bank_account_number: null,
            bank_ifsc: null,
            bank_account_name: null,
          }
        : {
            freelancer_id: freelancerProfileId,
            user_id: session.user.id,
            upi_id: "",
            bank_account_number: bankNumber.trim(),
            bank_ifsc: bankIfsc.trim().toUpperCase(),
            bank_account_name: bankName.trim(),
          }

    const { error } = await (supabase as any)
      .from('freelancer_payout_details')
      .upsert(payload, { onConflict: 'freelancer_id' })

    setSaving(false)
    if (error) {
      setMessage(error.message)
      setIsError(true)
    } else {
      setMessage('Payout details saved. In production, this triggers RazorpayX contact registration.')
      setIsError(false)
      setExisting(payload as unknown as PayoutDetails)
    }
  }

  if (loading) {
    return (
      <DashboardShell title="Payout Details">
        <div className="flex items-center justify-center py-24">
          <span className="text-sm text-[#55534F]">Loading…</span>
        </div>
      </DashboardShell>
    )
  }

  if (!freelancerProfileId) {
    return (
      <DashboardShell title="Payout Details">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-[#8A8780]">
          Create your freelancer profile first before adding payout details.
        </div>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell
      title="Payout Details"
      subtitle="Where you receive payment when a client approves a milestone."
    >
      <div className="mx-auto max-w-lg space-y-6">

        {/* Security note */}
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-xs text-[#55534F]">
          <p className="font-medium text-[#8A8780] mb-0.5">Privacy</p>
          Payout details are stored in an isolated table and are never visible to other users,
          including clients you work with. They are only used to initiate payouts on your behalf.
        </div>

        {/* Method selector */}
        <div className="flex rounded-lg border border-white/[0.07] bg-[#11131a] p-1">
          {(['upi', 'bank'] as PayoutMethod[]).map((m) => (
            <button
              key={m}
              onClick={() => setMethod(m)}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                method === m
                  ? 'bg-[#E8A045] text-[#0C0D11]'
                  : 'text-[#8A8780] hover:text-[#F0EEE8]'
              }`}
            >
              {m === 'upi' ? 'UPI ID' : 'Bank account'}
            </button>
          ))}
        </div>

        {/* UPI form */}
        {method === 'upi' && (
          <div className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6 space-y-4">
            <div>
              <label className="text-sm text-[#8A8780]">UPI ID</label>
              <input
                id="payout-upi-id"
                className="mt-1 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25"
                placeholder="yourname@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
              <p className="mt-1 text-xs text-[#55534F]">
                e.g. 9876543210@paytm, name@okhdfcbank
              </p>
            </div>
          </div>
        )}

        {/* Bank account form */}
        {method === 'bank' && (
          <div className="rounded-2xl border border-white/[0.07] bg-[#11131a] p-6 space-y-4">
            <div>
              <label className="text-sm text-[#8A8780]">Account holder name</label>
              <input
                id="payout-bank-name"
                className="mt-1 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25"
                placeholder="As on bank account"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-[#8A8780]">Account number</label>
              <input
                id="payout-bank-number"
                className="mt-1 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25 font-mono"
                placeholder="1234567890"
                value={bankNumber}
                onChange={(e) => setBankNumber(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-[#8A8780]">IFSC code</label>
              <input
                id="payout-bank-ifsc"
                className="mt-1 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[#F0EEE8] outline-none focus:border-white/25 font-mono uppercase"
                placeholder="HDFC0001234"
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
              />
            </div>
          </div>
        )}

        {/* Current saved method */}
        {existing?.razorpay_fund_account_id && (
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-300">
            ✓ Registered with RazorpayX · Fund account: {existing.razorpay_fund_account_id}
          </div>
        )}

        {/* Message */}
        {message && (
          <div className={`rounded-lg border px-4 py-3 text-sm ${
            isError
              ? 'border-rose-500/20 bg-rose-500/10 text-rose-300'
              : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
          }`}>
            {message}
          </div>
        )}

        <button
          id="payout-details-save"
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-xl bg-[#E8A045] py-3 text-sm font-semibold text-[#0C0D11] transition hover:brightness-110 disabled:opacity-60"
        >
          {saving ? 'Saving…' : existing ? 'Update payout details' : 'Save payout details'}
        </button>

        <p className="text-center text-xs text-[#55534F]">
          In production, saving triggers RazorpayX contact + fund account registration.
          See <code className="font-mono">lib/payments.ts</code> for integration details.
        </p>
      </div>
    </DashboardShell>
  )
}
