export function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export function normalizeKey(value: string): string {
  return stripAccents(String(value ?? ''))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function capitalize(value: string): string {
  const trimmed = String(value ?? '').trim()
  if (!trimmed) return trimmed
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

const MODALITY_PREFIX = /^(media|m[eé]dia|valor|total)\s+/i

export function extractModalityLabel(item: string): string {
  const stripped = String(item ?? '').replace(MODALITY_PREFIX, '').trim()
  const words = stripped.split(/\s+/)
  const last = words[words.length - 1] ?? stripped
  if (words.length > 1 && /^[A-Za-zÀ-ÿ]{2,6}$/.test(last)) return last.toUpperCase()
  return capitalize(stripped)
}

const ITEM_LABEL_ALIASES: Record<string, string> = {
  outro: 'Outro(Techlead)',
  'outro especialista tech lead principal': 'Outro(Techlead)',
  'delphi object pascal': 'Delphi',
  'c sharp': 'C#',
  'objective c': 'Objective-C',
  'golang': 'Go',
}

export function canonicalItemLabel(item: string): string {
  const key = normalizeKey(item)
  return ITEM_LABEL_ALIASES[key] ?? String(item ?? '').trim()
}
