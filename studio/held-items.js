import { canvas } from './skin.js'
import { itemMesh, itemTile } from './items.js'
import { tridentId } from './rig-options.js'

// The picker shows #1153's inventory icon. In a hand the three prongs and
// shaft form a 5 × 31 × 1 solid in skin pixels, with the fist near the middle.
let trident
function tridentTexture() {
  if (trident) return trident
  trident = canvas(5, 31)
  const ctx = trident.getContext('2d')
  const colors = ['#407969', '#4d8f7c', '#589d8e', '#65a799', '#94bbb0', '#b2d5cb', '#dee8da']
  const rows = ['  5  ', '5 6 5', '6 6 6', '5 5 5', '42424', ' 020 ']
  for (const shade of '1032223323132332222221032') rows.push('  ' + shade)
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ' ') continue
      ctx.fillStyle = colors[row[x]]
      ctx.fillRect(x, y, 1, 1)
    }
  })
  return trident
}

// The hand frame looks down +Z, with +Y towards the fingertips. The first
// two coordinates of a mesh point are texels, the last is already in skin
// pixels. Scale around the fist, keeping the handle in place when rotated.
const sin55 = Math.sin((55 * Math.PI) / 180)
const cos55 = Math.cos((55 * Math.PI) / 180)
const rods = new Set([750, 954, 955])
const tools = new Set([801, 812, 1139, 1226])
// The second grip leans the tip slightly ahead of the arm. Keep the pivot
// inside the palm so even a long shaft remains seated when the elbow bends.
const sin25 = Math.sin((25 * Math.PI) / 180)
const cos25 = Math.cos((25 * Math.PI) / 180)
function upright(side, x, y, z) {
  const v = (Math.sqrt(3) * y + z) / 2
  return [cos25 * x - side * sin25 * v, side * sin25 * x + cos25 * v, (Math.sqrt(3) * z - y) / 2]
}

// Keep the old sprite size. A few small icons have so much transparent padding
// that no texel reaches the hand. Find the smallest translation into the palm,
// once per icon and grip, before the user's rotation and scaling are applied.
const placements = [new WeakMap(), new WeakMap()]
function inventoryPose(image, alternate) {
  const cache = placements[alternate ? 1 : 0]
  if (cache.has(image)) return cache.get(image)
  const project = alternate
    ? ([x, y, z]) => [-0.32 * x, -0.64 * z, 3.2 - 0.32 * y]
    : ([x, y, z]) => [0.88 * z, -0.44 * (cos55 * x + sin55 * y), 4.16 + 0.44 * (sin55 * x - cos55 * y)]
  let distance = Infinity, across = 0, forward = 0
  const axis = alternate ? 0 : 1
  for (const [start, end, , uv] of itemMesh(image)) {
    if (uv[2] <= 0) continue // Inspect only the front of each solid run.
    for (let x = start[0] + 0.5; x < end[0]; x++) {
      const p = project([x, start[1] + 0.5, 0])
      const a = Math.max(-0.7, Math.min(0.7, p[axis])) - p[axis]
      const b = Math.min(0, -0.1 - p[2])
      const d = a * a + b * b
      if (!d) {
        cache.set(image, project)
        return project
      }
      if (d < distance) {
        distance = d
        across = a
        forward = b
      }
    }
  }
  const corrected = (point) => {
    const p = project(point)
    p[axis] += across
    p[2] += forward
    return p
  }
  cache.set(image, corrected)
  return corrected
}

export function heldItem(id, side, alternate, armWidth = 4) {
  if (id === tridentId) {
    const tilt = side * Math.sqrt(3) / 2
    return {
      image: tridentTexture(),
      origin: [0, 3, 0],
      position: alternate
        ? ([x, y, z]) => upright(side, x, y + 0.5, z)
        : ([x, y, z]) => [0.5 * x - tilt * z, tilt * x + 0.5 * z, -y - 0.5],
    }
  }
  const image = itemTile(id)
  if (!image) return null
  const origin = [0, 4, 0]
  // Inventory sprites are 32 px for a 16-unit model. Generated items lie
  // across the hand. Handheld tools and rods have opposite edge orientations.
  const rod = rods.has(id)
  const tool = (id >= 648 && id <= 678) || tools.has(id) || rod
  if (id === 1128) {
    // Shield beside the outside of the forearm, or across the front.
    return {
      image,
      origin: alternate ? [0, 4, 2.4] : [(armWidth / 2 + 0.4) * side, 4, 0],
      position: alternate
        ? ([x, y, z]) => [0.7 * (x + 2.5), 0.7 * y, z]
        : ([x, y, z]) => [side * z, 0.7 * y, -side * 0.7 * (x + 2.5)],
    }
  }
  if (id === 1157) {
    // Crossbows have their stock on the lower right of the sprite.
    const s = 0.45, k = Math.sqrt(3) / 2
    if (alternate) {
      const a = s * Math.SQRT1_2
      return { image, origin, position: ([x, y, z]) => [a * (x - y), 0.9 * z, 4 - a * (x + y)] }
    }
    return {
      image, origin,
      position: ([x, y, z]) => [
        side * (2 + s * (0.5 * x - k * y)),
        3 - s * (k * x + 0.5 * y),
        2.1 - side * 0.9 * z,
      ],
    }
  }
  if (tool && alternate) {
    const s = (0.85 / 2) * Math.SQRT1_2
    return {
      image, origin,
      position: ([x, y, z]) => upright(side, s * (x + y), s * (y - x) - 6, 0.85 * z),
    }
  }
  if (tool) {
    const sign = rod ? -1 : 1
    return {
      image, origin,
      position: ([x, y, z]) => [
        sign * 0.85 * z,
        (rod ? -2.5 : -0.5) - sign * 0.425 * (cos55 * x + sin55 * y),
        6 + 0.425 * (sin55 * x - cos55 * y),
      ],
    }
  }
  return {
    image,
    origin: alternate ? [-side * 0.2, 4, 2] : [0, 4.4, 2],
    position: inventoryPose(image, alternate),
  }
}
