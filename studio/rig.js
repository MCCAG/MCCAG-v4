import { withExpression } from './expressions.js'
import { outline } from './outline.js'
import { headwear } from './headwear.js'
import { armorLayers } from './armor.js'
import { partScales } from './rig-options.js'
import { canvas } from './skin.js'
import { itemAnchor, itemMesh, itemTile } from './items.js'

// Screen coordinates: +X right, +Y down, +Z towards the camera. All lengths are in skin pixels.
export const presets = [
  [true, 0, 0],
  [true, 28, -9],
  [true, 40, -28],
  [false, 0, 0],
  [false, 28, -9],
  [false, 34, -18],
  [false, -7, -4],
  [false, 28, -14],
  [false, -32, -11],
  // Six full-body poses, six miniatures and three portraits. Keep the original IDs.
  [false, -23, -6],
  [false, 33, -10],
  [false, -18, -12],
  [false, 13, -6],
  [false, -33, -15],
  [false, 28, -13],
  [false, 8, -6],
  [false, -15, -7],
  [false, 13, -4],
  [false, 26, -16],
  [false, -24, -3],
  [false, 16, -6],
  [false, -24, -8],
  [false, 24, 8],
  [false, -22, -37],
]
export const joints = ['model', 'head', 'body', 'la', 'ra', 'll', 'rl']
export function setView(options, index) {
  const [head, yaw, pitch] = presets[index]
  Object.assign(options, {
    view: index,
    onlyHead: head,
    portrait: false,
    scale: 100,
    dx: 0,
    dy: 0,
    model: [pitch, yaw, 0],
    head: [0, 0, 0],
    body: [0, 0, 0],
    la: [0, 0, 0, 0],
    ra: [0, 0, 0, 0],
    ll: [0, 0, 0, 0],
    rl: [0, 0, 0, 0],
  })
  for (const key of partScales) options[key] = 100
  if (index >= 6 && index <= 8) {
    // Miniatures use only ordinary editable transforms, including the neck and hip pivots.
    Object.assign(options, {
      headScale: 160,
      bodyScale: 48,
      laScale: 49,
      raScale: 49,
      llScale: 38,
      rlScale: 38,
    })
    if (index === 6)
      Object.assign(options, {
        head: [-3, 4, -11],
        body: [0, 0, -5],
        laScale: 69,
        la: [0, 78, -92, 44],
        ra: [4, 0, 10, 26],
        ll: [0, 4, -6, 0],
        rl: [6, -6, 6, 8],
      })
    if (index === 7)
      Object.assign(options, {
        scale: 96,
        headScale: 131,
        bodyScale: 64,
        laScale: 75,
        raScale: 75,
        llScale: 59,
        rlScale: 59,
        head: [85, 0, -9],
        body: [-86, 0, 0],
        la: [134, 4, -2, 43],
        ra: [134, -4, 2, 43],
        ll: [-96, -9, 1, 57],
        rl: [-96, 9, -1, 28],
      })
    if (index === 8)
      Object.assign(options, {
        headScale: 154,
        bodyScale: 60,
        laScale: 59,
        raScale: 59,
        llScale: 55,
        rlScale: 55,
        head: [-6, 13, 4],
        body: [3, 0, 0],
        la: [-4, 4, -7, 25],
        ra: [-4, -4, 7, 25],
        ll: [88, 9, 0, 0],
        rl: [88, -9, 0, 0],
      })
  }
  if (index === 5) {
    // Hips stay grounded, with feet extended and the forearms resting alongside.
    Object.assign(options, {
      body: [4, 0, 0],
      head: [-10, -13, -4],
      la: [-11, 4, -8, 23],
      ra: [-11, -4, 8, 23],
      ll: [88, 7, 0, 0],
      rl: [88, -7, 0, 0],
    })
  }
  if (index >= 9) {
    const pose = extra[index - 9]
    for (const [part, v] of Object.entries(pose)) {
      if (part === 'mini') {
        for (const [i, key] of partScales.entries()) options[key] = v[i]
      } else options[part] = Array.isArray(v) ? v.slice() : v
    }
  }
  return options
}
// The presets are editable joint transformations. No pose bakes in clothing or a face.
const extra = [
  {
    head: [-3, 19, -9],
    body: [2, 0, -3],
    la: [17, 7, -137, 37],
    ra: [-12, 3, 11, 17],
    ll: [4, 4, -6, 3],
    rl: [-16, -7, 6, 51],
  },
  {
    head: [-2, -14, 6],
    body: [-10, 0, -3],
    la: [-45, 4, -15, 32],
    ra: [21, -2, 18, 61],
    ll: [51, 0, -3, 19],
    rl: [-28, 0, 3, 62],
  },
  {
    head: [4, 12, 10],
    body: [-4, 6, 5],
    la: [22, 14, -127, 10],
    ra: [7, -10, 131, 15],
    ll: [9, 9, -23, 58],
    rl: [-12, 0, 15, 74],
  },
  {
    head: [-2, -7, 3],
    body: [-3, 0, 2],
    la: [-15, 0, -7, 24],
    ra: [51, -45, 58, 112],
    ll: [3, 6, -4, 0],
    rl: [-15, -4, 7, 12],
    raScale: 109,
  },
  {
    head: [4, 22, -10],
    body: [-12, 0, 5],
    la: [25, 0, -82, 5],
    ra: [6, 8, 96, 15],
    ll: [-19, 8, -17, 77],
    rl: [13, -5, 7, 9],
  },
  {
    head: [-3, -12, -7],
    body: [-9, -8, -2],
    la: [32, 4, -12, 18],
    ra: [9, 13, 11, 52],
    ll: [88, 18, -8, 86],
    rl: [-4, -8, 4, 86],
  },
  {
    mini: [143, 52, 86, 86, 46, 46],
    head: [-6, 0, 4],
    body: [3, 0, 1],
    la: [106, 62, 24, 61],
    ra: [106, -62, -24, 61],
    ll: [7, 4, -9, 3],
    rl: [4, -4, 9, 5],
  },
  {
    mini: [148, 54, 65, 65, 52, 52],
    head: [-8, 4, 11],
    body: [-4, 0, -7],
    la: [-4, 0, -84, 29],
    ra: [6, 0, 91, 27],
    ll: [25, 0, -23, 9],
    rl: [-27, 0, 19, 59],
    model: [-7, -15, -11],
  },
  {
    mini: [143, 52, 92, 92, 46, 46],
    head: [0, -8, 5],
    body: [3, 0, -4],
    la: [55, 13, -24, 86],
    ra: [55, -13, 24, 86],
    ll: [5, 4, -6, 0],
    rl: [5, -4, 6, 0],
    model: [-4, 13, 1],
  },
  {
    mini: [140, 58, 84, 63, 50, 50],
    head: [-7, -16, -9],
    body: [4, 0, -4],
    la: [0, 85, -96, 42],
    ra: [-18, 0, 11, 30],
    ll: [83, 19, -4, 5],
    rl: [89, -18, 5, 1],
  },
  {
    mini: [136, 62, 57, 57, 57, 57],
    head: [-2, 3, 5],
    body: [-27, 0, 0],
    la: [32, 0, -7, 21],
    ra: [32, 0, 7, 21],
    ll: [-3, 4, -3, 7],
    rl: [-4, -4, 3, 5],
    model: [-3, -24, 1],
  },
  {
    mini: [147, 52, 76, 76, 44, 44],
    head: [1, -4, 6],
    body: [3, 0, 0],
    la: [38, 17, -54, 18],
    ra: [38, -17, 54, 18],
    ll: [19, 8, -10, 15],
    rl: [13, -8, 9, 11],
    model: [-6, 16, -2],
  },
  {
    portrait: true,
    headScale: 113,
    head: [3, 13, -14],
    body: [1, 4, 1],
    la: [62, 32, -19, 86],
    ra: [-7, 5, 8, 16],
  },
  {
    portrait: true,
    headScale: 112,
    head: [9, -13, 7],
    body: [3, 0, -2],
    la: [-3, 8, -10, 15],
    ra: [28, -6, 15, 92],
  },
  {
    portrait: true,
    headScale: 107,
    head: [10, 13, 6],
    body: [-4, 0, -4],
    la: [59, 16, 4, 38],
    ra: [55, 32, 12, 90],
  },
]
const rad = Math.PI / 180
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const diff = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const mul = (a, b) => a.map((x) => x * b)
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x]
function pivot(parent, offset, angles = [0, 0, 0]) {
  const [x, y, z] = angles.map((a) => a * rad)
  const cx = Math.cos(x),
    sx = Math.sin(x),
    cy = Math.cos(y),
    sy = Math.sin(y),
    cz = Math.cos(z),
    sz = Math.sin(z)
  return ([a, b, c]) => {
    const v = b * cx - c * sx,
      w = b * sx + c * cx,
      u = a * cy + w * sy
    return parent(add([u * cz - v * sz, u * sz + v * cz, w * cy - a * sy], offset))
  }
}
const cache = new WeakMap()
function sample(c) {
  if (cache.has(c)) return cache.get(c)
  const { width: w, height: h } = c
  const pixels = { w, h, data: c.getContext('2d').getImageData(0, 0, w, h).data }
  cache.set(c, pixels)
  return pixels
}
// A transparent cutout needs walls on both its outer silhouette and its inner holes.
// Cache the exposed texel edges, not transformed positions, so they follow every joint.
const contours = new WeakMap()
function voxelEdges(texture, uv) {
  let pieces = contours.get(texture)
  if (!pieces) {
    pieces = new Map()
    contours.set(texture, pieces)
  }
  const key = uv.join(',')
  if (pieces.has(key)) return pieces.get(key)
  const img = sample(texture)
  const width = img.w,
    height = Math.round(img.h * uv[3]),
    start = Math.round(uv[1] * img.h)
  // Keep the original-resolution face texture. Limit only the contour density on HD skins.
  const step = Math.max(1, Math.ceil(Math.max(width, height) / 40))
  const w = Math.ceil(width / step),
    h = Math.ceil(height / step),
    edges = []
  const occupied = (x, y) =>
    x >= 0 &&
    x < w &&
    y >= 0 &&
    y < h &&
    img.data[
      ((start + Math.floor(((y + 0.5) * height) / h)) * width + Math.floor(((x + 0.5) * width) / w)) * 4 + 3
    ] > 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!occupied(x, y)) continue
      const c = [(x + 0.5) / w, uv[1] + (uv[3] * (y + 0.5)) / h, 0, 0]
      if (!occupied(x - 1, y)) edges.push([x / w, y / h, x / w, (y + 1) / h, c])
      if (!occupied(x + 1, y)) edges.push([(x + 1) / w, (y + 1) / h, (x + 1) / w, y / h, c])
      if (!occupied(x, y - 1)) edges.push([(x + 1) / w, y / h, x / w, y / h, c])
      if (!occupied(x, y + 1)) edges.push([x / w, (y + 1) / h, (x + 1) / w, (y + 1) / h, c])
    }
  pieces.set(key, edges)
  return edges
}
// Bend one continuous skin around the elbow/knee. The neutral axis keeps its length.
// A radius larger than the thickest boot prevents the inner edge from folding over.
function curve(degrees, center, equipped) {
  const angle = degrees * rad,
    radius = equipped ? 3.12 : 2.86
  const length = Math.abs(angle) * radius,
    half = length / 2
  const count = Math.max(2, 2 * Math.ceil(Math.abs(degrees) / 30))
  const cuts = [],
    rings = []
  for (let i = 0; i <= count; i++) {
    const a = (angle * i) / count,
      r = Math.sign(angle) * radius
    const s = Math.sin(a),
      c = Math.cos(a)
    cuts.push(center - half + (length * i) / count)
    rings.push([center - half + r * s, r * (1 - c), s, c])
  }
  function point([x, y, z]) {
    if (y <= cuts[0]) return [x, y, z]
    if (y >= cuts[count]) {
      const [dy, dz, s, c] = rings[count],
        d = y - cuts[count]
      return [x, dy + d * c - z * s, dz + d * s + z * c]
    }
    // Use the same facets for the texture, its cutout walls, and the armour.
    const t = ((y - cuts[0]) / length) * count
    const i = Math.min(count - 1, Math.floor(t)),
      f = t - i
    const [a, b, s, c] = rings[i],
      [u, v, p, q] = rings[i + 1]
    return [x, (a - s * z) * (1 - f) + (u - p * z) * f, (b + c * z) * (1 - f) + (v + q * z) * f]
  }
  return { cuts, point, half }
}
function cuboid(surface) {
  surface('front', [-1, -1, 1], [1, -1, 1], [-1, 1, 1])
  surface('right', [-1, -1, -1], [-1, -1, 1], [-1, 1, -1])
  surface('left', [1, -1, 1], [1, -1, -1], [1, 1, 1])
  surface('back', [1, -1, -1], [-1, -1, -1], [1, 1, -1])
  surface('top', [-1, -1, -1], [1, -1, -1], [-1, -1, 1])
  // The chin, palms and soles share the same half-turn, including their outer walls.
  surface('bottom', [1, 1, -1], [-1, 1, -1], [1, 1, 1])
}
function geometry(parts, o) {
  if (o.expression && o.expression !== 'none') {
    const front = parts.head.front
    parts = { ...parts, head: { ...parts.head, front: withExpression(front, o) } }
  }
  const surfaces = []
  function plane(p, u, v, texture, uv = [0, 0, 1, 1], outer = false) {
    const U = diff(u, p),
      V = diff(v, p)
    let n = cross(U, V)
    n = mul(n, 1 / Math.hypot(...n))
    const img = sample(texture)
    const face = { p, U, V, n, img, uv, outer }
    surfaces.push(face)
    return face
  }
  // Front and back strips are rectangles. The two sides of a bent strip are
  // trapezoids: split them along a shared diagonal with matching UVs on both halves.
  function quad(p, u, v, w, tex, uv, outer) {
    const face = plane(p, u, v, tex, uv, outer)
    // At cube corners a cutout wall can be coplanar with a neighbouring textured face.
    if (!uv[2]) face.wall = true
    if (w && w.some((x, i) => Math.abs(x - u[i] - v[i] + p[i]) > 1e-8)) {
      face.tri = 1
      const [x, y, du, dv] = uv
      const opposite = plane(w, v, u, tex, [x + du, y + dv, -du, -dv], outer)
      opposite.tri = -1
      if (!du) opposite.wall = true
    }
  }
  function box(t, center, size, skin, section = 0, bend = null) {
    const layers = [{ inflate: 0 }]
    if (parts[skin].front.outer) {
      const voxel = o.voxelLayer
      layers.push({
        inflate: skin === 'head' ? (voxel ? 0.75 : 0.5) : voxel ? 0.48 : 0.24,
        voxel,
      })
    }
    layers.push(...armorLayers(skin, o).filter(Boolean))
    for (const { faces, inflate, voxel } of layers) {
      const outer = inflate > 0
      const [a, b, d] = size.map((v) => v / 2 + inflate)
      const at = ([x, y, z]) => add(center, [x * a, y * b, z * d])
      const world = bend ? (p) => t(bend.point(p)) : t
      function surface(id, start, right, down) {
        const tex = faces ? faces[id] : parts[skin][id][outer ? 'outer' : 'base']
        const vertical = id !== 'top' && id !== 'bottom'
        if (faces && ((section === 1 && id === 'bottom') || (section === 2 && id === 'top'))) return
        const uv = section && vertical ? [0, section === 1 ? 0 : 0.5, 1, 0.5] : [0, 0, 1, 1]
        const p = at(start),
          U = diff(at(right), p),
          V = diff(at(down), p)
        const loc = (x, y) => add(p, add(mul(U, x), mul(V, y)))
        const cuts = bend && vertical ? bend.cuts.map((y) => (y - p[1]) / V[1]) : []
        const limits = [0, ...cuts, 1]
        for (let i = 1; i < limits.length; i++) {
          const y = limits[i - 1],
            h = limits[i]
          const tile = [0, uv[1] + y * uv[3], 1, (h - y) * uv[3]]
          quad(
            world(loc(0, y)),
            world(loc(1, y)),
            world(loc(0, h)),
            bend && world(loc(1, h)),
            tex,
            tile,
            outer,
          )
        }
        if (!voxel && !faces) return
        const n = cross(U, V)
        const inward = mul(n, -inflate / Math.hypot(...n))
        for (const [x1, y1, x2, y2, color] of voxelEdges(tex, uv)) {
          const between = cuts.filter((y) => (y - y1) * (y - y2) < -1e-12)
          if (y1 > y2) between.reverse()
          let from = loc(x1, y1)
          for (const y of [...between, y2]) {
            const to = loc(x2, y)
            quad(
              world(from),
              world(to),
              world(add(from, inward)),
              bend && world(add(to, inward)),
              tex,
              color,
              false,
            )
            from = to
          }
        }
      }
      cuboid(surface)
    }
  }
  const [pitch, yaw, roll] = o.model
  const camera = pivot((v) => v, [0, 0, 0], [pitch, 0, roll])
  const root = pivot(camera, [0, 0, 0], [0, yaw, 0])
  const ratio = (id) => (o[id + 'Scale'] ?? 100) / 100
  const scaled = (parent, scale) => (scale === 1 ? parent : (p) => parent(mul(p, scale)))
  const body = ratio('body')
  const torso = pivot(root, [0, 4, 0], o.body)
  const head = pivot(torso, [0, -12 * body, 0], o.head)
  const helmet = scaled(head, ratio('head'))
  box(helmet, [0, -4, 0], [8, 8, 8], 'head')
  for (const { texture, offset, angles, size } of headwear(o.helmet)) {
    const local = pivot(helmet, offset, angles)
    const point = (xyz) => local(xyz.map((value, i) => (value * size[i]) / 2))
    cuboid((_, start, right, down) => plane(point(start), point(right), point(down), texture))
  }
  if (o.onlyHead) return { surfaces }
  // Frame the headwear and torso before adding limbs. Changing a held item should
  // not move a face around in a portrait or cause the camera to follow the feet.
  const portrait = o.portrait && portraitFrame(bounds(surfaces), torso([0, -3 * body, 0]), body)
  box(scaled(torso, body), [0, -6, 0], [8, 12, 4], 'body')
  for (const id of ['ra', 'la', 'rl', 'll']) {
    const arm = id[1] === 'a',
      side = id[0] === 'l' ? 1 : -1
    const width = arm ? parts.arm : 4,
      joint = o[id],
      scale = ratio(id)
    const origin = arm ? [side * (4 * body + (width * scale) / 2), -10 * body, 0] : [side * 2 * body, 4, 0]
    const upper = scaled(pivot(arm ? torso : root, origin, joint), scale)
    const hinge = arm ? 4 : 6
    const angle = joint[3] * (arm ? 1 : -1)
    const equipped = arm ? o.chestplate !== 'none' : o.leggings !== 'none' || o.boots !== 'none'
    const bend = angle && o.connectedJoints ? curve(angle, hinge, equipped) : null
    const lower = bend
      ? pivot(pivot(upper, bend.point([0, hinge + bend.half, 0]), [angle, 0, 0]), [0, -bend.half, 0])
      : pivot(upper, [0, hinge, 0], [angle, 0, 0])
    if (!angle || bend) box(upper, [0, hinge, 0], [width, 12, 4], id, 0, bend)
    else {
      box(upper, [0, hinge - 3, 0], [width, 6, 4], id, 1)
      box(lower, [0, 3, 0], [width, 6, 4], id, 2)
    }
    if (!arm) continue
    const item = o[id + 'Item'],
      grip = o[id + 'Grip']
    if (!o[id + 'Visible'] || item === 'none') continue
    const img = item === 'custom' ? o[id + 'File'] : itemTile(item)
    if (!img) continue
    const itemScale = o[id + 'ItemScale'] / 100
    const unit = (grip ? 0.32 : 0.44) * itemScale
    // Match the reference's hand, wrist and item rotations, converted to Y-down coordinates.
    const [rx, ry, rz] = grip ? [-1.56, 3.15, 0] : item === 750 ? [0, -1.5, 0.85] : [-3.2, 1.6, 0.65]
    // Anchor the same solid texel at the palm through scale and all three rotations.
    const anchor = itemAnchor(img, grip)
    const palm = pivot(
      lower,
      [side * (grip ? -0.2 : 0), grip ? 4 : 4.4, 2],
      ['X', 'Y', 'Z'].map((axis) => o[id + 'Item' + axis] ?? 0),
    )
    const wrist = pivot(palm, [0, 0, 0], [rx / rad, 0, 0])
    const gripFrame = pivot(wrist, [0, 0, 0], [0, ry / rad, 0])
    const handle = pivot(gripFrame, [0, 0, 0], [0, 0, rz / rad])
    const at = (p) => handle(mul(diff(p, anchor), unit))
    for (const [p, u, v, tex] of itemMesh(img)) plane(at(p), at(u), at(v), img, tex)
  }
  return { surfaces, portrait }
}

