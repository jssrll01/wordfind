import { useEffect, useMemo, useRef, useState } from 'react'
import { load, store, fresh } from './db.js'
import { build, canSpell, dict, TOTAL } from './game.js'

const paths = {
  play: 'M8 5l11 7-11 7z', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', chart: 'M5 20v-7M12 20V4M19 20v-11', help: 'M9 9a3 3 0 115 2c-1.500 1-2 1.500-2 3M12 18v.5', down: 'M12 3v12M7 11l5 5 5-5M5 21h14',
  back: 'M15 5l-7 7 7 7', gear: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  shuffle: 'M3 7h4l10 10h4M3 17h4L17 7h4M18 4l3 3-3 3M18 14l3 3-3 3', bulb: 'M9 18h6M10 22h4M12 2a7 7 0 00-4 13h8a7 7 0 00-4-13z'
}
const Icon = ({ n }) => <svg viewBox="0 0 24 24" className="icon" aria-hidden="true"><path d={paths[n]} /></svg>
const go = p => { location.hash = p }

let audio
function beep(on, f) {
  if (!on) return
  audio ||= new AudioContext()
  const o = audio.createOscillator(), g = audio.createGain()
  o.frequency.value = f; g.gain.setValueAtTime(0.08, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.15)
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.15)
}

const Bar = ({ title, right }) => <header className="bar">
  <button className="round" onClick={() => go('')} aria-label="Home"><Icon n="back" /></button>
  <h1>{title}</h1>{right || <span className="round ghost" />}
</header>

function useOnline() {
  const [on, set] = useState(navigator.onLine)
  useEffect(() => {
    const f = () => set(navigator.onLine)
    addEventListener('online', f); addEventListener('offline', f)
    return () => { removeEventListener('online', f); removeEventListener('offline', f) }
  }, [])
  return on
}

function Install() {
  const [evt, setEvt] = useState(window.installEvent)
  const [tip, setTip] = useState(false)
  useEffect(() => {
    const f = () => setEvt(window.installEvent)
    addEventListener('installready', f)
    return () => removeEventListener('installready', f)
  }, [])
  if (matchMedia('(display-mode: standalone)').matches) return null
  return <button className="install" onClick={async () => {
    if (!evt) return setTip(true)
    await evt.prompt(); window.installEvent = null; setEvt(null)
  }}><Icon n="down" />{tip ? 'Open the browser menu, then Add to Home screen' : 'Install app'}</button>
}

