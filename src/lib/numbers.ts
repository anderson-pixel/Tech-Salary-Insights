const NON_NUMERIC = /[^\d,.\-]/g
const ONLY_DIGITS = /\D+/g

export function isBlank(raw: unknown): boolean {
  return raw === null || raw === undefined || String(raw).trim() === ''
}

export function parseAmount(raw: unknown): number | null {
  if (isBlank(raw)) return null
  const cleaned = String(raw).replace(NON_NUMERIC, '').replace(/-{2,}/g, '-').replace(/[.-]+$/g, '')
  if (!cleaned) return null

  if (cleaned.includes(',')) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.')
    const parsed = Number(normalized)
    return Number.isFinite(parsed) ? parsed : null
  }

  const direct = Number(cleaned)
  if (Number.isFinite(direct)) return direct

  const fallback = Number(cleaned.replace(/\./g, ''))
  return Number.isFinite(fallback) ? fallback : null
}

export function parseInteger(raw: unknown): number | null {
  if (isBlank(raw)) return null
  const digits = String(raw).replace(ONLY_DIGITS, '')
  if (!digits) return null
  const parsed = Number(digits)
  return Number.isFinite(parsed) ? parsed : null
}

export function looksLikeInteger(raw: unknown): boolean {
  return /participante|pessoas|respostas|amostra|total/i.test(String(raw ?? ''))
}
