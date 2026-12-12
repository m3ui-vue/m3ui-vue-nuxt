import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { OPTIONAL_ENTRIES } from '../src/optionalEntries'

const LIB = '@m3ui-vue/m3ui-vue'
// The installed library (its package.json isn't exported, and its main entry is import-only)
const root = fileURLToPath(new URL(`../node_modules/${LIB}`, import.meta.url))
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const meta: Record<string, { optional?: boolean }> = pkg.peerDependenciesMeta ?? {}
const optional = Object.keys(meta).filter(name => meta[name]!.optional)
const peerOf = (specifier: string) => optional.find(peer => specifier === peer || specifier.startsWith(`${peer}/`))

/** The optional peers a built entry imports, following its relative imports through the shared chunks */
function optionalPeers(file: string, seen = new Set<string>(), found = new Set<string>()) {
  if (seen.has(file)) return found
  seen.add(file)
  for (const [, specifier] of readFileSync(file, 'utf8').matchAll(/(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g)) {
    if (specifier!.startsWith('.')) optionalPeers(join(dirname(file), specifier!), seen, found)
    else if (peerOf(specifier!)) found.add(peerOf(specifier!)!)
  }
  return found
}

const entries = Object.entries(pkg.exports as Record<string, string | { import?: string }>)
  .map(([key, value]) => [key, typeof value === 'string' ? value : value.import] as const)
  .filter((entry): entry is readonly [string, string] => !!entry[1]?.endsWith('.js'))

describe('optional entry points', () => {
  it('gates every entry of the installed library that imports an optional peer', () => {
    const ungated = entries
      .filter(([key, file]) => optionalPeers(join(root, file)).size && !OPTIONAL_ENTRIES[join(LIB, key)])
      .map(([key]) => key)
    expect(ungated).toEqual([])
  })

  it('gates /math-tex on katex and leaves /math (no dependencies) alone', () => {
    expect(OPTIONAL_ENTRIES[`${LIB}/math-tex`]).toBe('katex')
    expect(OPTIONAL_ENTRIES[`${LIB}/math`]).toBeUndefined()
  })

  it('names only optional peers of the library in its gates', () => {
    const gates = Object.values(OPTIONAL_ENTRIES).flat()
    expect(gates.filter(peer => !optional.includes(peer))).toEqual([])
  })
})
