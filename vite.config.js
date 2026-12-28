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
  }],
  build: { modulePreload: { polyfill: false } }
})