function Play({ n, save, update }) {
  const lvl = useMemo(() => build(n), [n])
  const current = n === save.level
  const [local, setLocal] = useState({ found: [], hints: [], bonus: [] })
  const progress = current ? save : local
  const patch = (p, extra = {}) => current ? update({ ...p, ...extra }) : (setLocal(l => ({ ...l, ...p })), update(extra))
  const [order, setOrder] = useState(() => lvl.letters.map((_, i) => i).sort(() => Math.random() - 0.5))
  const [path, setPath] = useState([])
  const [msg, setMsg] = useState('')
  const wheel = useRef(), picked = useRef([]), dragging = useRef(false)
  const shown = new Set(progress.hints)
  lvl.words.forEach(w => progress.found.includes(w.w) && w.keys.forEach(k => shown.add(k)))
  const done = lvl.cells.every(c => shown.has(c.k))
  const pos = i => { const a = (i / order.length) * 2 * Math.PI - Math.PI / 2; return [50 + 36 * Math.cos(a), 50 + 36 * Math.sin(a)] }
  const word = path.map(i => lvl.letters[order[i]]).join('')

  const submit = w => {
    if (w.length < 3) return
    const hit = lvl.words.find(x => x.w === w)
    if (progress.found.includes(w) || progress.bonus.includes(w)) return setMsg('Already found')
    if (hit) {
      patch({ found: [...progress.found, w] }, { words: save.words + 1 })
      setMsg('Nice!'); beep(save.sound, 660); if (save.vibrate) navigator.vibrate?.(30)
    } else if (dict.has(w) && canSpell(w, lvl.letters)) {
      patch({ bonus: [...progress.bonus, w] }, { coins: save.coins + 2 })
      setMsg('Bonus word, +2 coins'); beep(save.sound, 880)
    } else { setMsg('Not a word'); beep(save.sound, 180) }
  }
  const track = e => {
    if (!dragging.current) return
    const r = wheel.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100
    const i = order.findIndex((_, j) => Math.hypot(pos(j)[0] - x, pos(j)[1] - y) < 12)
    if (i < 0) return
    const p = picked.current
    if (i === p[p.length - 2]) p.pop()
    else if (!p.includes(i)) p.push(i)
    else return
    setPath([...p])
  }
  const end = send => {
    if (!dragging.current) return
    dragging.current = false
    if (send) submit(picked.current.map(i => lvl.letters[order[i]]).join(''))
    picked.current = []; setPath([])
  }
  const typed = useRef('')
  useEffect(() => {
    const key = e => {
      if (e.key === 'Enter') { submit(typed.current); typed.current = '' }
      else if (e.key === 'Backspace') typed.current = typed.current.slice(0, -1)
      else if (/^[a-z]$/i.test(e.key)) typed.current += e.key.toLowerCase()
      else return
      if (typed.current) setMsg(typed.current.toUpperCase())
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const hint = () => {
    const hidden = lvl.cells.filter(c => !shown.has(c.k))
    if (!hidden.length || save.coins < 50) return setMsg('You need 50 coins')
    const hints = [...progress.hints, hidden[Math.floor(Math.random() * hidden.length)].k]
    patch({ hints }, { coins: save.coins - 50 })
  }
  const next = () => {
    if (current && n < TOTAL) update({ level: n + 1, found: [], hints: [], bonus: [], coins: save.coins + 20 })
    go(n < TOTAL ? 'play/' + (n + 1) : '')
  }
  const cell = `min(${92 / lvl.cols}vw, ${36 / lvl.rows}dvh, 46px)`

  return <main className={'screen play scene scene' + (Math.floor((n - 1) / 5) % 4)}>
    <Bar title={'Level ' + n} right={<span className="coins">{save.coins}</span>} />
    <div className="board"><div className="grid" style={{ '--c': cell, gridTemplateColumns: `repeat(${lvl.cols}, var(--c))`, gridTemplateRows: `repeat(${lvl.rows}, var(--c))` }}>
      {lvl.cells.map(c => <div key={c.k} className={'tile' + (shown.has(c.k) ? ' on' : '')} style={{ gridColumn: c.x + 1, gridRow: c.y + 1, '--d': (c.x + c.y) * 45 + 'ms' }}>{shown.has(c.k) && c.ch}</div>)}
    </div></div>
    <p className="count">{lvl.words.filter(w => w.keys.every(k => shown.has(k))).length} of {lvl.words.length} words</p>
    <p className={'preview' + (msg === 'Not a word' ? ' shake' : '')} key={msg} aria-live="polite">{word ? <b>{word}</b> : msg}</p>
    {done ? <div className="win">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--x': (i * 41) % 100 + '%', '--d': (i % 8) * 90 + 'ms' }} />)}<h2>Level complete</h2><p>{current ? '+20 coins' : 'Replay finished'}</p><button className="big" onClick={next}>{n < TOTAL ? 'Next level' : 'Back home'}</button></div>
      : <div className="controls">
        <button className="round" onClick={() => setOrder(o => [...o].sort(() => Math.random() - 0.5))} aria-label="Shuffle letters"><Icon n="shuffle" /></button>
        <div className="wheel" ref={wheel}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); dragging.current = true; setMsg(''); track(e) }}
          onPointerMove={track} onPointerUp={() => end(true)} onPointerCancel={() => end(false)}>
          <svg viewBox="0 0 100 100"><polyline points={path.map(i => pos(i).join(',')).join(' ')} /></svg>
          {order.map((l, i) => <span key={l} className={path.includes(i) ? 'sel' : ''} style={{ left: pos(i)[0] + '%', top: pos(i)[1] + '%' }}>{lvl.letters[l]}</span>)}
        </div>
        <button className="round" onClick={hint} aria-label="Hint, 50 coins"><Icon n="bulb" /><small>50</small></button>
      </div>}
  </main>
}

