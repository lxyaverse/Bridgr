export interface SiteConfig {
  language: string
  siteTitle: string
  siteDescription: string
}

export interface NavLink {
  label: string
  targetId: string
}

export interface NavigationConfig {
  brandMark: string
  links: NavLink[]
}

export interface StatItem {
  label: string
}

export interface HeroConfig {
  eyebrow: string
  titleLine1: string
  titleLine2: string
  description: string
  ctaPrimary: string
  ctaSecondary: string
  stats: StatItem[]
}

export interface HowItWorksStep {
  number: string
  title: string
  description: string
  glyph: string
}

export interface HowItWorksConfig {
  sectionLabel: string
  title: string
  steps: HowItWorksStep[]
}

export interface BulletPoint {
  text: string
}

export interface ForClientsConfig {
  sectionLabel: string
  title: string
  description: string
  bullets: BulletPoint[]
}

export interface ForFreelancersConfig {
  sectionLabel: string
  title: string
  description: string
  bullets: BulletPoint[]
}

export interface MilestoneStep {
  label: string
  status: 'completed' | 'active' | 'pending'
}

export interface TrustPoint {
  icon: string
  text: string
}

export interface EscrowConfig {
  sectionLabel: string
  title: string
  milestones: MilestoneStep[]
  trustPoints: TrustPoint[]
}

export interface PricingTier {
  name: string
  tokens: string
  price: string
  features: string[]
  popular?: boolean
  cta: string
}

export interface PricingConfig {
  sectionLabel: string
  title: string
  tiers: PricingTier[]
}

export interface FinalCTAConfig {
  title: string
  subtitle: string
  ctaPrimary: string
  ctaSecondary: string
}

export interface FooterColumn {
  heading: string
  entries: { text: string; href?: string }[]
}

export interface FooterConfig {
  tagline: string
  columns: FooterColumn[]
  copyright: string
  brandName: string
}

export interface SocialProofConfig {
  label: string
  companies: string[]
}

// === CONFIG DATA ===

export const siteConfig: SiteConfig = {
  language: "en",
  siteTitle: "Bridgr — Serious Talent. No Noise.",
  siteDescription: "Post a structured brief. Get 10 matched proposals. Hire with escrow-backed confidence.",
}

export const navigationConfig: NavigationConfig = {
  brandMark: "BRIDGR",
  links: [
    { label: "How it Works", targetId: "how-it-works" },
    { label: "For Clients", targetId: "for-clients" },
    { label: "For Freelancers", targetId: "for-freelancers" },
    { label: "Pricing", targetId: "pricing" },
  ],
}

export const heroConfig: HeroConfig = {
  eyebrow: "◆ Vetted Talent Network",
  titleLine1: "Serious talent.",
  titleLine2: "No noise.",
  description: "Post a structured brief. Get 10 matched proposals. Hire with escrow-backed confidence.",
  ctaPrimary: "Post a Project →",
  ctaSecondary: "Apply as Freelancer ↗",
  stats: [
    { label: "94% match rate" },
    { label: "Max 10 proposals" },
    { label: "Escrow protected" },
    { label: "Zero spam" },
  ],
}

export const socialProofConfig: SocialProofConfig = {
  label: "Trusted by teams at",
  companies: ["Notion", "Linear", "Vercel", "Loom", "Stripe"],
}

export const howItWorksConfig: HowItWorksConfig = {
  sectionLabel: "HOW IT WORKS",
  title: "From brief to hired in 48 hours.",
  steps: [
    {
      number: "01",
      title: "Post a structured brief",
      description: "No blank text boxes. 12-field intake captures scope, stack, timeline, and budget. AI scores completeness before it goes live.",
      glyph: "⊕",
    },
    {
      number: "02",
      title: "Receive matched proposals",
      description: "Our engine filters by skills, timezone, budget, and track record. You get max 10 qualified proposals — no bidding wall.",
      glyph: "◎",
    },
    {
      number: "03",
      title: "Hire with escrow",
      description: "Milestone-based contracts. Client funds escrow before work starts. Funds release on approval — auto-releases after 14 days.",
      glyph: "◈",
    },
  ],
}

