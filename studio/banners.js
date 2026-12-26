import { canvas } from './skin.js'
import { render, defaults } from './render.js'

// The sample and imported skins use the same locally rendered artwork.
const palettes = {
  minimal: ['#ffe582', '#ffcccb', '#add8e6'],
  vintage: ['#e0ffae', '#aed8e6', '#f7b3c2'],
  side: ['#bc8aff', '#a9c9ff', '#ffbbec'],
  sprite: ['#ffb599', '#ffecd2', '#ffc3b4'],
  chibi: ['#95e6db', '#fff0c5', '#ffbfd9'],
  rig: ['#83bbff', '#c0eaff', '#c8c5ff'],
}

function tile(image, top, bottom) {
  const c = canvas(240)
  const g = c.getContext('2d')
  g.beginPath()
  g.roundRect(0, 0, 240, 240, 64)
  g.clip()
  const fill = g.createLinearGradient(0, 0, 60, 240)
  fill.addColorStop(0, top)
  fill.addColorStop(1, bottom)
  g.fillStyle = fill
  g.fillRect(0, 0, 240, 240)
  g.drawImage(image, 0, 0, 240, 240)
  return c
}

export function banner(skin, model, compact = false) {
  const opts = defaults(model)
  const [ground, first, second] = palettes[model]
  // SkinSprite and Dot Chibi stay inside the rounded mask even at maximum reach.
  if (model === 'sprite' || model === 'chibi') opts.scale = 92
  const portrait = render(skin, model, opts, 240, {
    phase: 0.12,
    quick: true,
    thumb: true,
    transparent: model !== 'vintage' && model !== 'side',
  })
  const flat = model === 'minimal' || model === 'sprite'
  const tiles = [tile(portrait, first, flat ? first : second), tile(portrait, second, flat ? second : first)]
  // Three-to-one artwork covers the widest phone cards without clipping the square portrait.
  const width = compact ? 963 : 750
  const wallpaper = canvas(width, 321)
  const g = wallpaper.getContext('2d')
  g.fillStyle = ground
  g.fillRect(0, 0, wallpaper.width, wallpaper.height)
  g.save()
  g.translate(74, 31)
  g.rotate(Math.PI / 12)
  g.globalAlpha = 0.9
  for (let col = -2; col < (compact ? 10 : 8); col++) {
    for (let row = -3; row < 4; row++) {
      g.drawImage(tiles[(col + row) & 1], col * 130, row * 130, 114, 114)
    }
  }
  g.restore()
  const art = canvas(width, 321)
  const ctx = art.getContext('2d')
  ctx.filter = 'blur(2.4px)'
  ctx.drawImage(wallpaper, -6, -6, width + 12, 333)
  ctx.filter = 'none'
  ctx.shadowOffsetX = 5
  ctx.shadowOffsetY = 8
  ctx.shadowBlur = 12
  ctx.shadowColor = 'rgba(28, 36, 63, .46)'
  ctx.drawImage(tiles[0], compact ? 364 : 452, 43, 235, 235)
  return art.toDataURL('image/png')
}
