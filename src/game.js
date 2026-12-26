import levels from './data/levels.json'
import { layout } from './layout.js'
import dictionary from './data/words.json'
export const TOTAL = levels.length
export const dict = new Set(dictionary.split(' '))

export function build(n) {
  const [base, ...rest] = levels[n - 1].split(' ')
  return layout(base, rest)
}
export const canSpell = (w, letters) => { const pool = [...letters]; return [...w].every(c => { const i = pool.indexOf(c); if (i < 0) return false; pool.splice(i, 1); return true }) }