function portraitFrame([left, top, right, bottom], [chestX, chestY], body) {
  const mid = (left + right) / 2
  const x = mid * 0.57 + chestX * 0.43
  // Leave space above tall hats and either side of wide ones. Always include
  // some shoulder and chest, even in a steep overhead shot.
  const span = Math.max(
    (chestY - top) / 0.94,
    (right - left + 2 * Math.abs(x - mid)) / 0.91,
    bottom - top + 6 * body,
    18.75 * body,
  )
  return { x, y: top + 0.435 * span, span }
}

function bounds(surfaces) {
  let x1 = Infinity,
    y1 = Infinity,
    x2 = -Infinity,
    y2 = -Infinity
  for (const { p, U, V } of surfaces) {
    x1 = Math.min(x1, p[0] + Math.min(0, U[0]) + Math.min(0, V[0]))
    y1 = Math.min(y1, p[1] + Math.min(0, U[1]) + Math.min(0, V[1]))
    x2 = Math.max(x2, p[0] + Math.max(0, U[0]) + Math.max(0, V[0]))
    y2 = Math.max(y2, p[1] + Math.max(0, U[1]) + Math.max(0, V[1]))
  }
  return [x1, y1, x2, y2]
}
// Map each projected texel through its face's inverse transform, sharing a depth buffer.
// This avoids seams between triangles and works even when WebGL is disabled.
function raster(surfaces, size, camera, light, shadow, soft) {
  const { scale, x0, y0 } = camera
  const depth = new Float32Array(size * size).fill(-Infinity)
  const buffer = light ? new Uint8ClampedArray(size * size * 4) : null
  const projection = !!light
  const ordered = surfaces
    .filter((f) => f.n[2] > 1e-6 || (f.outer && projection && f.n[2] < -1e-6))
    .sort(
      (a, b) => +a.outer - +b.outer || a.p[2] + (a.U[2] + a.V[2]) * 0.5 - (b.p[2] + (b.U[2] + b.V[2]) * 0.5),
    )
  for (const f of ordered) {
    const { p, U, V, n, img, uv } = f
    const [minX, minY, maxX, maxY] = bounds([f])
    const xMin = Math.max(0, Math.floor(minX * scale + x0)),
      xMax = Math.min(size, Math.ceil(maxX * scale + x0))
    const yMin = Math.max(0, Math.floor(minY * scale + y0)),
      yMax = Math.min(size, Math.ceil(maxY * scale + y0))
    const det = U[0] * V[1] - U[1] * V[0]
    if (Math.abs(det) < 1e-7) continue
    const nx = V[1] / det,
      ny = -V[0] / det,
      mx = -U[1] / det,
      my = U[0] / det
    const dir = light ? Math.max(0, dot(n, light.dir)) : 0
    const base = light ? light.ambient + 0.045 * (1 - n[1]) : 0
    const direct = light ? dir * light.brightness : 0
    const step = 1 / scale
    const startX = (0.5 - x0) * step - p[0]
    for (let y = yMin; y < yMax; y++) {
      const ay = (y + 0.5 - y0) * step - p[1]
      for (let x = xMin; x < xMax; x++) {
        const ax = x * step + startX
        const u = ax * nx + ay * ny,
          v = ax * mx + ay * my
        if (u < 0 || v < 0 || u >= 1 || v >= 1) continue
        if (f.tri && (f.tri > 0 ? u + v >= 1 : u + v > 1)) continue
        const z = p[2] + u * U[2] + v * V[2] - (f.wall ? 0.002 : 0),
          k = y * size + x
        if (z < depth[k]) continue
        const i =
          4 *
          (Math.min(img.h - 1, Math.floor((uv[1] + v * uv[3]) * img.h)) * img.w +
            Math.min(img.w - 1, Math.floor((uv[0] + u * uv[2]) * img.w)))
        const alpha = img.data[i + 3]
        if (!alpha) continue
        depth[k] = z
        if (!projection) continue
        let sun = direct
        if (shadow && direct > 0) {
          const { a, b, c, map, res, factor } = shadow,
            px = ax + p[0],
            py = ay + p[1]
          const sx = Math.floor((a[0] * px + a[1] * py + a[2] * z) * factor + res / 2)
          const sy = Math.floor((b[0] * px + b[1] * py + b[2] * z) * factor + res / 2)
          const sz = c[0] * px + c[1] * py + c[2] * z + Math.max(0.11, 1.7 / factor) / Math.max(0.18, dir)
          const m = sy * res + sx
          let hit = map[m] > sz ? 1 : 0
          if (soft)
            hit =
              (hit + (map[m + 1] > sz) + (map[m - 1] > sz) + (map[m - res] > sz) + (map[m + res] > sz)) / 5
          sun *= 1 - hit * 0.84
        }
        const idx = 4 * k,
          a = alpha / 255,
          rest = (buffer[idx + 3] / 255) * (1 - a)
        const sum = a + rest
        for (let channel = 0; channel < 3; channel++)
          buffer[idx + channel] =
            (img.data[i + channel] * a * (base * light.fill[channel] + sun * light.tint[channel]) +
              buffer[idx + channel] * rest) /
            sum
        buffer[idx + 3] = sum * 255
      }
    }
  }
  return buffer || depth
}
export function renderRig(parts, o, size, quick = false, outputSize = size) {
  const { surfaces, portrait } = geometry(parts, o)
  const [l, t, r, b] = bounds(surfaces)
  // Allow room for the stroke and resampling at 64 px. Explicit zoom, pan and
  // cropped portraits stay under the user's control at every output size.
  const room = o.outlineWidth ? 1 - (2 * (o.outlineWidth + 2)) / outputSize : 1
  const fit = o.onlyHead ? Math.min(0.8, room) * ((o.headScale ?? 100) / 100) : Math.min(0.885, room)
  const scale = portrait
    ? (size * o.scale) / 100 / portrait.span
    : (size * fit * o.scale) / 100 / Math.max(r - l, b - t)
  const camera = {
    scale,
    x0: size * (0.5 + o.dx / 100) - scale * (portrait ? portrait.x : (l + r) / 2),
    y0: size * (0.5 + o.dy / 100) - scale * (portrait ? portrait.y : (b + t) / 2),
  }
  const az = o.sun * rad,
    el = o.elevation * rad
  const dir = [Math.sin(az) * Math.cos(el), -Math.sin(el), Math.cos(az) * Math.cos(el)]
  const light = {
    dir,
    fill: (o.ambientColor || '#ffffff')
      .slice(1)
      .match(/../g)
      .map((h) => parseInt(h, 16) / 255),
    tint: o.lightColor
      .slice(1)
      .match(/../g)
      .map((h) => parseInt(h, 16) / 255),
    ambient: o.ambient / 100,
    brightness: o.light / 100,
  }
  let shadow = null
  if (o.shadows) {
    const a = [Math.cos(az), 0, -Math.sin(az)],
      c = dir,
      b = cross(c, a)
    const toLight = (p) => [dot(a, p), dot(b, p), dot(c, p)]
    const faces = surfaces.map((f) => ({
      ...f,
      p: toLight(f.p),
      n: toLight(f.n),
      U: toLight(f.U),
      V: toLight(f.V),
    }))
    const res = quick ? 160 : Math.min(1024, Math.max(400, size)),
      extent = Math.max(29, ...bounds(faces).map((x) => Math.abs(x) + 1)),
      factor = res / (extent * 2)
    const map = raster(faces, res, { scale: factor, x0: res / 2, y0: res / 2 })
    shadow = { a, b, c, map, res, factor }
  }
  const out = canvas(size),
    g = out.getContext('2d'),
    pixels = g.createImageData(size, size)
  pixels.data.set(raster(surfaces, size, camera, light, shadow, !quick))
  // Measure against the exported PNG, independent of preview and supersampling.
  if (o.outlineWidth) outline(pixels.data, size, (size * o.outlineWidth) / outputSize, o.outlineColor)
  g.putImageData(pixels, 0, 0)
  if (o.floor && !o.onlyHead) {
    g.globalCompositeOperation = 'destination-over'
    const y = b * scale + camera.y0 - size * 0.01,
      x = size * (0.5 + o.dx / 100)
    g.translate(x, y)
    g.scale(1, 0.19)
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, size * 0.265)
    gradient.addColorStop(0, o.floorColor + '5e')
    gradient.addColorStop(1, o.floorColor + '00')
    g.fillStyle = gradient
    g.fillRect(-size * 0.27, -size * 0.27, size * 0.54, size * 0.54)
  }
  return out
}
