// Puts the rendered customer page and its structured data into dist/index.html.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { render, structuredData } from '../dist-ssr/entry-server.js'

const file = new URL('../dist/index.html', import.meta.url)
let html = readFileSync(file, 'utf8')
const ld = structuredData().map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('\n    ')
html = html.replace('<div id="root"></div>', `<div id="root">${render()}</div>`).replace('</head>', `    ${ld}\n  </head>`)
writeFileSync(file, html)
rmSync(new URL('../dist-ssr', import.meta.url), { recursive: true, force: true })
console.log('prerendered dist/index.html')
