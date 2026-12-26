// Run: node scripts/levels.mjs  (every crossword word comes from scripts/words.txt)
import { readFileSync, writeFileSync } from 'node:fs'
import { layout } from '../src/layout.js'
const words = readFileSync('scripts/words.txt', 'utf8').split(' ')
const need = n => n < 5 ? 3 : n < 10 ? 4 : n < 20 ? 5 : n < 35 ? 6 : n < 60 ? 7 : n < 100 ? 8 : n < 200 ? 9 : 10
const count = w => [...w].reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {})
const have = words.map(w => [w, Object.entries(count(w))])
const seen = new Set(), pool = []
for (const b of words) {
  const k = [...b].sort().join(''), c = count(b)
  if (b.length < 4 || seen.has(k)) continue
  seen.add(k)
  pool.push({ b, subs: have.filter(([w, e]) => w !== b && w.length <= b.length && e.every(([l, n]) => c[l] >= n)).map(x => x[0]) })
}
const rand = (s, i) => [...i + ':' + s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
pool.sort((a, z) => a.b.length - z.b.length || rand(a.b, 0) - rand(z.b, 0))
const used = new Map(), levels = [], done = new Set()
for (let n = 1; n <= 1999; n++) {
  const want = need(n), size = n <= 9 ? 4 : n <= 59 ? 5 : n <= 299 ? 6 : 7
  let found
  for (let round = 0; !found && round < 200; round++) {
    const list = pool.filter(p => (used.get(p.b) || 0) === round && p.subs.length >= want - 1)
    list.sort((a, z) => Math.abs(a.b.length - size) - Math.abs(z.b.length - size))
    for (const p of list) {
      const order = [...p.subs].sort((a, z) => rand(a, round) - rand(z, round))
      let pick = []
      for (const w of order) {
        const next = [...pick, w]
        if (layout(p.b, next).words.length === next.length + 1) pick = next
        if (pick.length === want - 1) break
      }
      const line = [p.b, ...pick].join(' ')
      used.set(p.b, round + 1)
      if (pick.length === want - 1 && !done.has(line)) { found = line; break }
    }
  }
  if (!found) throw new Error('no level ' + n)
  done.add(found); levels.push(found)
}
writeFileSync('src/data/levels.json', JSON.stringify(levels))
console.log(levels.slice(0, 12), levels[1998], 'repeated letter sets:', 1999 - new Set(levels.map(l => l.split(' ')[0])).size)
