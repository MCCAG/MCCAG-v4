// Run on demand after changing the built-in skin or models. Uses the production canvas renderer.
import { createServer } from 'node:http'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const root = new URL('../', import.meta.url)
const http = createServer(async (req, res) => {
  try {
    if (req.url === '/')
      return res.setHeader('Content-Type', 'text/html').end('<!doctype html><title>MCCAG</title>')
    const file = req.url.slice(1)
    if (!/^(studio\/[\w-]+\.js|Resources\/(Logo\.png|Default\.png|Font\.ttf|Guide\/sky\.svg))$/.test(file))
      return res.writeHead(404).end()
    const type = { js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', ttf: 'font/ttf' }[
      file.split('.').pop()
    ]
    res.setHeader('Content-Type', type)
    res.end(await readFile(new URL(file, root)))
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((r) => http.listen(0, '127.0.0.1', r))
let b
try {
  b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await p.goto('http://127.0.0.1:' + http.address().port)
  const examples = await p.evaluate(async () => {
    const { readSkin } = await import('/studio/skin.js')
    const { loadImage } = await import('/studio/source.js')
    const { models, render, defaults } = await import('/studio/render.js')
    const { setView } = await import('/studio/rig.js')
    const skin = readSkin(await loadImage('/Resources/Default.png'))
    const data = {}
    for (const model of models) {
      const o = defaults(model)
      const canvas = render(skin, model, o, 288, { transparent: true, phase: 0.18, thumb: true })
      data[model] = canvas.toDataURL('image/webp', 0.96)
      canvas.id = model
      document.body.append(canvas)
    }
    const o = defaults('rig')
    setView(o, 6)
    const mascot = render(skin, 'rig', o, 800, { transparent: true })
    mascot.id = 'mascot'
    document.body.append(mascot)
    const block = document.createElement('div')
    block.innerHTML =
      '<div class="brand"><img alt="" src="/Resources/Logo.png">mccag.cn</div><strong>MCCAG</strong><p>Minecraft Avatar Generator</p>'
    document.body.append(block)
    return data
  })
  const resources = new URL('Resources/', root)
  await mkdir(new URL('Guide/', resources), { recursive: true })
  for (const [k, uri] of Object.entries(examples))
    await writeFile(new URL('Guide/' + k + '.webp', resources), Buffer.from(uri.split(',')[1], 'base64'))
  await p.addStyleTag({
    content: `
  @font-face{font-family:Pixel;src:url('/Resources/Font.ttf')}
  body{height:630px;overflow:hidden;margin:0;background:linear-gradient(113deg,#fcfdff 15%,#e6f5ff 59%,#a8d7ff);color:#173966;font-family:Pixel,sans-serif}
  body:before{position:absolute;content:'';inset:0 0 0 32%;background:url(/Resources/Guide/sky.svg) bottom right/cover no-repeat;mask-image:linear-gradient(to right,transparent,black 62%)}
  .brand{position:absolute;top:62px;left:76px;font-size:40px;line-height:62px;color:#3769bc;display:flex;gap:18px}
  .brand img{width:62px;height:62px;border-radius:14px}
  strong{position:absolute;top:156px;left:69px;font-size:148px;line-height:1;font-weight:normal;letter-spacing:-3px;color:#184988}
  p{position:absolute;top:322px;left:76px;margin:0;font-size:46px;line-height:1.2}
  canvas{position:absolute;top:435px;left:76px;width:123px;height:123px;background:#ffe1e0;border:5px solid white;border-radius:22px;box-shadow:0 7px 16px #16397426}
  #minimal{image-rendering:pixelated}#vintage{left:225px;background:#ccebec}#side{display:none}#sprite{left:374px;background:#fff0be}#chibi{left:523px;background:#e8ddff}
  #rig{display:none}
  #mascot{left:660px;top:61px;width:522px;height:522px;filter:drop-shadow(10px 16px 6px #46649d36);border:none;box-shadow:none;background:none}
 `,
  })
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((n) => n.decode()))
    const art = new Image()
    art.src = '/Resources/Guide/sky.svg'
    await art.decode()
  })
  await writeFile(new URL('AvatarMaker.png', resources), await p.screenshot())
} finally {
  await b?.close()
  http.close()
  http.closeAllConnections()
}
