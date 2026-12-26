import levels from './data/levels.json'
import dictionary from './data/words.json'
export const TOTAL = levels.length
export const dict = new Set(dictionary.split(' '))

// Places words in a crossword. Words that cannot cross are left out.
export function build(n) {
  const [base, ...rest] = levels[n - 1].split(' ')
  const cells = new Map(), placed = []
  const at = (x, y) => cells.get(x + ',' + y)
  const put = (w, x, y, dx, dy) => {
    const keys = [...w].map((ch, i) => { const k = (x + dx * i) + ',' + (y + dy * i); cells.set(k, ch); return k })
    placed.push({ w, keys })
  }
  const fits = (w, x, y, dx, dy) => {
    if (at(x - dx, y - dy) || at(x + dx * w.length, y + dy * w.length)) return -1
    let cross = 0
    for (let i = 0; i < w.length; i++) {
      const cx = x + dx * i, cy = y + dy * i, c = at(cx, cy)
      if (c) { if (c !== w[i]) return -1; cross++ }
      else if (at(cx + dy, cy + dx) || at(cx - dy, cy - dx)) return -1
    }
    return cross && cross < w.length ? cross : -1
  }
  put(base, 0, 0, 1, 0)
  for (const w of rest.sort((a, b) => b.length - a.length)) {
    let best = null
    for (const [k, ch] of cells) {
      const [cx, cy] = k.split(',').map(Number)
      for (let i = 0; i < w.length; i++) {
        if (w[i] !== ch) continue
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          const x = cx - dx * i, y = cy - dy * i
          if (fits(w, x, y, dx, dy) < 0) continue
          const xs = [...cells.keys()].map(s => +s.split(',')[0]).concat(x, x + dx * (w.length - 1))
          const ys = [...cells.keys()].map(s => +s.split(',')[1]).concat(y, y + dy * (w.length - 1))
          const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
          if (size < 10 && (!best || size < best.size)) best = { x, y, dx, dy, size }
        }
      }
    }
    if (best) put(w, best.x, best.y, best.dx, best.dy)
  }
  const pts = [...cells.keys()].map(k => k.split(',').map(Number))
  const minX = Math.min(...pts.map(p => p[0])), minY = Math.min(...pts.map(p => p[1]))
  return {
    words: placed,
    letters: [...base],
    cells: [...cells].map(([k, ch]) => { const [x, y] = k.split(',').map(Number); return { k, ch, x: x - minX, y: y - minY } }),
    cols: Math.max(...pts.map(p => p[0])) - minX + 1,
    rows: Math.max(...pts.map(p => p[1])) - minY + 1
  }
}
export const canSpell = (w, letters) => { const pool = [...letters]; return [...w].every(c => { const i = pool.indexOf(c); if (i < 0) return false; pool.splice(i, 1); return true }) }
