import { canvas, pixelContext } from './skin.js'
import { legacyAvatar, legacyScale, rays } from './legacy.js'
import { patternTile } from './patterns.js'
import { sprite } from './sprite.js'
import { chibi, caption, snapPhase, framePlan } from './chibi.js'
import { renderRig, setView } from './rig.js'
export const models = ['minimal', 'vintage', 'side', 'sprite', 'chibi', 'rig']
export const colors = [
  ['#ffcccb'],
  ['#add8e6'],
  ['#fefefe'],
  ['#fde4a7'],
  ['#bce6db'],
  ['#c7b7ff'],
  ['#f1eef9', '#f5ccf6'],
  ['#a9c9ff', '#ffbbec'],
  ['#41d8dd', '#5583ee'],
  ['#ffe792', '#ff8493'],
  ['#98efd6', '#91bbfc'],
  ['#454964', '#191b31'],
]
const vintageColors = [
  ['#aed8e6', '#fef9ef'],
  ['#f7b3c2', '#fef9ef'],
  ['#fffaec', '#5572fb'],
  ['#604880', '#cd485c'],
  ['#447d94', '#a9efcf'],
]
const peach = ['#ffc9b9']
const sunset = ['#fff1c9', '#ffcae0']
const sky = ['#adcaff', '#ddedff']
export const backgroundColors = {
  solid: [
    ...colors.slice(0, 6),
    peach,
    ['#000000'],
    ['#ff788e'],
    ['#f6a457'],
    ['#caeb76'],
    ['#3fc3b6'],
    ['#6489e9'],
    ['#a572ce'],
    ['#263650'],
  ],
  gradient: [
    ...colors.slice(6),
    sunset,
    sky,
    ['#ff997c', '#c34487'],
    ['#fff694', '#ffad57'],
    ['#ddffa7', '#56cca1'],
    ['#8ae4f4', '#3b77d3'],
    ['#7373d9', '#d493fa'],
    ['#344a7c', '#fdac94'],
    ['#103c50', '#328980'],
  ],
  radial: vintageColors,
}
export function defaults(model) {
  const basic = {
    scale: 100,
    shadow: 0,
    arms: 'auto',
    layer: 'raised',
    coat: true,
    shape: 'square',
    bgScale: 100,
    pattern: 'grass',
    count: 16,
    vignette: 20,
    angle: 90,
    imageAngle: 0,
    colors: [...colors[0]],
    image: null,
  }
  const each = {
    minimal: {
      type: 'full',
      coatLayer: 'raised',
      angle: 45,
      turnHead: 0,
      turnLA: 0,
      turnRA: 0,
      turnLL: 0,
      turnRL: 0,
    },
    vintage: {
      type: 'full',
      turnHead: 0,
      turnLA: 0,
      turnRA: 0,
      border: 2,
      scale: 90,
      color: '#171727',
      angle: 0,
      colors: [...vintageColors[0]],
    },
    side: {
      type: 'big-head',
      originalModel: false,
      facing: 'right',
      mirror: false,
      texture: true,
      shadow: 10,
      colors: [...colors[7]],
    },
    sprite: {
      scale: 80,
      pose: 'stand',
      facing: 'right',
      shape: 'circle',
      shadow: 100,
      texture: true,
      border: 1,
      ink: '#181826',
      colors: [...peach],
    },
    chibi: {
      scale: 90,
      motion: 'wave',
      still: 'stand',
      speed: 1,
      pixelated: true,
      animate: true,
      border: 1,
      ink: '#38345e',
      floor: true,
      caption: '',
      captionTop: false,
      captionY: 0,
      captionGap: 0,
      waitText: 'Please wait',
      colors: [...sunset],
      angle: 120,
    },
    rig: setView(
      {
        sun: -13,
        elevation: 42,
        light: 46,
        lightColor: '#ffffff',
        floorColor: '#171f43',
        laItemX: 0,
        laItemY: 0,
        laItemZ: 0,
        raItemX: 0,
        raItemY: 0,
        raItemZ: 0,
        raGrip: false,
        laGrip: false,
        laItemScale: 100,
        raItemScale: 100,
        raVisible: true,
        laVisible: true,
        ambient: 67,
        shadows: true,
        voxelLayer: true,
        connectedJoints: true,
        expression: 'none',
        faceX: 0,
        faceY: 0,
        faceScale: 100,
        faceCover: true,
        faceManual: false,
        faceColor: '#ffe1c4',
        browColor: '',
        scleraColor: '',
        pupilColor: '',
        outlineWidth: 0,
        outlineColor: '#ffffff',
        ambientColor: '#ffffff',
        helmet: 'none',
        chestplate: 'none',
        leggings: 'none',
        boots: 'none',
        floor: true,
        raItem: 'none',
        laItem: 'none',
        quality: 1,
        colors: [...sky],
        angle: 120,
      },
      5,
    ),
  }[model]
  const config = { ...basic, ...each }
  config.bgStyle = model === 'vintage' ? 'radial' : config.colors.length === 1 ? 'solid' : 'gradient'
  return config
}
// Keep the same zoom limits in the editor, shared parameters and saved files.
export function backgroundLimit(o) {
  if (!o.image && o.bgStyle === 'radial') return null
  return o.shape === 'circle' || (!o.image && o.bgStyle === 'solid') ? 100 : 200
}
export function backgroundScale(o) {
  const max = backgroundLimit(o)
  return max === null ? 100 : Math.max(25, Math.min(max, o.bgScale))
}
function background(g, model, o, n, phase) {
  if (o.shape === 'clear') return
  g.save()
  const zoom = backgroundScale(o) / 100
  if (zoom !== 1) {
    g.translate(n / 2, n / 2)
    g.scale(zoom, zoom)
    g.translate(-n / 2, -n / 2)
  }
  if (zoom < 1 && o.image) {
    g.beginPath()
    g.rect(0, 0, n, n)
    g.clip()
  }
  const a = ((o.image ? o.imageAngle : o.angle) * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a)
  if (o.image) {
    const { width: w, height: h } = o.image,
      k = (n * (Math.abs(c) + Math.abs(s))) / Math.min(w, h)
    g.translate(n / 2, n / 2)
    g.rotate(a)
    g.drawImage(o.image, (-w * k) / 2, (-h * k) / 2, w * k, h * k)
  } else if (o.bgStyle === 'pattern') {
    g.imageSmoothingEnabled = false
    g.drawImage(patternTile(o.pattern, model === 'chibi' && o.animate ? phase : 0), 0, 0, n, n)
  } else if (o.bgStyle === 'radial') {
    g.drawImage(rays(o), 0, 0, n, n)
  } else if (o.bgStyle === 'solid') {
    g.fillStyle = o.colors[0]
    g.fillRect(0, 0, n, n)
  } else {
    const paint = g.createLinearGradient(
      (n * (1 - c)) / 2,
      (n * (1 - s)) / 2,
      (n * (1 + c)) / 2,
      (n * (1 + s)) / 2,
    )
    paint.addColorStop(0, o.colors[0])
    paint.addColorStop(1, o.colors.at(-1))
    g.fillStyle = paint
    g.fillRect(0, 0, n, n)
  }
  g.restore()
}
// Cache the occupied rows of the whole motion, not a different offset for each frame.
const motionBounds = new WeakMap()
function occupiedRows(parts, o, avatar) {
  const key = [o.animate, o.animate ? o.motion : o.still, o.pixelated, o.floor, o.border].join(':')
  const cached = motionBounds.get(parts)
  if (cached?.key === key) return cached
  const h = avatar.height
  let first = h,
    last = 0
  function include(frame) {
    const w = frame.width
    const pixels = frame.getContext('2d').getImageData(0, 0, w, h).data
    for (let i = 3; i < first * w * 4; i += 4) {
      if (pixels[i] > 8) {
        first = Math.floor(i / (w * 4))
        break
      }
    }
    for (let i = pixels.length - 1; i >= last * w * 4; i -= 4) {
      if (pixels[i] > 8) {
        last = Math.floor(i / (w * 4)) + 1
        break
      }
    }
  }
  if (o.animate) {
    for (const { phase } of framePlan(o)) {
      include(chibi(parts, o, phase))
      if (!first && last === h) break
    }
  } else include(avatar)
  const bounds = { key, top: first < last ? first / h : 0, bottom: first < last ? last / h : 1 }
  motionBounds.set(parts, bounds)
  return bounds
}