export const forClientsConfig: ForClientsConfig = {
  sectionLabel: "FOR CLIENTS",
  title: "You review a shortlist, not a spam wall.",
  description: "Every proposal is pre-screened for skill match, availability, and budget fit. No copy-paste cover letters. No irrelevant pitches.",
  bullets: [
    { text: "Structured briefs eliminate back-and-forth" },
    { text: "AI scores proposals for relevance and completeness" },
    { text: "Compare portfolios side-by-side in one view" },
    { text: "Escrow holds funds until you approve deliverables" },
  ],
}

export const forFreelancersConfig: ForFreelancersConfig = {
  sectionLabel: "FOR FREELANCERS",
  title: "Apply only to jobs you'll win.",
  description: "Token-based proposals mean every application is intentional. The cap on submissions means yours gets real attention.",
  bullets: [
    { text: "Token cost filters out low-effort spam" },
    { text: "Proposal cap guarantees visibility" },
    { text: "Match scores show fit before you apply" },
    { text: "Escrow protection on every contract" },
  ],
}

export const escrowConfig: EscrowConfig = {
  sectionLabel: "MILESTONE ESCROW",
  title: "Payment you can count on.",
  milestones: [
    { label: "Discovery", status: "completed" },
    { label: "Design", status: "completed" },
    { label: "Development", status: "active" },
    { label: "Handoff", status: "pending" },
  ],
  trustPoints: [
    { icon: "●", text: "Client funds before work starts" },
    { icon: "◷", text: "Auto-release after 14 days" },
    { icon: "◈", text: "Dispute resolution within 48hrs" },
  ],
}

export const pricingConfig: PricingConfig = {
  sectionLabel: "TOKEN PACKS",
  title: "Buy tokens. Unlock opportunities.",
  tiers: [
    {
      name: "Starter",
      tokens: "20",
      price: "$9",
      features: [
        "20 proposal tokens",
        "Basic match filtering",
        "Standard support",
        "14-day escrow hold",
        "1 active contract",
      ],
      cta: "Get Started",
    },
    {
      name: "Pro",
      tokens: "60",
      price: "$24",
      popular: true,
      features: [
        "60 proposal tokens",
        "Priority match ranking",
        "Priority support",
        "7-day escrow hold",
        "3 active contracts",
        "Skill badge verification",
      ],
      cta: "Go Pro",
    },
    {
      name: "Studio",
      tokens: "200",
      price: "$69",
      features: [
        "200 proposal tokens",
        "Top-tier match ranking",
        "Dedicated account manager",
        "3-day escrow hold",
        "Unlimited contracts",
        "Team collaboration tools",
      ],
      cta: "Go Studio",
    },
  ],
}

export const finalCTAConfig: FinalCTAConfig = {
  title: "Build something worth building.",
  subtitle: "Join 4,200 vetted freelancers and 900 companies already on Bridgr.",
  ctaPrimary: "Post a Project",
  ctaSecondary: "Join as Freelancer",
}

export const footerConfig: FooterConfig = {
  tagline: "Serious talent. No noise.",
  brandName: "BRIDGR",
  copyright: "© 2025 Bridgr. All rights reserved.",
  columns: [
    {
      heading: "Platform",
      entries: [
        { text: "Post a Job", href: "#" },
        { text: "Find Talent", href: "#" },
        { text: "How Tokens Work", href: "#" },
        { text: "Escrow Explained", href: "#" },
      ],
    },
    {
      heading: "Freelancers",
      entries: [
        { text: "Getting Started", href: "#" },
        { text: "Skill Assessments", href: "#" },
        { text: "Career Tiers", href: "#" },
        { text: "Token Economics", href: "#" },
      ],
    },
    {
      heading: "Company",
      entries: [
        { text: "About", href: "#" },
        { text: "Blog", href: "#" },
        { text: "Careers", href: "#" },
        { text: "Dispute Resolution", href: "#" },
      ],
    },
  ],
}
