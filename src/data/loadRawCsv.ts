import { detectYear } from '../lib/dataset'
import type { RawFile } from '../lib/dataset'

const rawModules = import.meta.glob<string>('./raw/*.csv', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export function loadRawFiles(): RawFile[] {
  const files = Object.entries(rawModules).map(([path, text], index) => ({
    file: path.split('/').pop() ?? path,
    year: detectYear(path, index),
    text,
  }))

  return files.sort((a, b) => a.year - b.year)
}
