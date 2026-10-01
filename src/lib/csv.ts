export type Row = string[]

function pushRow(rows: Row[], cells: string[]): void {
  const trimmed = cells.map((cell) => cell.trim())
  while (trimmed.length > 0 && trimmed[trimmed.length - 1] === '') trimmed.pop()
  while (trimmed.length > 0 && trimmed[0] === '') trimmed.shift()
  if (trimmed.length === 0) return
  if (trimmed.every((cell) => cell === '')) return
  rows.push(trimmed)
}

export function parseDelimited(text: string, delimiter = ','): Row[] {
  const source = String(text ?? '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')

  const rows: Row[] = []
  let cells: string[] = []
  let field = ''
  let quoted = false

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]

    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        field += char
      }
      continue
    }

    if (char === '"') {
      quoted = true
      continue
    }
    if (char === delimiter) {
      cells.push(field)
      field = ''
      continue
    }
    if (char === '\n') {
      cells.push(field)
      field = ''
      pushRow(rows, cells)
      cells = []
      continue
    }
    field += char
  }

  cells.push(field)
  pushRow(rows, cells)
  return rows
}

export function splitLines(text: string): string[] {
  return String(text ?? '')
    .replace(/^\uFEFF/, '')
    .split(/\r\n|\r|\n/)
}
