export const fresh = () => ({ v: 2, level: 1, coins: 150, found: [], hints: [], bonus: [], words: 0, sound: true, vibrate: true, theme: 'auto' })
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('wordfind', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('save')
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})
const run = async (mode, fn) => {
  const db = await open()
  return new Promise((ok, no) => {
    const t = db.transaction('save', mode), req = fn(t.objectStore('save'))
    t.oncomplete = () => { db.close(); ok(req.result) }
    t.onerror = () => { db.close(); no(t.error) }
  })
}
export const load = async () => {
  const old = await run('readonly', s => s.get('main'))
  // Level words changed in v2: keep level and coins, clear the half-solved board.
  return { ...fresh(), ...old, ...(old && old.v !== 2 ? { v: 2, found: [], hints: [], bonus: [] } : {}) }
}
export const store = data => run('readwrite', s => s.put(data, 'main'))
