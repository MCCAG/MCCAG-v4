// The three classic models use a 128 px UV grid and a 1000 px composition.
// Keep these coordinates stable: old MC1 codes refer to the same framing and pivots.
import { canvas, pixelContext } from './skin.js'

const size = 1000
function crop(image, x, y, width, height, outWidth = width, outHeight = height, mirror = false) {
  const tile = canvas(outWidth, outHeight)
  const ctx = pixelContext(tile)
  if (mirror) {
    ctx.translate(outWidth, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(image, x, y, width, height, 0, 0, outWidth, outHeight)
  return tile
}
function scaled(image, w, h = w) {
  return crop(image, 0, 0, image.width, image.height, w, h)
}
function workingSkin(image) {
  return scaled(image, 128, image.width === 2 * image.height ? 64 : 128)
}
export function palette(image) {
  if (!image) return []
  const copy = scaled(image, image.width, image.height)
  const data = copy.getContext('2d').getImageData(0, 0, copy.width, copy.height).data
  const sum = [0, 0, 0]
  let count = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] <= 128) continue
    count++
    for (let channel = 0; channel < 3; channel++) sum[channel] += data[i + channel]
  }
  if (!count) return []
  const avg = sum.map((channel) => Math.floor(channel / count))
  return Array.from(
    { length: 10 },
    (_, n) => 'rgb(' + avg.map((value) => Math.max(0, value - (n - 2) * 30)).join(', ') + ')',
  )
}

const skinRects = Object.freeze({
  old: {
    rightLeg: { cropBox: [8, 40, 8, 24], mirror: false },
    leftLeg: { cropBox: [8, 40, 8, 24], mirror: true },
    rightArm: { cropBox: [86, 40, 6, 24], mirror: false },
    leftArm: { cropBox: [86, 40, 6, 24], mirror: true },
    torso: { cropBox: [40, 40, 16, 24], mirror: false },
    head: { cropBox: [16, 16, 16, 16], mirror: false },
    headOuter: { cropBox: [80, 16, 16, 16], mirror: false },
  },
  new: {
    rightLeg: { cropBox: [8, 40, 8, 24], mirror: false },
    rightLegOuter: { cropBox: [8, 72, 8, 24], mirror: false },
    leftLeg: { cropBox: [40, 104, 8, 24], mirror: false },
    leftLegOuter: { cropBox: [8, 104, 8, 24], mirror: false },
    rightArm: { cropBox: [86, 40, 6, 24], mirror: false },
    rightArmOuter: { cropBox: [88, 72, 6, 24], mirror: false },
    leftArm: { cropBox: [74, 104, 6, 24], mirror: false },
    leftArmOuter: { cropBox: [104, 104, 6, 24], mirror: false },
    torso: { cropBox: [40, 40, 16, 24], mirror: false },
    torsoOuter: { cropBox: [40, 72, 16, 24], mirror: false },
    head: { cropBox: [16, 16, 16, 16], mirror: false },
    headOuter: { cropBox: [80, 16, 16, 16], mirror: false },
  },
})
const totemLayout = Object.freeze({
  head: [
    [skinRects.new.head.cropBox, skinRects.new.head.mirror, 37.5, [200, 200]],
    [skinRects.new.headOuter.cropBox, skinRects.new.headOuter.mirror, 41, [175, 175]],
  ],
  full: {
    old: [
      [skinRects.old.torso.cropBox, skinRects.old.torso.mirror, 8.0625, [437, 561]],
      [skinRects.old.rightLeg.cropBox, skinRects.old.rightLeg.mirror, 8.375, [434, 751]],
      [skinRects.old.leftLeg.cropBox, skinRects.old.leftLeg.mirror, 8.375, [505, 751]],
      [skinRects.old.rightArm.cropBox, skinRects.old.rightArm.mirror, 8.167, [388, 561]],
      [skinRects.old.leftArm.cropBox, skinRects.old.leftArm.mirror, 8.167, [566, 561]],
      [skinRects.old.head.cropBox, skinRects.old.head.mirror, 26.875, [287, 131]],
      [skinRects.old.headOuter.cropBox, skinRects.old.headOuter.mirror, 30.8125, [254, 107]],
    ],
    new: [
      [skinRects.new.torso.cropBox, skinRects.new.torso.mirror, 8.0625, [437, 561]],
      [skinRects.new.torsoOuter.cropBox, skinRects.new.torsoOuter.mirror, 8.6575, [432, 555]],
      [skinRects.new.rightLeg.cropBox, skinRects.new.rightLeg.mirror, 8.375, [434, 751]],
      [skinRects.new.rightLegOuter.cropBox, skinRects.new.rightLegOuter.mirror, 9.375, [428, 737]],
      [skinRects.new.leftLeg.cropBox, skinRects.new.leftLeg.mirror, 8.375, [505, 751]],
      [skinRects.new.leftLegOuter.cropBox, skinRects.new.leftLegOuter.mirror, 9.375, [503, 737]],
      [skinRects.new.rightArm.cropBox, skinRects.new.rightArm.mirror, 8.167, [388, 561]],
      [skinRects.new.rightArmOuter.cropBox, skinRects.new.rightArmOuter.mirror, 9.5, [382, 538]],
      [skinRects.new.leftArm.cropBox, skinRects.new.leftArm.mirror, 8.167, [566, 561]],
      [skinRects.new.leftArmOuter.cropBox, skinRects.new.leftArmOuter.mirror, 9.5, [564, 538]],
      [skinRects.new.head.cropBox, skinRects.new.head.mirror, 26.875, [287, 131]],
      [skinRects.new.headOuter.cropBox, skinRects.new.headOuter.mirror, 30.8125, [254, 107]],
    ],
  },
})