function captionLayout(o, n, outputSize, g, str, parts, avatar) {
  const circle = o.shape === 'circle'
  const side = circle ? (n * backgroundScale(o)) / 100 : n
  const edge = (n - side) / 2
  const inset = side * (circle ? 0.16 : 0.045)
  const band = side * 0.13
  const available = side - inset - band - side * 0.025
  const gap = Math.min(((o.captionGap ?? 0) * n) / outputSize, available - side * 0.32)
  const height = available - gap
  const size = Math.max(1, Math.floor(height * Math.min(1, o.scale / 100)))
  const bounds = occupiedRows(parts, o, avatar)
  const fs = side * 0.091
  g.font = fs + 'px Pixel, "Microsoft YaHei", sans-serif'
  g.textBaseline = 'middle'
  const metrics = g.measureText(o.caption || str.replace(/\.+$/, '...'))
  const halfText = (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent + side * 0.014) / 2
  // Move both elements by the same amount, preserving the selected separation.
  const anchor = edge + inset + band / 2
  const start = edge + inset + band + gap
  const outerEdge = start + size * (o.captionTop ? bounds.bottom : 1 - bounds.top)
  const shift = (n - (anchor - halfText + outerEdge)) / 2
  const y = Math.round(o.captionTop ? start + shift : n - start - shift - size)
  return { size, y, textY: o.captionTop ? anchor + shift : n - anchor - shift }
}

