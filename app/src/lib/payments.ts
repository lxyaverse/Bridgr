/**
 * lib/payments.ts — Razorpay payment integration layer
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * THIS FILE IS THE ONLY PLACE RAZORPAY INTEGRATION NEEDS TO CHANGE.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * Currently: all functions are MOCKED. They simulate the Razorpay lifecycle
 * with realistic delays and occasional simulated failures, but make no real
 * API calls and move no real money.
 *
 * To wire in real Razorpay:
 *
 *   1. FUND MILESTONE (client payment):
 *      Replace mockFundMilestone() with the real flow:
 *        a. Call your backend (Supabase Edge Function) to create a Razorpay Order:
 *           POST /razorpay/create-order → { orderId, amount, currency }
 *        b. Open Razorpay Checkout with window.Razorpay({ key_id, order_id, ... })
 *        c. On checkout success, send { razorpay_order_id, razorpay_payment_id,
 *           razorpay_signature } to your webhook-processing Edge Function.
 *        d. The Edge Function verifies the signature using RAZORPAY_WEBHOOK_SECRET
 *           (HMAC-SHA256 of order_id + "|" + payment_id), then updates the
 *           milestone status to 'funded'. NEVER trust client-side success alone.
 *        e. Return the verified payment ID to the client for optimistic UI update.
 *
 *   2. INITIATE PAYOUT (freelancer payout):
 *      Replace mockInitiatePayout() with the real flow:
 *        a. Ensure freelancer has a razorpay_fund_account_id stored in
 *           freelancer_payout_details (created via RazorpayX Contacts + Fund Accounts API).
 *        b. Call your backend Edge Function to create a RazorpayX Payout:
 *           POST /razorpay/create-payout → { payoutId, status }
 *        c. RazorpayX will call your webhook on payout state changes
 *           (queued → processing → processed / failed / rejected).
 *        d. On 'processed' webhook: mark milestone 'paid', store razorpay_payout_id.
 *        e. On 'failed'/'rejected' webhook: store payout_error, do NOT mark as paid.
 *           Surface the failure clearly — payout failures must never be silent.
 *
 *   Required env vars (set as Supabase Edge Function secrets, never in frontend):
 *     RAZORPAY_KEY_ID       — starts with rzp_test_ (test) or rzp_live_ (live)
 *     RAZORPAY_KEY_SECRET   — used for webhook signature verification
 *     RAZORPAY_WEBHOOK_SECRET — set in Razorpay Dashboard → Settings → Webhooks
 *
 *   Required Razorpay account setup before going live:
 *     - Registered business entity (sole prop, LLP, or Pvt Ltd)
 *     - Business PAN + bank current account in business name
 *     - RazorpayX activation (separate from standard Payments account)
 *     - "Marketplace" product category approval from Razorpay team
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export interface FundMilestoneResult {
  success: boolean
  razorpayOrderId: string
  razorpayPaymentId: string
  error?: string
}

export interface InitiatePayoutResult {
  success: boolean
  razorpayPayoutId: string
  error?: string
}

// ── Configurable mock behavior ─────────────────────────────────────────────────

/** Set to true to force the next mock payment to fail (for testing failure UI). */
let _forceNextPaymentFailure = false
/** Set to true to force the next mock payout to fail (for testing failure UI). */
let _forceNextPayoutFailure = false

export function setForcePaymentFailure(fail: boolean) { _forceNextPaymentFailure = fail }
export function setForcePayoutFailure(fail: boolean) { _forceNextPayoutFailure = fail }

function syntheticId(prefix: string): string {
  return `${prefix}_mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// ── Mock: fund a milestone (simulates Razorpay Checkout) ──────────────────────

/**
 * MOCK — simulates the full Razorpay Checkout + webhook verification flow.
 *
 * In production, this function is replaced by the real Razorpay integration
 * described at the top of this file. The return shape stays identical.
 *
 * @param milestoneId  - The milestone being funded (for logging/tracking)
 * @param amountPaise  - Amount in paise (₹1 = 100 paise). In mock mode, unused.
 */
export async function mockFundMilestone(
  milestoneId: string,
  amountPaise: number,
): Promise<FundMilestoneResult> {
  // Simulate Razorpay Checkout open + user completing payment (~1.5s).
  await delay(1500)

  if (_forceNextPaymentFailure) {
    _forceNextPaymentFailure = false
    return {
      success: false,
      razorpayOrderId: syntheticId('order'),
      razorpayPaymentId: '',
      error: '[MOCK] Payment declined — card authentication failed. (Test failure path.)',
    }
  }

  // ~10% random failure rate in normal mock mode to keep failure UI testable
  // without needing to manually trigger it every time.
  if (Math.random() < 0.1) {
    return {
      success: false,
      razorpayOrderId: syntheticId('order'),
      razorpayPaymentId: '',
      error: '[MOCK] Payment failed — simulated random failure. Retry to proceed.',
    }
  }

  console.debug(`[payments.ts MOCK] Milestone ${milestoneId} funded. Amount: ₹${amountPaise / 100}`)

  return {
    success: true,
    razorpayOrderId: syntheticId('order'),
    razorpayPaymentId: syntheticId('pay'),
  }
}

// ── Mock: initiate payout to freelancer (simulates RazorpayX Payouts) ─────────

/**
 * MOCK — simulates the RazorpayX Payout initiation flow.
 *
 * In production, this function is replaced by the real RazorpayX integration
 * described at the top of this file. The return shape stays identical.
 *
 * @param milestoneId       - The milestone being paid out
 * @param amountPaise       - Amount in paise
 * @param fundAccountId     - The freelancer's razorpay_fund_account_id (from payout details)
 */
export async function mockInitiatePayout(
  milestoneId: string,
  amountPaise: number,
  fundAccountId: string,
): Promise<InitiatePayoutResult> {
  // Simulate RazorpayX API call (~1s).
  await delay(1000)

  if (_forceNextPayoutFailure) {
    _forceNextPayoutFailure = false
    return {
      success: false,
      razorpayPayoutId: '',
      error: '[MOCK] Payout rejected — invalid fund account. (Test failure path.)',
    }
  }

  console.debug(
    `[payments.ts MOCK] Payout for milestone ${milestoneId} initiated. ` +
    `Amount: ₹${amountPaise / 100}, fundAccount: ${fundAccountId}`
  )

  return {
    success: true,
    razorpayPayoutId: syntheticId('pout'),
  }
}
