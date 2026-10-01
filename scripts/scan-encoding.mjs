import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOTS = ['src', 'index.html', 'package.json', 'vite.config.ts', 'README.md']
const EXTENSIONS = new Set(['.ts', '.tsx', '.css', '.html', '.json', '.md', '.mjs'])

const SUSPECT = /(?:\u00C3[\u00A0-\u00BF\u2018\u2019\u201C\u201D\u2014\u0152\u0153\u0160\u0161\u017D\u017E\u0178\u02C6\u02DC\u20AC\u2122])|(?:\u00E2[\u0080-\u00BF\u20AC\u201C\u201D\u2014\u2013\u2026])|(?:\u00C2[\u00A0-\u00BF\u20AC])/

function walk(target, files = []) {
  const info = statSync(target)
  if (info.isDirectory()) {
    for (const entry of readdirSync(target)) walk(join(target, entry), files)
  } else if (EXTENSIONS.has(target.slice(target.lastIndexOf('.')))) {
    files.push(target)
  }
  return files
}

const files = ROOTS.flatMap((root) => {
  try {
    return walk(root)
  } catch {
    return []
  }
})

console.log('arquivos analisados:', files.length)
let affected = 0
for (const file of files.sort()) {
  const text = readFileSync(file, 'utf8')
  const matches = text.match(new RegExp(SUSPECT, 'g'))
  if (!matches) continue
  affected += 1
  const unique = [...new Set(matches)]
  console.log(`\n${relative('.', file)}: ${matches.length} ocorrencias`)
  for (const item of unique) {
    console.log(`   ${JSON.stringify(item)} -> U+${item.codePointAt(0).toString(16).toUpperCase()}`)
  }
}
console.log(`\narquivos afetados: ${affected}`)
