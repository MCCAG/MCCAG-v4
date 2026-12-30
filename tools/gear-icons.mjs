// Offline only. Render the clothes with the same geometry and light as the editor.
import { canvas, readSkin } from '../studio/skin.js'
import { renderRig, setView } from '../studio/rig.js'
import { defaults } from '../studio/render.js'
import { armorSlots, completeSets } from '../studio/rig-options.js'

const slots = Object.keys(armorSlots)

export function gearSheet(image, names, side, inventory = {}) {
  const sheet = canvas(side * names.length, side * (slots.length + 1))
  const ctx = sheet.getContext('2d')
  // Keep the skin's pivots but never paint a face or hand into a gear tile.
  const blank = readSkin(image).parts('wide', 'off', false)
  const empty = canvas(1)
  for (const part of Object.values(blank)) {
    if (typeof part !== 'object') continue
    for (const face of Object.values(part)) face.base = empty
  }
  for (const [col, name] of names.entries()) {
    if (name === 'none') continue
    for (let row = 0; row <= slots.length; row++) {
      if (row !== 1 && !completeSets.includes(name)) continue
      const item = row && inventory[name]?.[row - 1]
      let icon = item
      if (!item) {
        const o = setView(defaults('rig'), row === 1 ? 1 : 4)
        o.model = [-10, 22, 0]
        o.shadows = o.floor = false
        for (const [i, slot] of slots.entries()) o[slot] = !row || i + 1 === row ? name : 'none'
        // Show a gap between the two cuffs and between the separate boots.
        if (row >= 3) Object.assign(o, { model: [-16, 28, 0], sun: 10, ambient: 54, light: 59 })
        if (row === 3) {
          o.ll[2] = -9
          o.rl[2] = 9
        }
        if (row === 4) {
          o.bodyScale = 212
          o.ll[0] = 5
          o.rl[0] = -5
        }
        icon = renderRig(blank, o, row <= 2 ? side * 4 : side * 8)
      }
      paint(ctx, icon, col, row, side, !!item)
    }
  }
  return sheet
}

function paint(ctx, icon, col, row, side, pixel) {
  const { width: w, height: h } = icon
  const raw = icon.getContext('2d').getImageData(0, 0, w, h).data
  let l = w,
    t = h,
    r = -1,
    b = -1
  for (let i = 0; i < w * h; i++) {
    if (raw[4 * i + 3] < 18) continue
    const x = i % w,
      y = Math.floor(i / w)
    l = Math.min(l, x)
    r = Math.max(r, x)
    t = Math.min(t, y)
    b = Math.max(b, y)
  }
  if (l > r) throw Error('Missing equipment icon at ' + col + ', ' + row)
  const sx = r + 1 - l,
    sy = b + 1 - t
  const k = (side * 0.875) / Math.max(sx, sy)
  ctx.imageSmoothingEnabled = !pixel
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    icon,
    l,
    t,
    sx,
    sy,
    Math.round(col * side + (side - k * sx) / 2),
    Math.round(row * side + (side - k * sy) / 2),
    Math.round(k * sx),
    Math.round(k * sy),
  )
}
