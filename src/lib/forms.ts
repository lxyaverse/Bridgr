export type UserRole = 'client' | 'freelancer'

export type Availability = 'available' | 'unavailable'

export function parseListField(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function formatCurrency(value: number | string): string {
  const numericValue = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(numericValue)) return '$0'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(numericValue)
}

export function isValidBudgetRange(min: number, max: number): boolean {
  return Number.isFinite(min) && Number.isFinite(max) && min >= 0 && max >= 0 && min <= max
}

export function isValidRateRange(min: number, max: number): boolean {
  return Number.isFinite(min) && Number.isFinite(max) && min >= 0 && max >= 0 && min <= max
}

export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}