function Levels({ save }) {
  const [page, setPage] = useState(Math.floor((save.level - 1) / 100))
  const last = Math.ceil(TOTAL / 100) - 1
  return <main className="screen"><Bar title="Levels" />
    <nav className="pager"><button disabled={!page} onClick={() => setPage(page - 1)}>Earlier</button>
      <span>{page * 100 + 1} to {Math.min(TOTAL, page * 100 + 100)}</span>
      <button disabled={page === last} onClick={() => setPage(page + 1)}>Later</button></nav>
    <div className="levels">{Array.from({ length: Math.min(100, TOTAL - page * 100) }, (_, i) => page * 100 + i + 1).map(n =>
      <button key={n} disabled={n > save.level} className={n === save.level ? 'now' : ''} onClick={() => go('play/' + n)}>{n}</button>)}</div>
  </main>
}

function Settings({ save, update }) {
  const [ask, setAsk] = useState(false)
  return <main className="screen"><Bar title="Settings" />
    {['sound', 'vibrate'].map(k => <label className="row" key={k}>{k === 'sound' ? 'Sound' : 'Vibration'}
      <input type="checkbox" role="switch" checked={save[k]} onChange={e => update({ [k]: e.target.checked })} /></label>)}
    <div className="row">Theme<span className="seg">{['auto', 'light', 'dark'].map(t =>
      <button key={t} aria-pressed={save.theme === t} onClick={() => update({ theme: t })}>{t}</button>)}</span></div>
    {ask ? <div className="row">Erase levels and coins?<span className="seg">
      <button onClick={() => { update(fresh()); setAsk(false) }}>Erase</button><button onClick={() => setAsk(false)}>Keep</button></span></div>
      : <button className="row" onClick={() => setAsk(true)}>Reset progress</button>}
  </main>
}

export default function App() {
  const [save, setSave] = useState(null)
  const [hash, setHash] = useState(location.hash)
  const [error, setError] = useState('')
  const online = useOnline()
  useEffect(() => {
    load().then(setSave).catch(() => { setError('Progress cannot be saved in this browser.'); setSave(fresh()) })
    const on = () => setHash(location.hash)
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  useEffect(() => {
    if (!save) return
    document.documentElement.dataset.theme = save.theme
    store(save).catch(() => setError('Progress was not saved.'))
  }, [save])
  if (!save) return <main className="screen"><div className="skeleton" /></main>
  const update = p => setSave(s => ({ ...s, ...p }))
  const [page, arg] = hash.slice(1).split('/')
  const n = Math.min(Math.max(1, +arg || save.level), save.level)
  let view
  if (page === 'play') view = <Play key={n} n={n} save={save} update={update} />
  else if (page === 'levels') view = <Levels save={save} />
  else if (page === 'settings') view = <Settings save={save} update={update} />
  else if (page === 'stats') view = <main className="screen"><Bar title="Your stats" />
    {[['Levels solved', save.level - 1], ['Words found', save.words], ['Coins', save.coins]].map(([a, b]) => <div className="row" key={a}>{a}<b>{b}</b></div>)}</main>
  else if (page === 'help') view = <main className="screen"><Bar title="How to play" />
    <ul className="help"><li>Drag across the letters to spell a word, then lift your finger.</li><li>Words that belong in the crossword fill their tiles.</li><li>Other real words earn 2 coins.</li><li>A hint reveals one letter for 50 coins.</li><li>On a keyboard, type a word and press Enter.</li></ul></main>
  else view = <main className="screen home scene scene0">
    <header className="bar"><span className="coins">{save.coins}</span><button className="round" onClick={() => go('settings')} aria-label="Settings"><Icon n="gear" /></button></header>
    <h1 className="logo" aria-label="Word Find">{['WORD', 'FIND'].map(w => <span key={w}>{[...w].map((c, i) => <i key={i}>{c}</i>)}</span>)}</h1>
    <button className="big" onClick={() => go('play/' + save.level)}><Icon n="play" />Play level {save.level}</button>
    <Install />
    <nav className="menu"><button onClick={() => go('levels')}><Icon n="grid" />Levels</button><button onClick={() => go('stats')}><Icon n="chart" />Stats</button><button onClick={() => go('help')}><Icon n="help" />How to play</button></nav>
  </main>
  return <>{error && <p className="error" role="alert">{error}</p>}<div className="page" key={page}>{view}</div>{!online && <p className="net" role="status">Offline. You can keep playing.</p>}</>
}
