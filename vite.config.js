import { defineConfig } from 'vite'
import QRCode from 'qrcode'
import { wordmark, sections, menuIcon, linkedin } from './art.js'

// Render the first view and the fixed QR once, outside the browser.
export default defineConfig({
  plugins: [{
    name: 'portfolio-markup',
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const menu = sections.map((title,i)=>
          '<button aria-current="'+(i===0)+'">'+menuIcon(i)+title+'</button>'
        ).join('')
        const qr = await QRCode.toDataURL(linkedin,{scale:6,margin:4,color:{dark:'#30251f'}})
        return html.replace('<!--wordmark-->',wordmark())
          .replace('<!--menu-->',menu)
          .replace('<!--speaker-->','<i></i>'.repeat(10))
          .replace('<!--qr-->','<img alt="LinkedIn QR code" src="'+qr+'">')
      }
    }
  }, {
    name: 'inline-portfolio-css',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        // The whole site is one document. Use the final CSS with Vite's asset URLs.
        return html.replace(/<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/g,
          (tag, path) => {
            const css = bundle[path]
            if (css?.type !== 'asset') throw new Error('Missing stylesheet '+path)
            return '<style>'+css.source+'</style>'
          })
      }
    }
  }],
  build: { modulePreload: { polyfill: false } }
})
