import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/lib/auth-context'
import type { UserRole } from '@/lib/forms'

export default function AuthDialog() {
  const {
    dialogOpen,
    dialogMode,
    preferredRole,
    closeDialog,
    signIn,
    signUp,
    pendingConfirmationEmail,
    resendConfirmation,
  } = useAuth()

  const [mode, setMode] = useState<'login' | 'signup'>(dialogMode)
  const [role, setRole] = useState<UserRole>(preferredRole)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)

  useEffect(() => {
    if (!dialogOpen) return
    setMode(dialogMode)
    setRole(preferredRole)
    setStatusMessage('')
  }, [dialogMode, dialogOpen, preferredRole])

  // Cooldown timer for resend button (60s)
  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  const handleLogin = async () => {
    setIsSubmitting(true)
    setStatusMessage('')
    try {
      await signIn(loginEmail, loginPassword)
      setStatusMessage('Signed in successfully.')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Sign in failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSignup = async () => {
    setIsSubmitting(true)
    setStatusMessage('')
    try {
      await signUp({ fullName, email: signupEmail, password: signupPassword, role })
      // If signUp detected email confirm is ON, pendingConfirmationEmail will be non-null
      // and the dialog stays open to show the confirmation screen.
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Sign up failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResend = async () => {
    if (!pendingConfirmationEmail || resendCooldown > 0) return
    setStatusMessage('')
    try {
      await resendConfirmation(pendingConfirmationEmail)
      setResendCooldown(60)
      setStatusMessage('Confirmation email resent.')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Resend failed.')
    }
  }

  // ── Check-your-email screen ──────────────────────────────────────────────────
  // Shown when signUp returned a user but no session (email confirmation is ON).
  if (pendingConfirmationEmail) {
    return (
      <Dialog open={dialogOpen} onOpenChange={(open) => (!open ? closeDialog() : undefined)}>
        <DialogContent className="max-w-md border border-white/10 bg-[#11131a] text-[#F0EEE8] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Check your email</DialogTitle>
            <DialogDescription className="text-[#8A8780]">
              We've sent a confirmation link to your inbox.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-2 space-y-5">
            {/* Email callout */}
            <div className="rounded-xl border border-[#E8A045]/20 bg-[#E8A045]/5 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.12em] text-[#55534F] mb-1">Sent to</p>
              <p className="font-mono text-sm text-[#F0EEE8]">{pendingConfirmationEmail}</p>
            </div>

            <ol className="space-y-2 text-sm text-[#8A8780]">
              <li className="flex gap-2"><span className="text-[#E8A045]">1.</span> Open the email from Bridgr.</li>
              <li className="flex gap-2"><span className="text-[#E8A045]">2.</span> Click the confirmation link inside.</li>
              <li className="flex gap-2"><span className="text-[#E8A045]">3.</span> You'll be redirected to your dashboard automatically.</li>
            </ol>

            {/* Resend */}
            <div className="flex items-center gap-3">
              <button
                id="resend-confirmation-btn"
                onClick={handleResend}
                disabled={resendCooldown > 0}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#8A8780] transition hover:border-white/20 hover:text-[#F0EEE8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend email'}
              </button>
              <button
                onClick={closeDialog}
                className="text-sm text-[#55534F] transition hover:text-[#8A8780]"
              >
                Close
              </button>
            </div>

            {statusMessage && (
              <p className="text-sm text-[#8A8780]">{statusMessage}</p>
            )}

            <p className="text-xs text-[#55534F]">
              No email? Check your spam folder. Links expire after 24 hours.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  // ── Normal login / signup form ────────────────────────────────────────────────
  return (
    <Dialog open={dialogOpen} onOpenChange={(open) => (!open ? closeDialog() : undefined)}>
      <DialogContent className="max-w-2xl border border-white/10 bg-[#11131a] text-[#F0EEE8] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Access Bridgr</DialogTitle>
          <DialogDescription className="text-[#8A8780]">
            Use Supabase Auth for sign in and sign up. After that, you can create a real client brief or freelancer profile.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={mode} onValueChange={(value) => setMode(value as 'login' | 'signup')}>
          <TabsList className="grid w-full grid-cols-2 bg-white/5">
            <TabsTrigger value="login">Sign in</TabsTrigger>
            <TabsTrigger value="signup">Sign up</TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="mt-6 space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Email</label>
              <Input value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} type="email" placeholder="you@example.com" className="border-white/10 bg-white/5 text-[#F0EEE8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Password</label>
              <Input value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} type="password" placeholder="••••••••" className="border-white/10 bg-white/5 text-[#F0EEE8]" />
            </div>
            <button
              className="w-full rounded-lg bg-[#E8A045] px-4 py-3 font-semibold text-[#0C0D11] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleLogin}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </TabsContent>

          <TabsContent value="signup" className="mt-6 space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Full name</label>
              <Input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" className="border-white/10 bg-white/5 text-[#F0EEE8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Email</label>
              <Input value={signupEmail} onChange={(event) => setSignupEmail(event.target.value)} type="email" placeholder="you@example.com" className="border-white/10 bg-white/5 text-[#F0EEE8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Password</label>
              <Input value={signupPassword} onChange={(event) => setSignupPassword(event.target.value)} type="password" placeholder="••••••••" className="border-white/10 bg-white/5 text-[#F0EEE8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-[#8A8780]">Role</label>
              <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
                <SelectTrigger className="w-full border-white/10 bg-white/5 text-[#F0EEE8]">
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client">Client</SelectItem>
                  <SelectItem value="freelancer">Freelancer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <button
              className="w-full rounded-lg bg-[#E8A045] px-4 py-3 font-semibold text-[#0C0D11] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleSignup}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </TabsContent>
        </Tabs>

        <p className="min-h-6 text-sm text-[#8A8780]">{statusMessage}</p>
      </DialogContent>
    </Dialog>
  )
}
