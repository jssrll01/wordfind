import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Writes sw.js listing every built file, so the whole game works offline.
const offline = () => ({
  name: 'offline',
  generateBundle(_, bundle) {
    const files = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
      ...Object.keys(bundle).filter(f => f !== 'index.html').map(f => './' + f)]
    const source = `const C='wordfind-${Date.now()}',F=${JSON.stringify(files)}
oninstall=e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))}
onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('wordfind-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim()))
onfetch=e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return
e.respondWith(r.mode==='navigate'?fetch(r).catch(()=>caches.match('./index.html')):caches.match(r,{ignoreVary:true}).then(h=>h||fetch(r)))}`
    this.emitFile({ type: 'asset', fileName: 'sw.js', source })
  }
})
export default defineConfig({ base: './', plugins: [react(), offline()] })
