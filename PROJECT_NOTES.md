# PROJECT NOTES: Word Find
- Status: v2 (new design, curated words, PWA). Vite build and real-device install not yet verified here.
- Stack: React, Vite, plain CSS, IndexedDB. POSIX sh only.
- Map: src/App.jsx (pages), src/game.js (crossword), src/db.js (save), src/data (levels, dictionary).
- Verified: esbuild bundle and a headless phone-size smoke test. NOT RUN: `npm run build` (Vite), real device.
- Next: run the build, review word list quality, add daily puzzle if wanted.
