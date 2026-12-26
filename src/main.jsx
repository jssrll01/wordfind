import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
createRoot(document.getElementById('root')).render(<App />)
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.installEvent = e; dispatchEvent(new Event('installready')) })
if (import.meta.env?.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')