function shadeStrips(ctx, strips, strength = 0.8) {
  const x = Math.min(...strips.map((row) => row[0]))
  const y = Math.min(...strips.map((row) => row[1]))
  const width = Math.max(...strips.map(([sx, , w]) => sx + w)) - x
  const height = Math.max(...strips.map(([, sy, , h]) => sy + h)) - y
  const pixels = ctx.getImageData(x, y, width, height)
  for (const [sx, sy, w, h] of strips) {
    for (let row = sy - y; row < sy - y + h; row++) {
      for (let col = sx - x; col < sx - x + w; col++) {
        const index = (row * width + col) * 4
        for (let channel = 0; channel < 3; channel++) pixels.data[index + channel] *= strength
      }
    }
  }
  ctx.putImageData(pixels, x, y)
}
// The original side model used hand-picked strips from the 128-pixel working skin.
// Keep the historical crops (including the mirrored arm on 64x32) independent of modern UVs.
function originalSide(draw, image, headOnly, left) {
  const skin = workingSkin(image)
  const old = skin.height === 64
  function strip(x, y, width, height, dx, dy, mirror = false) {
    const piece = crop(skin, x, y, width, height, width * 20, height * 20, mirror)
    draw(piece, dx, dy)
  }
  strip(left ? 34 : 8, 18, 6, 14, 300, 360)
  strip(left ? 18 : 16, 18, 14, 14, 420, 360)
  if (old) strip(left ? 82 : 88, 18, 6, 14, 420, 320)
  else strip(80, 16, 16, 16, 420, 320)
  if (headOnly) return
  strip(old ? 86 : left ? 88 : 98, 40, 6, 24, 580, 720, old && left)
  strip(40, 40, 16, 24, 340, 640)
  if (old) strip(86, 40, 4, 24, 300, 720, !left)
  else if (left) strip(80, 104, 4, 24, 300, 720)
  else strip(92, 40, 4, 24, 300, 720)
}

