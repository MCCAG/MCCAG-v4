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

// A held sprite is a flat cutout one skin pixel thick, including the edges of
// holes. Merge each solid run into two textured strips so bright and dark
// texels are coplanar and transparent margins never expand the camera bounds.
const meshes = new WeakMap()
export function itemMesh(img) {
  if (meshes.has(img)) return meshes.get(img)
  const { width: w, height: h } = img,
    data = img.getContext('2d').getImageData(0, 0, w, h).data
  const faces = []
  const solid = (x, y) => x >= 0 && x < w && y >= 0 && y < h && data[(y * w + x) * 4 + 3] !== 0
  const point = (x, y, z) => [x - w / 2, y - h / 2, z]
  for (let y = 0; y < h; y++) {
    let start = 0
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue
      const tex = [(x + 0.5) / w, (y + 0.5) / h, 0, 0]
      const wall = (a, b, c, d) => faces.push([point(a, b, 0.5), point(c, d, 0.5), point(a, b, -0.5), tex])
      if (!solid(x, y - 1)) wall(x + 1, y, x, y)
      if (!solid(x, y + 1)) wall(x, y + 1, x + 1, y + 1)
      if (!solid(x - 1, y)) {
        start = x
        wall(x, y, x, y + 1)
      }
      if (solid(x + 1, y)) continue
      const end = x + 1, du = (end - start) / w
      wall(end, y + 1, end, y)
      faces.push(
        [point(start, y, 0.5), point(end, y, 0.5), point(start, y + 1, 0.5), [start / w, y / h, du, 1 / h]],
        [point(end, y, -0.5), point(start, y, -0.5), point(end, y + 1, -0.5), [end / w, y / h, -du, 1 / h]],
      )
    }
  }
  meshes.set(img, faces)
  return faces
}
