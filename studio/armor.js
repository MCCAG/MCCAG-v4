import { canvas, pixelContext } from './skin.js'
import { garmentFace } from './wardrobe.js'
import { armorRows, equipment, materials, tailored } from './rig-options.js'

// Each row holds a Java equipment texture: humanoid (64×32), then humanoid_leggings.
// The body part selects a cuboid in the texture, not the inventory icon.
const parts = {
  helmet: [0, 0, 8, 8, 8],
  chestplate: [16, 16, 8, 12, 4],
  sleeve: [40, 16, 4, 12, 4],
  belt: [80, 16, 8, 12, 4],
  leggings: [64, 16, 4, 12, 4],
  boots: [0, 16, 4, 12, 4],
}
let atlas
const cache = new Map()
export function setArmor(image) {
  if (image.width !== 128 || image.height !== 32 * armorRows) throw Error('armorTexture')
  if (atlas !== image) cache.clear()
  atlas = image
}

function piece(kind, material, mirrored = false) {
  const row = equipment.indexOf(material)
  const custom = tailored.includes(material)
  if (row <= 0 || (custom ? kind === 'belt' : !atlas)) return
  if (kind === 'helmet' && !materials.includes(material) && material !== 'turtle') return
  const key = [kind, material, mirrored].join(':')
  if (cache.has(key)) return cache.get(key)
  const [u, v, w, h, d] = parts[kind]
  const regions = {
    front: [d, d, w, h],
    back: [2 * d + w, d, w, h],
    left: [d + w, d, d, h],
    right: [0, d, d, h],
    top: [d, 0, w, d],
    bottom: [d + w, 0, w, d],
  }
  const faces = {}
  for (const [id, [x, y, width, height]] of Object.entries(regions)) {
    const face = mirrored ? { right: 'left', left: 'right' }[id] || id : id
    const tex = canvas(width, height)
    const ctx = pixelContext(tex)
    if (mirrored) {
      ctx.translate(width, 0)
      ctx.scale(-1, 1)
    }
    if (custom) garmentFace(ctx, material, kind, id, width, height)
    else ctx.drawImage(atlas, u + x, row * 32 + v + y, width, height, 0, 0, width, height)
    faces[face] = tex
  }
  // Leggings have a second inner mesh. Keep it just clear of raised skin layers.
  const inner = kind === 'leggings' || kind === 'belt'
  // Coplanar sleeve and torso faces otherwise alternate in the depth buffer.
  const padding = materials.includes(material) || material === 'turtle' ? 1 : 0.76
  const inflate = inner ? 0.54 : kind === 'sleeve' ? padding + 0.035 : padding
  // Resolve coincident pixels between touching calves without changing joint positions.
  const seam = mirrored && (kind === 'boots' || kind === 'leggings') ? 0.001 : 0
  const shell = { faces, inflate: inflate + seam }
  cache.set(key, shell)
  return shell
}
export function armorLayers(id, o) {
  if (id === 'head') return [piece('helmet', o.helmet)]
  if (id === 'body') return [piece('chestplate', o.chestplate), piece('belt', o.leggings)]
  if (id[1] === 'a') return [piece('sleeve', o.chestplate, id === 'la')]
  const left = id === 'll'
  return [piece('leggings', o.leggings, left), piece('boots', o.boots, left)]
}