function layeredSide(draw, parts, headOnly, left) {
  const side = left ? 'left' : 'right'
  if (!headOnly) {
    const near = left ? parts.la : parts.ra
    const far = left ? parts.ra : parts.la
    draw(far.front.flat, 580, 720, 120, 480)
    draw(parts.body.front.flat, 340, 640, 320, 480)
    draw(near[side].flat, 300, 720, 40, 480)
    draw(near.front.flat, 340, 720, 40, 480)
  }
  const profile = parts.head[side],
    front = parts.head.front
  if (profile.alignTop) {
    draw(profile.flat, 300, 320, 120, 320)
    draw(front.base, 420, 320, 280, 320)
    draw(front.outer, 420, 320, 320, 320)
    return
  }
  draw(profile.base, 300, 360, 120, 280)
  if (front.outer) {
    const unit = front.base.width / 8
    draw(front.base, left ? unit : 0, unit, 7 * unit, 7 * unit, 420, 360, 280, 280)
    draw(profile.outer, 300, 320, 120, 320)
    draw(front.outer, 420, 320, 320, 320)
  } else draw(front.base, 420, 360, 280, 280)
}

function sideAvatar(image, parts, options) {
  const frame = canvas(size)
  const ctx = pixelContext(frame)
  const headOnly = options.type === 'head'
  // Reflect placement only. Explicit mirroring is reserved for older share codes.
  const left = options.facing === 'left' && !options.mirror
  const projectX = (x, width) => (left ? (headOnly ? 1040 : 1000) - x - width : x)
  function draw(texture, ...args) {
    const dest = args.length === 8 ? 4 : 0
    args[dest] = projectX(args[dest], args[dest + 2] ?? texture.width)
    ctx.drawImage(texture, ...args)
  }
  if (options.originalModel) originalSide(draw, image, headOnly, left)
  else layeredSide(draw, parts, headOnly, left)
  ctx.clearRect(340, 640, 40, 40)
  ctx.clearRect(620, 640, 40, 40)
  if (options.texture)
    shadeStrips(
      ctx,
      [
        options.originalModel ? [300, 360, 120, 280] : [300, 320, 120, 320],
        [340, 640, 320, 80],
        [300, 720, 40, 280],
        [340, 720, 40, 40],
        [380, 720, 40, 280],
        [580, 760, 40, 240],
        [620, 720, 80, 40],
      ].map(([x, y, w, h]) => [projectX(x, w), y, w, h]),
    )
  const out = canvas(size)
  const target = out.getContext('2d')
  if (options.mirror) {
    target.translate(size, 0)
    target.scale(-1, 1)
  }
  if (headOnly) {
    target.imageSmoothingEnabled = false
    target.drawImage(frame, 300, 320, 440, 320, 104, 212, 792, 576)
  } else target.drawImage(scaled(frame, 1200), 100, 200, size, size, 0, 0, size, size)
  return out
}

function drawTotemPart(ctx, skin, base, outer, mode) {
  const [rect, mirror, scale, [x, y]] = base
  const piece = crop(skin, ...rect, rect[2] * scale, rect[3] * scale, mirror)
  // A flat overlay shares the base silhouette and casts just one shadow.
  if (outer && mode === 'flat') {
    const overlay = crop(skin, ...outer[0], piece.width, piece.height, outer[1])
    piece.getContext('2d').drawImage(overlay, 0, 0)
  }
  ctx.drawImage(piece, x, y)
  if (outer && mode === 'raised') {
    const [uv, flip, size, position] = outer
    const overlay = crop(skin, ...uv, uv[2] * size, uv[3] * size, flip)
    ctx.drawImage(overlay, ...position)
  }
}
function rotateAt(ctx, degrees, x, y) {
  ctx.translate(x, y)
  ctx.rotate((degrees * Math.PI) / 180)
  ctx.translate(-x, -y)
}

