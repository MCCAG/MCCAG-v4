import { galleryStyles } from './gallery-style.mjs'
// One portable preview. All runtime data comes from the static site, never a live instance.
import { createRequire } from 'node:module'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const { build } = createRequire(import.meta.url)('esbuild')
const root = fileURLToPath(new URL('../', import.meta.url))
const out = resolve(process.argv[2] || '../MCCAG-offline.html')
const ads = process.argv[3]
const read = (file) => readFileSync(resolve(root, file))
const text = (file) => read(file).toString('utf8')
const json = (file) => JSON.parse(text(file))
const mime = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff': 'font/woff',
}
function asset(file) {
  const type = mime[extname(file)]
  if (!type) throw Error('Unsupported asset ' + file)
  return 'data:' + type + ';base64,' + read(file).toString('base64')
}

const data = {
  content: json('Resources/Data/SiteFallback.json'),
  languages: {},
  skin: asset('Resources/Default.png'),
  armor: asset('Resources/Equipment.png'),
  items: asset('Resources/Items.png'),
}
if (ads) data.ads = { big: asset(resolve(ads, 'Big.jpg')), small: asset(resolve(ads, 'Small.jpg')) }
const languages = 'Resources/Data/Languages/'
for (const name of readdirSync(resolve(root, languages))) {
  if (/^[a-z-]+\.json$/.test(name)) data.languages[name.slice(0, -5)] = json(languages + name)
}

const css = (text('studio/studio.css') + '\n' + galleryStyles(text)).replace(
  /url\(['"]?\.\.\/(Resources\/[\w./-]+)(?:\?[^'"()]+)?['"]?\)/g,
  (_, file) => 'url("' + asset(file) + '")',
)
// Share a single data URL between the tiles of each sprite sheet.
const sheets = ['moves', 'stills', 'patterns', 'sprite', 'rig']
  .map((group) => '--sheet-' + group + ':url("' + asset('Resources/Previews/editor/' + group + '.webp') + '")')
  .join(';')
const bundle = await build({
  absWorkingDir: root, stdin:{resolveDir:root,contents:"import './tools/offline-gallery.js';import './studio/app.js'"},
  bundle: true, write: false,
  minify: true, charset: 'utf8', format: 'iife', target: 'es2020',
})
const code = 'window.MCCAG_OFFLINE=' + JSON.stringify(data).replaceAll('<', '\\u003c') +
  ';\n' + bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; " +
  "font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"
const html = text('index.html')
  .replace('<base href="/">', '<meta http-equiv="Content-Security-Policy" content="' + csp + '">')
  .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex,nofollow">')
  .replace(/<link [^>]+>/g, '')
  .replace(/<script(?! id="locales")[^>]*>[\s\S]*?<\/script>/g, '')
  .replace(/<title[^>]*>.*?<\/title>/, '<title>MCCAG · ' + data.content.about.version + ' 离线测试</title>')
  .replace('class="brand" href="/"', 'class="brand" href=""')
  .replace(/(src|srcset)="(Resources\/[\w./-]+)(?:\?[^"]+)?"/g, (_, key, file) => key + '="' + asset(file) + '"')
  .replace('</head>', () => '<style>:root{' + sheets + '}\n' + css + '</style>' +
    '<script>const hour=new Date().getHours();document.documentElement.dataset.theme=hour>=7&&hour<20?"day":"night"</script></head>')
  .replace('</body>', () => '<script>' + code + '</script></body>')
if (!html.includes('window.MCCAG_OFFLINE=') || html.includes('<base ') || /<script [^>]*src=/.test(html))
  throw Error('Unexpected home template. Check the offline entry point.')
writeFileSync(out, html, { flag: 'wx' })
console.log('Offline preview', Buffer.byteLength(html), 'bytes in', out)
