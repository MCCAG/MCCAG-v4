// Developer-only asset builder for the still 3D avatar, never run on page load.
// Input is the textures directory of a local Mojang development sample checkout.
// See Resources/Equipment-NOTICE.txt for credits. The editor and API share one UV sheet.
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { equipment, armorRows, materials, tailored, armorSlots } from '../studio/rig-options.js'

const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas')
const sharp = createRequire(import.meta.url)('sharp')
const input = process.argv[2]
if (!input) throw Error('Provide the local resource_pack/textures directory')
const base = new URL('../Resources/', import.meta.url)
const sheet = createCanvas(128, 32 * armorRows)
const g = sheet.getContext('2d')
g.imageSmoothingEnabled = false
const pathFor = (path) => resolve(input, path)
const aliases = { leather: 'cloth', chainmail: 'chain' }
for (const [index, name] of equipment.entries()) {
  if (!index || (!materials.includes(name) && name !== 'turtle')) continue
  for (const layer of name === 'turtle' ? [1] : [1, 2]) {
    const image = await loadImage(pathFor(`models/armor/${aliases[name] || name}_${layer}.png`))
    if (image.width !== 64 || image.height !== 32) throw Error('Unexpected armor UV size')
    g.drawImage(image, (layer - 1) * 64, index * 32)
  }
}

// Original clothes in the same UV layout. The custom hat is built separately in headwear.js.
// swatches: outline, shade, fabric, highlight, trim, lining, jewel, trousers, shoe
const palettes = {
  santa: ['6b2138', 'aa2038', 'd42b41', 'f04051', 'fff9ee', '302334', 'ffd048', 'bf2639', '332536'],
  fortune: ['792032', 'a61830', 'ce2535', 'f83c3c', 'ffdc69', '941936', '20ba90', 'a31d33', '592532'],
  mage: ['2c2159', '463382', '6441aa', '9367d8', 'ffce60', '31285e', '56ead5', '3e3376', '322d55'],
  royal: ['463469', '6a2558', '942851', 'c73655', 'ffce51', 'fdf4d9', '33d9cd', '383052', '463150'],
  panda: ['212638', 'c6d1e0', 'eaeef4', 'ffffff', '2d3244', '33354c', '83ce97', '303549', 'f7f5fa'],
  sailor: ['18305f', 'becfe8', 'e9f2fb', 'ffffff', '263e80', '263d78', 'f6c640', '263e80', '263553'],
  space: ['243452', 'a2b5cc', 'e4edf6', 'ffffff', '3f7bc8', '304565', '43e0dc', 'dce6f1', '4d6280'],
  bunny: ['763e65', 'ce7099', 'f192ae', 'ffb1bc', 'fff8ed', 'bc577d', 'f6bc46', 'ef9ebe', 'fff7f0'],
}

const motifs = {
  santa: [
    '44333344',
    '24144142',
    '12444421',
    '12255221',
    '12266221',
    '12244221',
    '12266221',
    '11244211',
    '55566555',
    '55566555',
    '44444444',
    '........',
  ],
  fortune: [
    '44433444',
    '21433412',
    '12244221',
    '22344232',
    '14644641',
    '12244221',
    '14644641',
    '12244221',
    '44466444',
    '41144114',
    '43211234',
    '........',
  ],
  mage: [
    '55344355',
    '25466452',
    '22466422',
    '12244221',
    '12344321',
    '14244241',
    '12255221',
    '11155111',
    '44466444',
    '25544552',
    '15544551',
    '........',
  ],
  royal: [
    '55433455',
    '54433445',
    '54466445',
    '51466415',
    '54533545',
    '56433465',
    '54533545',
    '51244215',
    '44466444',
    '52144125',
    '52244225',
    '........',
  ],
  panda: [
    '44133144',
    '24422442',
    '22444422',
    '42322324',
    '42266224',
    '42266224',
    '42262224',
    '42111124',
    '41222214',
    '42211224',
    '44444444',
    '........',
  ],
  sailor: [
    '44333344',
    '24433442',
    '22433422',
    '22244222',
    '22666622',
    '22266222',
    '22266222',
    '22422422',
    '22422422',
    '22222222',
    '44444444',
    '........',
  ],
  space: [
    '44111144',
    '24422442',
    '12222221',
    '15555551',
    '15666551',
    '15555651',
    '15555551',
    '12222221',
    '11166111',
    '44555544',
    '00111100',
    '........',
  ],
  bunny: [
    '44133144',
    '24422442',
    '22444422',
    '22244222',
    '22422422',
    '24466442',
    '24466442',
    '22422422',
    '12222221',
    '11111111',
    '44444444',
    '........',
  ],
}
function costume(name) {
  const colors = palettes[name].map((v) => '#' + v)
  const offset = equipment.indexOf(name) * 32
  function panel(u, v, w, h, shade) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const index = shade(x, y, w, h)
        if (index === undefined || index === '.') continue
        g.fillStyle = colors[index]
        g.fillRect(u + x, offset + v + y, 1, 1)
      }
  }
  // Each limb is mirrored when drawn on the other side.
  const cloth = (x, y, w) => (y > 10 ? undefined : y === 10 ? 4 : x === 0 || x === w - 1 ? 1 : y < 2 ? 3 : 2)
  const sleeve = (x, y, w) =>
    y >= 10
      ? undefined
      : y >= 8
        ? 4
        : y === 7
          ? 1
          : y === 3 && name === 'space'
            ? 6
            : y === 2 && name === 'royal'
              ? 4
              : cloth(x, y, w)
  panel(16, 20, 24, 12, (x, y) => (x >= 4 && x < 12 ? motifs[name][y][x - 4] : cloth(x % 4, y, 4)))
  panel(20, 16, 8, 4, (x) => (x < 2 || x > 5 ? 4 : 2))
  panel(40, 20, 16, 12, (x, y) => sleeve(x % 4, y, 4))
  panel(44, 16, 4, 4, (x, y) => (x === 0 || y === 0 ? 1 : 3))
  panel(80, 29, 24, 3, (x, y) => (y === 2 ? 7 : 5))
  panel(64, 20, 16, 9, (x, y) =>
    y >= 7
      ? 5
      : (x === 7 || x === 12) && y >= 2
        ? 0
        : x % 4 === 0 && name !== 'space'
          ? 5
          : y === 5 && name === 'space'
            ? 4
            : 7,
  )
  panel(68, 16, 4, 4, () => 7)
  panel(0, 27, 16, 5, (x, y) =>
    y === 4 ? 0 : y === 0 ? 4 : x === 7 || x === 12 ? 0 : y === 2 && x >= 5 && x < 7 ? 6 : 8,
  )
  panel(8, 16, 4, 4, () => 0)
}
for (const name of Object.keys(palettes)) costume(name)
await writeFile(new URL('Equipment.png', base), sheet.toBuffer('image/png'))