function totem(image, options) {
  const { type } = options
  const frame = canvas(size)
  const ctx = frame.getContext('2d')
  ctx.shadowColor = 'rgba(0, 0, 0, 0.2)'
  ctx.shadowBlur = 15
  const skin = workingSkin(image)
  const layout = type === 'head' ? totemLayout.head : totemLayout.full[skin.height === 64 ? 'old' : 'new']
  const anchors = [
    [0, 0, 0],
    [options.turnRL, 467.5, 767],
    [options.turnLL, 538.5, 767],
    [options.turnRA, 412.5, 580],
    [options.turnLA, 590.5, 580],
    type === 'head' ? [options.turnHead, 500, 800] : [options.turnHead, 502, 561],
  ]
  // Read the torso, legs, arms and head in order. Only the head has an outer layer on old skins.
  let index = 0
  for (let id = type === 'head' ? 5 : 0; id < anchors.length; id++) {
    const base = layout[index++]
    const outer = id === 5 || skin.height === 128 ? layout[index++] : null
    const mode = id === 5 ? options.layer : options.coatLayer
    ctx.save()
    if (anchors[id][0] && (type !== 'big-head' || id > 2)) rotateAt(ctx, ...anchors[id])
    drawTotemPart(ctx, skin, base, outer, mode ?? 'raised')
    ctx.restore()
  }
  if (type !== 'big-head') return frame
  return crop(scaled(frame, 1400), 200, 0, size, size)
}

// Vintage shading uses the most frequent opaque colour in each block.
// Equal counts retain the colour that reached the winning count first.
function dominant(data) {
  const counts = new Map()
  let best = 0,
    winner = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] <= 128) continue
    const rgb = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    const n = (counts.get(rgb) ?? 0) + 1
    counts.set(rgb, n)
    if (n > best) {
      best = n
      winner = rgb
    }
  }
  return [winner >> 16, (winner >> 8) & 255, winner & 255]
}
function recolor(ctx, x, y, w, h, color) {
  const pixels = ctx.getImageData(x, y, w, h)
  const rgb = color ?? dominant(pixels.data)
  for (let i = 0; i < pixels.data.length; i += 4) {
    if (pixels.data[i + 3] > 128) pixels.data.set(rgb, i)
  }
  ctx.putImageData(pixels, x, y)
}
function simplifyPart(image, kind) {
  const ctx = image.getContext('2d', { willReadFrequently: true })
  const { width, height } = image
  if (kind === 'torso') {
    const w = width / 2,
      h = height / 3
    for (let y = 0; y < height; y += h) for (let x = 0; x < width; x += w) recolor(ctx, x, y, w, h)
  } else if (kind.endsWith('Arm')) {
    // The sleeve occupies 3/4 of the skin texture and 1/2 of the final arm.
    const split = Math.floor(height * 0.75)
    const sleeve = dominant(ctx.getImageData(0, 0, width, split).data)
    const hand = dominant(ctx.getImageData(0, split, width, height - split).data)
    recolor(ctx, 0, 0, width, height / 2, sleeve)
    recolor(ctx, 0, height / 2, width, height / 2, hand)
  } else if (kind.endsWith('Leg')) recolor(ctx, 0, 0, width, height)
}

