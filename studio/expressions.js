// Composed on a private copy of the head's front UV, before projection and lighting.
import { canvas, pixelContext } from './skin.js'
import { expressions } from './rig-options.js'

// Work in the skin's front 8×8 tile. Each eye occupies two skin pixels wide,
// with half pixels only for lids, highlights and a few angled expressions.
// One left eye is mirrored on the right. Mouths occupy the two centre columns.
const eyes = {
  classic: ['....', '....', 'wwxx', 'wwxx'],
  bright: ['xxxx', 'xxxx', 'wwii', 'wwii', 'wwtt', 'wwtt'],
  glance: ['....', 'xxxx', 'iiww', 'iiww', 'ttww', 'ttww'],
  side: ['....', 'xxxx', 'wwii', 'wwii', 'wwtt', 'wwtt'],
  smile: ['....', '.xx.', 'xxxx', 'x..x'],
  wink: ['....', 'xx..', '..xx', 'xx..'],
  close: ['....', '....', '....', 'xxxx', 'xxxx'],
  sleepy: ['....', '....', '....', 'x..x', '.xx.'],
  flat: ['....', 'xxxx', 'xxxx', 'wwii', 'wwii'],
  shy: ['....', 'xxxx', 'wwii', 'wwtt', 'wwtt'],
  alarm: ['....', 'wwww', 'wwxx', 'wwxx', 'wwww'],
  tear: ['....', 'xxxx', 'xxxx', '.bb.', '.bw.', '.bb.', '.bb.'],
  angry: ['xx..', 'xxxx', '..xx', 'wwii', 'wwxx'],
  sad: ['...x', '..xx', 'xx..', 'wwii', 'wwtt'],
  heart: ['.p.p.', 'rr.rr', 'rrrrr', '.rrr.', '..r..'],
  star: ['..g..', '.gyg.', 'gyyyg', '.gyg.', '..g..'],
  smug: ['..xx', 'xx..', '....', 'xxxx', 'wwii'],
  hurt: ['....', 'xx..', '.xxx', '.xxx', 'xx..'],
  shade: ['....', 'xxxx', 'xwxx', 'wxxx', 'xxxx'],
  dazed: ['....', 'x..x', '.xx.', '.xx.', 'x..x'],
  dot: ['....', '....', '.xx.', '.xx.'],
}
const mouths = {
  grin: ['xwwx', '.xx.'],
  smile: ['x..x', '.xx.'],
  laugh: ['xrrx', '.rr.'],
  tiny: ['.xx.'],
  frown: ['.xx.', 'x..x'],
  pout: ['.xx.', '..x.'],
  round: ['.xx.', '.xx.'],
  line: ['xxxx'],
}
const art = {
  classic: ['classic'],
  bright: ['bright'],
  glance: ['glance', null, null, 'side'],
  smile: ['smile', 'smile', 'blush'],
  wink: ['wink', null, 'blush', 'bright'],
  laugh: ['hurt', 'laugh'],
  grin: ['classic', 'grin'],
  shy: ['shy', 'tiny', 'blush'],
  closed: ['close'],
  sleepy: ['sleepy', 'round'],
  blank: ['dot', 'line'],
  sad: ['sad', 'frown'],
  cry: ['tear', 'frown'],
  mad: ['angry', 'line'],
  wow: ['alarm', 'round'],
  love: ['heart', 'tiny', 'blush'],
  stars: ['star', 'laugh'],
  cat: ['smile', 'smile', 'whisker'],
  pout: ['hurt', 'pout', 'blush'],
  cool: ['shade', 'grin', 'glasses'],
  smug: ['smug', 'smile', null, 'flat'],
  dizzy: ['dazed', 'tiny'],
  sweat: ['flat', 'line', 'sweat'],
}
const stamps = new WeakMap()
const frontCache = new WeakMap()
const faceTones = new WeakMap()
const eyeColors = new WeakMap()
const mix = (a, b, ratio) => a.map((v, i) => Math.round(v + (b[i] - v) * ratio))
const css = (rgb) => 'rgb(' + rgb.join(',') + ')'
const brightness = (c) => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114
const accents = { w: '#fffdf5', p: '#ffacaa', r: '#d64a61', b: '#64bffc', g: '#dc862c', y: '#fff197' }

