// Optional production overlay. Creates a new folder and never edits source files.
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const { build } = createRequire(import.meta.url)('esbuild')
const out = resolve(process.argv[2] || '../MCCAG-v4-fast')
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
const outputs = new Map()
async function bundle(file, external = []) {
  const result = await build({
    absWorkingDir: process.cwd(),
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
    result.outputFiles[0].text.replaceAll('./engine.js', './engine-fast.js'),
  )
}

for (const file of readdirSync('studio').sort()) {
  if (/\.(js|css)$/.test(file) && !file.endsWith('-fast.js'))
    outputs.set('studio/' + file, read('studio/' + file))
}
await bundle('studio/app.js', ['./engine.js', './short.js', './source.js', './rig-params.js'])
await bundle('studio/engine.js', ['./gifenc.js'])
await bundle('studio/share-preview.js')
outputs.set(
  'index.html',
  read('index.html')
    .replace(/^ +<link rel="modulepreload" href="studio\/(?!engine)[^"]+">\r?\n/gm, '')
    .replaceAll('studio/app.js', 'studio/app-fast.js')
    .replaceAll('studio/engine.js', 'studio/engine-fast.js'),
)
outputs.set(
  'share-preview.html',
  read('share-preview.html').replace('studio/share-preview.js', 'studio/share-preview-fast.js'),
)
const versioned = (text, tag) =>
  text
    .replaceAll('share-preview.js?v=45', 'share-preview.js')
    .replace(
      /(?<=['"])((?:(?:\.\/|studio\/)[\w-]+\.(?:css|js)|(?:-card)?\.webp|Resources\/Data\/SiteFallback\.json))(?=['"])/g,
      (path) => path + '?v=' + tag,
    )

const hash = createHash('sha256')
for (const [name, value] of outputs) hash.update(name).update(value)
const tag = process.argv[3] || hash.digest('hex').slice(0, 12)
if (!/^[0-9a-z]{6,32}$/i.test(tag)) throw new Error('Invalid cache version')
mkdirSync(out)
for (const [file, text] of outputs) {
  const path = resolve(out, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, versioned(text, tag), { flag: 'wx' })
}
console.log('Release overlay', tag, outputs.size, 'files in', out)