function outline(ctx, x, y, w, h, border, color = 'black') {
  if (border <= 0) return
  ctx.fillStyle = color
  ctx.fillRect(x - border, y - border, w + 2 * border, border)
  ctx.fillRect(x - border, y + h, w + 2 * border, border)
  ctx.fillRect(x - border, y - border, border, h + 2 * border)
  ctx.fillRect(x + w, y - border, border, h + 2 * border)
}
function vintage(image, options) {
  const skin = workingSkin(image)
  const rects = skinRects[skin.height === 128 ? 'new' : 'old']
  function piece(key, w, h) {
    const r = rects[key],
      outer = rects[key + 'Outer']
    const part = crop(skin, ...r.cropBox, undefined, undefined, r.mirror)
    if (outer)
      pixelContext(part).drawImage(crop(skin, ...outer.cropBox, undefined, undefined, outer.mirror), 0, 0)
    simplifyPart(part, key)
    return scaled(part, w, h)
  }
  const head = piece('head', 16, 16)
  const torso = piece('torso', 4, 6)
  const left = piece('leftArm', 2, 4),
    right = piece('rightArm', 2, 4)
  const feet = canvas(4, 2)
  const legs = pixelContext(feet)
  legs.drawImage(piece('leftLeg', 2, 2), 0, 0)
  legs.drawImage(piece('rightLeg', 2, 2), 2, 0)
  const { border, turnHead, turnLA, turnRA, color } = options
  const headOnly = options.type === 'head'
  const armSpan = left.width + torso.width + right.width + 2 * border
  const width = Math.max(head.width, armSpan, feet.width) + 2 * border
  const height = head.height + torso.height + feet.height + 4 * border
  const armY = head.height + 2 * border
  const footY = armY + torso.height + border
  const leftX = (width - armSpan) / 2
  const middleX = leftX + left.width + border
  const rightX = middleX + torso.width + border
  const headX = (width - head.width) / 2
  const footX = (width - feet.width) / 2
  const out = canvas(size),
    ctx = pixelContext(out)
  function draw(target, part, x, y, angle = 0, pivotY = 1) {
    target.save()
    if (angle) rotateAt(target, angle, x + part.width / 2, y + pivotY)
    outline(target, x, y, part.width, part.height, border, color)
    target.drawImage(part, x, y)
    target.restore()
  }
  if (headOnly || turnHead || turnLA || turnRA) {
    const unit = headOnly ? 660 / (16 + 2 * border) : 20
    ctx.translate(500, 500)
    ctx.scale(unit, unit)
    ctx.translate(-width / 2, headOnly ? -border - 8 : -height / 2)
    if (!headOnly) {
      draw(ctx, feet, footX, footY)
      draw(ctx, torso, middleX, armY)
      draw(ctx, left, leftX, armY, turnLA)
      draw(ctx, right, rightX, armY, turnRA)
    }
    draw(ctx, head, headX, border, turnHead, head.height + border / 2)
  } else {
    // Historical straight poses use a small pixel grid before the final 20x upscale.
    const grid = canvas(width, height),
      g = pixelContext(grid)
    draw(g, head, headX, border)
    draw(g, left, leftX, armY)
    draw(g, torso, middleX, armY)
    draw(g, right, rightX, armY)
    draw(g, feet, footX, footY)
    ctx.drawImage(grid, (size - width * 20) / 2, (size - height * 20) / 2, width * 20, height * 20)
  }
  return out
}
export function rays({ angle, colors, count, vignette }) {
  const out = canvas(size),
    ctx = pixelContext(out)
  const mid = size / 2,
    radius = Math.sqrt(mid * mid * 2)
  const step = (2 * Math.PI) / count,
    rotation = (angle * Math.PI) / 180
  for (let n = 0; n < count; n++) {
    ctx.fillStyle = colors[n % 2]
    ctx.beginPath()
    ctx.moveTo(mid, mid)
    ctx.arc(mid, mid, radius, n * step + step / 2 + rotation, (n + 1) * step + step / 2 + rotation)
    ctx.closePath()
    ctx.fill()
  }
  if (vignette > 0) {
    const fade = ctx.createRadialGradient(mid, mid, 0, mid, mid, radius)
    const opacity = vignette / 100
    fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
    fade.addColorStop(0.6, 'rgba(0, 0, 0, ' + opacity * 0.3 + ')')
    fade.addColorStop(1, 'rgba(0, 0, 0, ' + opacity + ')')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, size, size)
  }
  return out
}
export function legacyAvatar(image, model, options, parts) {
  switch (model) {
    case 'minimal':
      return totem(image, options)
    case 'vintage':
      return vintage(image, options)
    case 'side':
      return sideAvatar(image, parts, options)
    default:
      throw Error('不支持的类型：' + model)
  }
}
export function legacyScale(image, { shadow, scale }) {
  const length = 10 * scale
  const layer = canvas(length)
  const ctx = layer.getContext('2d')
  ctx.shadowColor = 'rgba(0, 0, 0, ' + shadow / 100 + ')'
  ctx.shadowBlur = 40 * (scale / 100)
  ctx.drawImage(image, 0, 0, size, size, 0, 0, length, length)
  if (length > size) return crop(layer, (length - size) / 2, (length - size) / 2, size, size)
  const out = canvas(size)
  const offset = (size - length) / 2
  out.getContext('2d').drawImage(layer, 0, 0, length, length, offset, offset, length, length)
  return out
}
