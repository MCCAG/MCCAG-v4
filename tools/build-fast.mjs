import { galleryStyles } from './gallery-style.mjs'
// Optional, reproducible overlay for the static site. The server needs neither Node.js nor a bundler.
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import texts from './discovery.mjs'

const { build, transform } = createRequire(import.meta.url)('esbuild')
const out = resolve(process.argv[2] || '../MCCAG-v4-fast')
const root = fileURLToPath(new URL('../', import.meta.url))
const read = (file) => readFileSync(resolve(root, file), 'utf8').replace(/\r\n/g, '\n')
const outputs = new Map()
const fingerprint = (data) => createHash('sha256').update(data).digest('hex').slice(0, 12)

async function bundle(file, external = []) {
  const result = await build({
    absWorkingDir: root,
    entryPoints: [file],
    bundle: true,
    write: false,
    minify: true,
    legalComments: 'eof',
    format: 'esm',
    target: 'es2020',
    charset: 'utf8',
    treeShaking: true,
    external,
  })
  outputs.set(
    file.replace(/\.js$/, '-fast.js'),
    result.outputFiles[0].text.replaceAll('./engine.js', './engine-fast.js').replaceAll('./gallery.js', './gallery-fast.js'),
  )
}
for (const name of readdirSync(resolve(root, 'studio')).sort()) {
  if (!/\.(js|css)$/.test(name) || name.endsWith('-fast.js')) continue
  const file = 'studio/' + name
  const source = name==='gallery.css' ? galleryStyles(read) : read(file)
  const text = name.endsWith('.css')
    ? (await transform(source, {
        loader: 'css', sourcefile: file, minify: true, charset: 'utf8', target: 'es2020',
        // Never ship a recovered rule that can swallow the following theme or mobile styles.
        logOverride: { 'css-syntax-error': 'error' },
      })).code
    : source
  outputs.set(file, text)
}
await bundle('studio/app.js', ['./engine.js', './rig-params.js', './gallery.js'])
await bundle('studio/gallery.js')
await bundle('studio/engine.js', ['./gifenc.js'])
await bundle('studio/share-preview.js')
outputs.set('content-preview.html', read('content-preview.html'))
outputs.set('studio/content-preview.js', read('studio/content-preview.js').replace('./app.js', './app-fast.js'))

for (const { url } of [...Object.values(texts), { url: '/zh/' }]) {
  const dir = url.slice(1)
  const editor = dir + 'index.html'
  const guide = dir + 'guide/index.html'
  outputs.set(
    editor,
    read(editor)
      .replaceAll('studio/app.js', 'studio/app-fast.js')
      .replaceAll('studio/engine.js', 'studio/engine-fast.js'),
  )
  if (url !== '/zh/') outputs.set(guide, read(guide))
}
outputs.set(
  'share-preview.html',
  read('share-preview.html').replace(/share-preview\.js(?:\?v=[\w-]+)?/, 'share-preview-fast.js'),
)

// Changing a guide or preview must not invalidate the entire JS module graph.
const pinned = process.argv[3]
const hash = createHash('sha256')
// The app embeds the lazy gallery stylesheet URL, so a CSS-only change also changes the JS.
for (const [file, text] of outputs) {
  if (file.endsWith('.js') || file === 'studio/gallery.css') hash.update(file).update(text)
}
const version = pinned || hash.digest('hex').slice(0, 12)
if (!/^[a-zA-Z0-9]{6,32}$/.test(version)) throw Error('Invalid asset version')
const assets = new Map()
function url(file) {
  const projectPath = file.replace(/^\//, '')
  if (!assets.has(projectPath))
    assets.set(projectPath, fingerprint(outputs.get(projectPath) ?? readFileSync(resolve(root, projectPath))))
  return file + '?v=' + assets.get(projectPath)
}
function tag(file, body) {
  if (file.endsWith('.css')) return body
  const js = body.replace(
    /(?<=['"])((?:\.\/|studio\/)[\w-]+\.js)(?=['"])/g,
    (match) => match + '?v=' + version,
  )
  if (!file.endsWith('.html')) return js.replaceAll('studio/gallery.css?v=410', url('studio/gallery.css'))
  return js
    .replace(/(?<=["'])(\/?studio\/[\w-]+\.css)(?:\?v=[\da-f]+)?(?=["'])/g, (_, name) => url(name))
    .replace(
      /(?<=["'])(\/?Resources\/(?:Previews\/(?:pc|mobile)\/[\w-]+\.webp|Guide\/[\w-]+\.webp|Icons\/[\w-]+\.svg))(?=["'])/g,
      (_, name) => url(name),
    )
}
mkdirSync(out)
for (const [file, text] of outputs) {
  const path = resolve(out, file)
  const content = tag(file, text)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content, { flag: 'wx' })
  if (file.endsWith('-fast.js') || file.endsWith('.css'))
    writeFileSync(path + '.gz', gzipSync(content, { level: 9 }), { flag: 'wx' })
}
console.log('Release overlay', version, outputs.size, 'files in', out)
