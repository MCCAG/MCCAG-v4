import { canvas, pixelContext } from './skin.js'

// MCSkins Avatar Maker item order. The local atlas packs the original 32px icons, row by row.
export const firstItem = 639,
  lastItem = 1304,
  pageSize = 40
const tiles = new Map()
let atlas
export function setItems(image) {
  if (image !== atlas) tiles.clear()
  atlas = image
}
export function itemTile(id) {
  if (!atlas || !Number.isInteger(id) || id < firstItem || id > lastItem) return null
  if (!tiles.has(id)) {
    const i = id - firstItem,
      tile = canvas(32)
    pixelContext(tile).drawImage(atlas, (i % 26) * 32, Math.floor(i / 26) * 32, 32, 32, 0, 0, 32, 32)
    if (tiles.size >= 120) tiles.delete(tiles.keys().next().value)
    tiles.set(id, tile)
  }
  return tiles.get(id)
}

// Ignore transparent margins and faint resampling fringes. The two grips use
// different near edges for bulky items, but should hold the same tool handle.
function anchors(data, w, h) {
  let alpha = 0
  for (let i = 3; i < data.length; i += 4) alpha = Math.max(alpha, data[i])
  let left = w,
    right = 0,
    top = h,
    bottom = 0
  const solid = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] <= alpha * 0.5) continue
      solid.push([x + 0.5, y + 0.5])
      left = Math.min(left, x)
      right = Math.max(right, x + 1)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y + 1)
    }
  const width = right - left,
    height = bottom - top
  function nearest(u, v) {
    const tx = left + width * u,
      ty = top + height * v
    let best = Infinity,
      point = [0, 0, 0]
    for (const [x, y] of solid) {
      const distance = (x - tx) ** 2 + (y - ty) ** 2
      if (distance < best) {
        best = distance
        point = [x - w / 2, y - h / 2, 0]
      }
    }
    return point
  }
  let shaft
  if (height > 2 * width) shaft = nearest(0.5, 0.78)
  else if (width > 2 * height) shaft = nearest(0.22, 0.5)
  else if (solid.length < width * height * 0.5) {
    // A mirrored diagonal tool has its handle at the lower right.
    const cx = (left + right) / 2,
      cy = (top + bottom) / 2
    let tilt = 0
    for (const [x, y] of solid) tilt += (x - cx) * (y - cy)
    shaft = nearest(tilt > 0 ? 0.78 : 0.22, 0.78)
  } else return [nearest(0.25, 0.7), nearest(0.5, 0.8)]
  return [shaft, shaft]
}

const meshes = new WeakMap()
export function itemMesh(img) {
  return geometry(img).faces
}
export function itemAnchor(img, alternate) {
  return geometry(img).anchors[alternate ? 1 : 0]
}
// Expose the two faces and only the visible steps between neighbouring voxel heights.
function geometry(img) {
  if (meshes.has(img)) return meshes.get(img)
  const { width: w, height: h } = img,
    data = img.getContext('2d').getImageData(0, 0, w, h).data
  const depths = new Float32Array(w * h)
  for (let i = 0; i < depths.length; i++) {
    const k = i * 4
    if (data[k + 3]) depths[i] = 0.5 + (0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2]) / 510
  }
  const faces = []
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const idx = j * w + i,
        d = depths[idx]
      if (!d) continue
      const x = i - w / 2,
        y = j - h / 2
      const tex = [(i + 0.5) / w, (j + 0.5) / h, 0, 0]
      faces.push(
        [[x, y, d], [x + 1, y, d], [x, y + 1, d], tex],
        [[x + 1, y, -d], [x, y, -d], [x + 1, y + 1, -d], tex],
      )
      function wall(next, ax, ay, bx, by) {
        if (next >= d) return
        const z = next || -d
        faces.push([[ax, ay, d], [bx, by, d], [ax, ay, z], tex])
        if (next) faces.push([[ax, ay, -next], [bx, by, -next], [ax, ay, -d], tex])
      }
      wall(i ? depths[idx - 1] : 0, x, y, x, y + 1)
      wall(i + 1 < w ? depths[idx + 1] : 0, x + 1, y + 1, x + 1, y)
      wall(j ? depths[idx - w] : 0, x + 1, y, x, y)
      wall(j + 1 < h ? depths[idx + w] : 0, x, y + 1, x + 1, y + 1)
    }
  const result = { faces, anchors: anchors(data, w, h) }
  meshes.set(img, result)
  return result
}