// Sample the player's two irises independently. Rank the inner eye columns
// above stray bangs and find the coloured row just below a dark eyelid.
function colors(base) {
  if (eyeColors.has(base)) return eyeColors.get(base)
  const tile = canvas(8)
  pixelContext(tile).drawImage(base, 0, 0, 8, 8)
  const rgba = tile.getContext('2d').getImageData(0, 0, 8, 8).data
  const tone = naturalTone(base)
    .slice(1)
    .match(/../g)
    .map((c) => parseInt(c, 16))
  const sample = (x, y) => [...rgba.slice((8 * y + x) * 4, (8 * y + x) * 4 + 3)]
  const result = [2, 5].map((x) => {
    let iris = [94, 71, 76],
      score = -Infinity
    for (const y of [4, 5, 6, 3]) {
      const c = sample(x, y),
        white = sample(x < 4 ? 1 : 6, y)
      const gap = brightness(white) - brightness(c)
      const saturation = Math.max(...c) - Math.min(...c)
      const contrast = Math.abs(brightness(tone) - brightness(c))
      const rank = gap + contrast * 0.35 + saturation * 0.62 - (y === 3 ? 70 : y === 6 ? 18 : 0)
      if (rank > score && contrast > 22 && brightness(c) < 208 && rgba[(8 * y + x) * 4 + 3] > 150) {
        iris = c
        score = rank
      }
    }
    const ink = mix(iris, [26, 21, 34], 0.64)
    return {
      ...accents,
      x: css(ink),
      i: css(iris),
      t: css(mix(iris, [255, 227, 186], 0.33)),
      a: css(mix(tone, [246, 89, 106], 0.59)),
    }
  })
  eyeColors.set(base, result)
  return result
}
function stamp(id, base) {
  let bank = stamps.get(base)
  if (!bank) {
    bank = new Map()
    stamps.set(base, bank)
  }
  if (bank.has(id)) return bank.get(id)
  const tile = canvas(12, 7),
    g = pixelContext(tile)
  const [left, mouth, detail, right = left] = art[id]
  const palettes = colors(base)
  const put = (pattern, x, y, flip = false) => {
    const palette = palettes[+flip]
    for (const [j, row] of pattern.entries())
      for (let i = 0; i < row.length; i++) {
        const c = palette[row[i]]
        if (!c) continue
        g.fillStyle = c
        g.fillRect(x + (flip ? row.length - i - 1 : i), y + j, 1, 1)
      }
  }
  put(eyes[left], 0, 0)
  put(eyes[right], 12 - eyes[right][0].length, 0, true)
  if (detail === 'blush') put(['aaa......aaa'], 0, 5)
  if (detail === 'whisker') put(['aa........aa', 'aa........aa'], 0, 5)
  if (detail === 'glasses') put(['xxxx'], 4, 2)
  if (detail === 'sweat') put(['bb', 'bw', 'bb'], 0, 0)
  if (mouth) put(mouths[mouth], 4, 7 - mouths[mouth].length)
  bank.set(id, tile)
  return tile
}
// Median samples from the nose bridge, avoiding hair, eyes, mouth and transparent pixels.
export function naturalTone(base) {
  if (faceTones.has(base)) return faceTones.get(base)
  const n = base.width
  const rgba = base.getContext('2d').getImageData(0, 0, n, n).data
  const channels = [[], [], []]
  for (const y of [4.3, 4.7, 5.2, 5.7, 6.2])
    for (const x of [3.25, 3.75, 4.25, 4.75]) {
      const i = (Math.floor((y * n) / 8) * n + Math.floor((x * n) / 8)) * 4
      if (rgba[i + 3] > 150) for (let k = 0; k < 3; k++) channels[k].push(rgba[i + k])
    }
  const hex = channels[0].length
    ? '#' +
      channels
        .map((c) =>
          c
            .sort((a, b) => a - b)
            [c.length >> 1].toString(16)
            .padStart(2, '0'),
        )
        .join('')
    : '#ffe1c4'
  faceTones.set(base, hex)
  return hex
}
// A mask or costume can use a second opaque face. In that case paint on
// that surface, preserving its depth. Fine fringes stay in front of the skin.
const visibleLayer = new WeakMap()
export function faceLayer(front) {
  if (!front.outer) return 'base'
  if (!visibleLayer.has(front)) {
    const n = front.outer.width / 8
    const pixels = front.outer.getContext('2d').getImageData(n, 4 * n, 6 * n, 3 * n).data
    let covered = 0
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] >= 200) covered++
    visibleLayer.set(front, covered >= (0.65 * pixels.length) / 4 ? 'outer' : 'base')
  }
  return visibleLayer.get(front)
}
export function withExpression(front, options) {
  const key = faceLayer(front)
  return { ...front, [key]: faceTexture(front[key], options) }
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
export function faceTexture(base, o) {
  if (o.expression === 'none' || !expressions.includes(o.expression)) return base
  const key = [o.expression, o.faceX, o.faceY, o.faceScale, o.faceCover, o.faceManual, o.faceColor].join('/')
  const prior = frontCache.get(base)
  if (prior?.key === key) return prior.image
  const n = base.width * Math.ceil(96 / base.width)
  const image = canvas(n),
    g = pixelContext(image)
  g.drawImage(base, 0, 0, n, n)
  if (o.faceCover) {
    g.fillStyle = o.faceManual ? o.faceColor : naturalTone(base)
    // Only clear the eyes and the mouth. Do not repaint the hairline, nose or jaw.
    const unit = n / 8
    for (const x of [1, 5]) g.fillRect(x * unit, 4 * unit, 2 * unit, 3 * unit)
    g.fillRect(3 * unit, 5 * unit, 2 * unit, 3 * unit)
  }
  const r = faceBox(o)
  g.drawImage(
    stamp(o.expression, base),
    Math.round(r.x * n),
    Math.round(r.y * n),
    Math.round(r.w * n),
    Math.round(r.h * n),
  )
  frontCache.set(base, { key, image })
  return image
}