// Cache one foreground per live skin, only for the editor. Background and shape
// changes do not need to crop the skin and rasterize its shadows again.
// Files, card art, and server rendering always render from their own input.
const lastLayer = new WeakMap()
function classicLayer(skin, model, options, parts, interactive) {
  const paintLayer = () => legacyScale(legacyAvatar(skin.image, model, options, parts), options)
  if (!interactive) return paintLayer()
  const key = JSON.stringify([
    model,
    options.scale,
    options.shadow,
    options.type,
    options.layer,
    options.coatLayer,
    options.turnHead,
    options.turnRA,
    options.turnLA,
    options.turnRL,
    options.turnLL,
    options.facing,
    options.originalModel,
    options.texture,
    options.mirror,
    options.color,
    options.border,
  ])
  const previous = lastLayer.get(skin)
  if (previous?.key === key && previous.parts === parts) return previous.image
  const image = paintLayer()
  lastLayer.set(skin, { parts, key, image })
  return image
}

export function render(
  skin,
  model,
  o,
  n,
  { transparent = false, phase = 0, quick = false, thumb = false, interactive = false, outputSize = n } = {},
) {
  const out = canvas(n),
    g = out.getContext('2d')
  // Clip the entire composition, including shadows, captions and uploaded backgrounds.
  if (o.shape === 'circle' && !thumb) {
    g.beginPath()
    g.arc(n / 2, n / 2, (n / 2) * (backgroundScale(o) / 100), 0, Math.PI * 2)
    g.clip()
  }
  if (model === 'chibi') phase = snapPhase(o, phase)
  const str = model === 'chibi' ? caption(o, phase) : ''
  const oldLayout = str && o.legacyCaption
  let layout
  const position = str && o.percentCaption ? o.captionY / 100 : 0
  // Fit the original square and the extra caption space in the same output.
  const extra = Math.max(0, -position, position - 1)
  const frame = n / (1 + extra)
  const circle = o.shape === 'circle' ? o.bgScale / 100 : 1
  if (!transparent) background(g, model, o, n, phase)
  const pixel = ['chibi', 'sprite'].includes(model)
  const useParts = model === 'rig' || pixel || (model === 'side' && !o.originalModel)
  const parts = useParts ? skin.parts(o.arms, o.layer, o.coat) : null
  let avatar,
    d = n
  if (model === 'rig') {
    const factor = quick ? 1 : [0.65, 1, 1.65][o.quality]
    avatar = renderRig(parts, o, Math.min(3072, Math.ceil(n * factor)), quick, outputSize)
  } else if (pixel) {
    avatar = model === 'sprite' ? sprite(parts, o) : chibi(parts, o, phase)
    d = Math.round((n * o.scale) / 100)
    if (str && !oldLayout && !o.percentCaption) {
      layout = captionLayout(o, n, outputSize, g, str, parts, avatar)
      d = layout.size
    } else if (oldLayout && o.caption) d = Math.round(d * 0.83)
    else if (extra) d = Math.round(d / (1 + extra))
  } else {
    avatar = classicLayer(skin, model, o, parts, interactive)
  }
  g.imageSmoothingEnabled = !pixel
  g.imageSmoothingQuality = 'high'
  const x = Math.round((n - d) / 2),
    y =
      oldLayout && o.caption
        ? x + (o.captionTop ? 1 : -1) * Math.round(n * 0.074)
        : x + Math.round(((position > 1 ? 1 : -1) * (n - frame) * circle) / 2)
  g.drawImage(avatar, x, layout ? layout.y : y, d, d)
  if (model === 'chibi') {
    if (str) {
      const span = o.shape === 'circle' ? Math.max(0.1, (0.6 * o.bgScale) / 100) : 0.9
      const offset = o.shape === 'circle' ? 0.38 * (o.bgScale / 100) : 0.41
      let textY = n * (0.5 + (o.captionTop ? -offset : offset))
      const fs = n * 0.091 * (o.shape === 'circle' ? o.bgScale / 100 : 1)
      g.font = fs + 'px Pixel, "Microsoft YaHei", sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.lineJoin = 'round'
      g.strokeStyle = '#fff'
      g.fillStyle = o.ink
      g.lineWidth = n * 0.014
      if (layout) {
        const m = g.measureText(str)
        textY = layout.textY + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
        g.lineWidth *= circle
      } else if (!oldLayout) {
        const m = g.measureText(str)
        const padding = g.lineWidth / 2 + 0.5
        // Keep the full line inside the chord of a circular mask.
        const radius = (n * circle) / 2
        const half = Math.min(n * span, m.width) / 2 + padding
        const extent = o.shape === 'circle' ? Math.sqrt(Math.max(0, radius ** 2 - half ** 2)) : radius
        const top = n / 2 - extent + padding + m.actualBoundingBoxAscent
        const bottom = n / 2 + extent - padding - m.actualBoundingBoxDescent
        const fraction = Math.min(1, Math.max(0, position))
        textY = top > bottom ? n / 2 : bottom + fraction * (top - bottom)
      }
      g.strokeText(str, n * 0.5, textY, n * span)
      g.fillText(str, n * 0.5, textY, n * span)
    }
  }
  return out
}
export function paint(target, source) {
  const g = pixelContext(target)
  g.clearRect(0, 0, target.width, target.height)
  g.drawImage(source, 0, 0, target.width, target.height)
}
