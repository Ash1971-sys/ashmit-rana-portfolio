import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { sections } from './art.js'

// Catch startup regressions before a deployment replaces the live site.
const html = readFileSync('dist/index.html','utf8')
assert.match(html, /<h1[^>]*>\s*<svg/, 'The wordmark must render before JavaScript runs')
const menu = html.match(/<nav[^>]*>(.*?)<\/nav>/s)?.[1] ?? ''
for (const title of sections) assert.ok(menu.includes(title), 'Missing menu item '+title)
assert.match(html, /data:image\/png;base64,/, 'The card needs its prebuilt QR code')
assert.match(html, /<style>[^<]*\.device\b/, 'Console CSS must be available in the first response')
assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"/, 'Avoid a separate render-blocking stylesheet')
assert.ok(gzipSync(html).length < 20 * 1024, 'Review the compressed initial document size')
assert.match(readFileSync('dist/Ashmit-Rana.vcf','utf8'), /^BEGIN:VCARD\r?\n/)

const scripts = readdirSync('dist/assets').filter(file=>file.endsWith('.js'))
assert.ok(scripts.length, 'Missing interactive controls')
const bytes = scripts.reduce((sum,file)=>sum+gzipSync(readFileSync('dist/assets/'+file)).length,0)
console.log('Compressed JavaScript', bytes, 'bytes')
assert.ok(bytes < 10 * 1024, 'Review the JavaScript bundle before raising the 10 KiB budget')