// Produce the small picker from the actual rendered clothes. It never requires Items.png at runtime.
globalThis.document = {
  createElement(type) {
    if (type !== 'canvas') throw Error(type)
    return createCanvas(1, 1)
  },
}
const { setArmor } = await import('../studio/armor.js')
const { gearSheet } = await import('./gear-icons.mjs')
const { setItems, itemTile } = await import('../studio/items.js')
const skin = await loadImage(fileURLToPath(new URL('Default.png', base)))
setItems(await loadImage(fileURLToPath(new URL('Items.png', base))))
setArmor(sheet)
// The turtle helmet is absent from Items.png (1138 is a book). Use the green
// shell and brown straps from its local equipment texture in the classic pixel style.
function turtleHelmet() {
  const icon = createCanvas(16, 16)
  const ctx = icon.getContext('2d')
  const colors = ['#163d29', '#1b5b31', '#297d49', '#3fa442', '#47bf4a', '#70dd65', '#6d3f21', '#432212']
  const rows = [
    '..000000..',
    '.02344320.',
    '0234554320',
    '0343223430',
    '0234334320',
    '0120000210',
    '0607777060',
    '0607777060',
    '.70....07.',
  ]
  rows.forEach((line, y) => {
    for (const [x, key] of [...line].entries()) {
      if (key === '.') continue
      ctx.fillStyle = colors[key]
      ctx.fillRect(x + 3, y + 3, 1, 1)
    }
  })
  return icon
}
const starts = { leather: 687, chainmail: 691, iron: 695, gold: 703, diamond: 699, netherite: 707 }
const slots = Object.keys(armorSlots)
const inventory = { turtle: [turtleHelmet()], copper: [] }
for (const [name, first] of Object.entries(starts)) {
  inventory[name] = slots.map((_, i) => itemTile(first + i))
}
for (const slot of slots) {
  const icon = createCanvas(16, 16)
  const image = await loadImage(pathFor('items/copper_' + slot + '.png'))
  icon.getContext('2d').drawImage(image, 0, 0, 16, 16)
  inventory.copper.push(icon)
}
// Tailored outfits have their own sheet, generated in previews.mjs.
const columns = equipment.filter((name) => !tailored.includes(name))
const side = 48
const picker = gearSheet(skin, columns, side, inventory)
const output = new URL('EquipmentIcons.png', base)
let icons = await sharp(picker.toBuffer('image/png'))
  .png({ palette: true, compressionLevel: 9, effort: 9, dither: 0 })
  .toBuffer()
// A new PNG palette also changes untouched inventory colours. On a costume-only
// refresh, copy the original material columns as RGBA after quantization.
if (process.argv.includes('--keep-classic')) {
  const old = await sharp(fileURLToPath(output)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { data, info } = await sharp(icons).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  if (old.info.width !== info.width || old.info.height !== info.height)
    throw Error('Unexpected previous equipment icon dimensions')
  for (let pos = 0; pos < data.length; pos += info.width * 4) {
    old.data.copy(data, pos, pos, pos + side * materials.length * 4)
  }
  icons = await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toBuffer()
}
await writeFile(output, icons)
