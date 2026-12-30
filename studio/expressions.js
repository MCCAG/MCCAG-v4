// Composed on a private copy of the head's front UV, before projection and lighting.
import { canvas, pixelContext } from './skin.js'
import { expressions, faceFields } from './rig-options.js'
import { drawExpression, darkPupils } from './expression-art.js'

const stamps = new WeakMap()
const frontCache = new WeakMap()
const profiles = new WeakMap()
const mix = (a, b, ratio) => a.map((v, i) => Math.round(v + (b[i] - v) * ratio))
const hex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('')
const rgb = (hex) => hex.slice(1).match(/../g).map((v) => parseInt(v, 16))
const brightness = (c) => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114
const distance = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]))
const accents = { h: '#fffdf5', p: '#ffacaa', r: '#d64a61', b: '#64bffc', g: '#dc862c', y: '#fff197' }

// Weight the bridge above the nose and mouth. Ignore transparent mask cutouts.
function bridgeTone(rgba, n) {
  const channels = [[], [], []]
  for (const y of [3.7, 4.2, 4.5, 4.8, 5.2])
    for (const x of [3.25, 3.75, 4.25, 4.75]) {
      const i = (Math.floor((y * n) / 8) * n + Math.floor((x * n) / 8)) * 4
      if (rgba[i + 3] > 150) for (let k = 0; k < 3; k++) channels[k].push(rgba[i + k])
    }
  return channels[0].length
    ? channels.map((c) => c.sort((a, b) => a - b)[c.length >> 1])
    : [255, 225, 196]
}
// Measure the original face once. Moving the stamp must never move the repair.
function profile(base) {
  if (profiles.has(base)) return profiles.get(base)
  const n = base.width,
    unit = n / 8
  const rgba = base.getContext('2d').getImageData(0, 0, n, n).data
  const tone = bridgeTone(rgba, n)
  // A thin HD brow can fall between all eight samples of a scaled-down tile.
  // Keep the strongest visible mark in each native Minecraft cell.
  const pixels = Array(64).fill(tone)
  const contrast = new Uint8Array(64)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      if (rgba[i + 3] <= 150) continue
      const cell = Math.floor(y / unit) * 8 + Math.floor(x / unit)
      const c = [rgba[i], rgba[i + 1], rgba[i + 2]]
      const d = distance(c, tone)
      if (d > contrast[cell]) {
        pixels[cell] = c
        contrast[cell] = d
      }
    }
  const sample = (x, y) => pixels[y * 8 + x]
  const mask = new Map()
  function repair(x, y) {
    const bridge = sample(x < 4 ? 3 : 4, y)
    mask.set(y * 8 + x, hex(distance(bridge, tone) < 22 && (x < 3 || x > 4) ? bridge : tone))
  }
  // Keep each eye's native colour. A light outer pixel next to a contrasting
  // inner pixel is stronger evidence than a dark strip of hair or beard.
  let lowestEye = 0
  const palettes = [2, 5].map((x) => {
    const edge = x < 4 ? 1 : 6
    let iris = [94, 71, 76],
      line = 4,
      score = -Infinity
    for (const y of [4, 5, 6, 3]) {
      const c = sample(x, y),
        white = sample(edge, y)
      if (y === 6 && distance(c, sample(x, 7)) < 24) continue
      const gap = brightness(white) - brightness(c)
      const saturation = Math.max(...c) - Math.min(...c)
      const delta = distance(tone, c)
      const rank = gap + delta * 0.35 + saturation * 0.5 - (y === 3 || y === 6 ? 18 : 0)
      if (rank > score && delta > 24 && brightness(c) < 222) {
        iris = c
        score = rank
        line = y
      }
    }
    lowestEye = Math.max(lowestEye, line)
    // Include a detached brow and both ends of a tall eye. Keep connected
    // bangs above, cheek shading below, and the beard at the jaw line.
    for (let y = Math.max(2, line - 2); y <= Math.min(6, line + 2); y++) {
      const pair = distance(sample(x, y), sample(edge, y)) > 36
      for (const col of [x, edge]) {
        const c = sample(col, y)
        if (y < 4 && (distance(c, sample(col, y - 1)) < 24 || distance(c, sample(x < 4 ? 0 : 7, y)) < 24))
          continue
        if (y === 6 && distance(c, sample(col, 7)) < 24 && distance(sample(x, 6), sample(x, 7)) < 24)
          continue
        if (distance(c, tone) > 28 || (pair && distance(sample(x, y), tone) > 28)) repair(col, y)
      }
    }
    const ink = mix(iris, [26, 21, 34], 0.64)
    // Look for a light eye corner and a separate dark brow above the iris.
    // A hair strand connected to the row above is not a detached eyebrow.
    const white = sample(edge, line)
    const hasWhite = score > 0 && brightness(white) >= 158 &&
      brightness(white) - brightness(iris) > 34 && distance(white, tone) > 12
    let brow = ink
    for (let y = line - 1; y >= Math.max(2, line - 2); y--) {
      const c = sample(x, y)
      if (brightness(c) + 28 < brightness(tone) && distance(c, sample(edge, y)) < 36 &&
          distance(c, sample(x, y - 1)) > 24 && distance(c, sample(x < 4 ? 0 : 7, y)) > 24) {
        brow = c
        break
      }
    }
    return {
      ...accents,
      l: hex(brow),
      w: hasWhite ? hex(white) : accents.h,
      x: hex(ink),
      i: hex(iris),
      t: hex(mix(iris, [255, 227, 186], 0.33)),
      a: hex(mix(tone, [246, 89, 106], 0.59)),
    }
  })
  for (const x of [3, 4]) {
    const side = x === 3 ? 2 : 5
    for (const y of lowestEye < 4 ? [5, 6, 7] : [6, 7]) {
      const c = sample(x, y)
      if (distance(c, tone) < (y === 5 ? 50 : 20)) continue
      if (y === 7 && distance(c, sample(side, y)) < 28) continue
      repair(x, y)
    }
  }
  const result = { mask, palettes, tone: hex(tone) }
  profiles.set(base, result)
  return result
}
export function naturalColors(front, expression) {
  const [palette] = profile(paletteSource(front)).palettes
  return {
    browColor: palette.l,
    scleraColor: palette.w,
    pupilColor: darkPupils(expression) ? palette.x : palette.i,
  }
}
function stamp(id, base, o) {
  let bank = stamps.get(base)
  if (!bank) {
    bank = new Map()
    stamps.set(base, bank)
  }
  const key = [o.browColor, o.scleraColor, o.pupilColor].join('/')
  if (bank.get(id)?.key === key) return bank.get(id).tile
  const tile = canvas(12, 7),
    g = pixelContext(tile)
  const palettes = profile(base).palettes.map((palette) => ({
    ...palette,
    l: o.browColor || palette.l,
    w: o.scleraColor || palette.w,
    c: o.pupilColor || palette.x,
    i: o.pupilColor || palette.i,
    t: o.pupilColor ? hex(mix(rgb(o.pupilColor), [255, 227, 186], 0.33)) : palette.t,
  }))
  drawExpression(g, id, palettes, o.browColor)
  bank.set(id, { key, tile })
  return tile
}
export function naturalTone(base) {
  return profile(base).tone
}
// A mask or costume can use a second opaque face. In that case paint on
// that surface, preserving its depth. Fine fringes stay in front of the skin.
const visibleLayer = new WeakMap()
export function faceLayer(front) {
  if (!front.outer) return 'base'
  if (!visibleLayer.has(front)) {
    const n = front.outer.width / 8
    const pixels = front.outer.getContext('2d').getImageData(n, 4 * n, 6 * n, 3 * n).data
    let covered = 0,
      bridge = 0
    for (let y = 0; y < 3 * n; y++)
      for (let x = 0; x < 6 * n; x++) {
        if (pixels[(6 * n * y + x) * 4 + 3] < 200) continue
        covered++
        if (y < 2 * n && x >= 2 * n && x < 4 * n) bridge++
      }
    // Two tall eyes alone occupy 12/18 cells, but leave the bridge exposed.
    const mask = covered >= 0.65 * 18 * n * n && bridge >= 2 * n * n
    visibleLayer.set(front, mask ? 'outer' : 'base')
  }
  return visibleLayer.get(front)
}
// A raised layer can carry the eyes or mouth alone. Remove detached facial
// details while retaining hair and frames connected to the edge of the head.
const trimmed = new WeakMap()
function trimmedOuter(front) {
  const { outer, flat } = front
  if (!outer || !flat || faceLayer(front) === 'outer') return outer
  if (trimmed.has(front)) return trimmed.get(front)
  const n = outer.width,
    unit = n / 8
  const image = outer.getContext('2d').getImageData(0, 0, n, n)
  const data = image.data
  const keep = new Uint8Array(n * n)
  const queue = []
  function visit(i) {
    if (keep[i] || !data[i * 4 + 3]) return
    keep[i] = 1
    queue.push(i)
  }
  for (let i = 0; i < n; i++) {
    visit(i)
    visit(i * n)
    visit(i * n + n - 1)
  }
  for (let j = 0; j < queue.length; j++) {
    const i = queue[j]
    if (i % n) visit(i - 1)
    if (i % n < n - 1) visit(i + 1)
    if (i >= n) visit(i - n)
    if (i < n * (n - 1)) visit(i + n)
  }
  let result = outer
  for (const cell of profile(flat).mask.keys()) {
    const start = (cell >> 3) * unit * n + (cell % 8) * unit
    for (let y = 0; y < unit; y++)
      for (let x = 0; x < unit; x++) {
        const i = start + y * n + x
        if (keep[i] || data[i * 4 + 3] < 150) continue
        data[i * 4 + 3] = 0
        if (result === outer) result = canvas(n)
      }
  }
  if (result !== outer) pixelContext(result).putImageData(image, 0, 0)
  trimmed.set(front, result)
  return result
}
function paletteSource(front) {
  return trimmedOuter(front) !== front.outer ? front.flat : front[faceLayer(front)]
}
// Cache a single native-size repair per face, shared by the thumbnails,
// editor and renders. In particular, leave transparent pixels transparent.
function repaired(base, o) {
  if (!o.faceCover) return base
  const info = profile(base)
  if (!info.mask.size) return base
  const key = o.faceManual ? o.faceColor : ''
  if (info.repair?.key === key) return info.repair.image
  const image = canvas(base.width),
    g = pixelContext(image),
    unit = base.width / 8
  g.drawImage(base, 0, 0)
  g.globalCompositeOperation = 'source-atop'
  for (const [cell, color] of info.mask) {
    g.fillStyle = key || color
    g.fillRect((cell % 8) * unit, (cell >> 3) * unit, unit, unit)
  }
  info.repair = { key, image }
  return image
}
export function withExpression(front, options) {
  if (options.expression === 'none' || !expressions.includes(options.expression)) return front
  const key = faceLayer(front)
  const texture = faceTexture(front[key], options, paletteSource(front))
  if (key === 'outer') return { ...front, base: repaired(front.base, options), outer: texture }
  const outer = options.faceCover ? trimmedOuter(front) : front.outer
  return { ...front, outer, base: texture }
}
// The eye line of most skins falls in the lower half of the front 8 × 8 tile.
const anchor = 8 / 9
export function faceBox(o) {
  const w = (0.75 * o.faceScale) / 100,
    h = (w * 7) / 12
  const x = (1 - w) * (0.5 + o.faceX / 200)
  const y = (1 - h) * (anchor + (o.faceY / 100) * (o.faceY > 0 ? 1 - anchor : anchor))
  return { x, y, w, h }
}
export function shiftFace(o, x, y) {
  const { w, h } = faceBox(o)
  const value = (n) => Math.max(-100, Math.min(100, Math.round(n)))
  const v = y / (1 - h) - anchor
  o.faceX = value((x / (1 - w) - 0.5) * 200)
  o.faceY = value((v * 100) / (v > 0 ? 1 - anchor : anchor))
}
export function faceTexture(base, o, source = base) {
  if (o.expression === 'none' || !expressions.includes(o.expression)) return base
  const key = faceFields.map((k) => o[k]).join('/')
  const prior = frontCache.get(base)
  if (prior?.key === key && prior.source === source) return prior.image
  const n = base.width * Math.ceil(96 / base.width)
  const image = canvas(n),
    g = pixelContext(image)
  g.drawImage(repaired(base, o), 0, 0, n, n)
  const r = faceBox(o)
  g.drawImage(
    stamp(o.expression, source, o),
    Math.round(r.x * n),
    Math.round(r.y * n),
    Math.round(r.w * n),
    Math.round(r.h * n),
  )
  frontCache.set(base, { key, image, source })
  return image
}
