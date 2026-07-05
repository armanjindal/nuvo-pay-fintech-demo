// Small shared formatting helpers used across the dashboard.

export function money(cents: number, currency = 'usd') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(cents / 100)
}

export function time(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour12: false })
}

export function date(iso: string) {
  return new Date(iso).toLocaleString('en-US', { hour12: false })
}

export const BRAND_LABEL: Record<string, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'Amex',
  discover: 'Discover',
}
