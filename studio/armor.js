import { canvas } from './skin.js'

// Dark edge, shade, midtone, light, glint. The small plate patterns are drawn locally.
const palette = {
  leather: ['#4c2a25', '#763f2c', '#a45d37', '#c68b53', '#f3c283'],
  chainmail: ['#363744', '#575966', '#91969f', '#c7ced7', '#ebf3ff'],
  iron: ['#505664', '#818895', '#bac3ca', '#e6ecef', '#ffffff'],
  copper: ['#6b352e', '#a04a38', '#d0734f', '#f79b70', '#ffce9b'],
  gold: ['#8b4b0f', '#c57a12', '#ffbc19', '#ffdf49', '#fff9b0'],
  diamond: ['#084958', '#087b89', '#19c7cc', '#4feeee', '#ccfffa'],
  netherite: ['#241f2a', '#3b3341', '#514858', '#726778', '#a596ab'],
  turtle: ['#164034', '#267049', '#47a654', '#80cf69', '#c4ef8c'],
}
const cache = new Map()
const rows = {
  helmet: ['12333321', '23432232', '01111110', '0......0', '1......1', '2......2', '1......1', '0......0'],
  chestplate: [
    '21....12',
    '320..023',
    '23200232',
    '12322321',
    '23322332',
    '34222243',
    '23211232',
    '12222221',
    '12222221',
    '12222221',
    '01111110',
    '........',
  ],
  belt: ['01111110', '11233211', '01111110'],
}
function pixel(kind, mat, face, x, y, w, h) {
  const front = face === 'front',
    side = face === 'left' || face === 'right'
  const edge = Math.min(x, w - 1 - x)
  const top = face === 'top',
    bottom = face === 'bottom'
  let n = edge === 0 ? 1 : x + y === 3 ? 4 : y % 5 === 1 ? 3 : 2
  if (top || bottom) {
    if (bottom && kind !== 'boots' && kind !== 'belt') return
    if (top && (kind === 'boots' || kind === 'belt')) return
    n = bottom ? 1 : edge === 0 || !y || y === h - 1 ? 2 : 3
  } else if (kind === 'helmet') {
    if (front) n = rows.helmet[y][x]
    else if (side) {
      const z = face === 'left' ? x : w - 1 - x
      if (y === 7 && z > 2) return
      if ((y === 6 && z > 2) || y === 7) n = 0
      else if (y === 4 && z === 1) n = 3
    } else if (y === h - 1) n = 0
  } else if (kind === 'chestplate') {
    if (front) n = rows.chestplate[y][x]
    else if (y === 11) return
    else if (y === 10) n = 0
    else if (!side && y === 1) n = 1
  } else if (kind === 'sleeve') {
    if (y > 4 + (side ? 1 : 0)) return
    if (y === 4 + (side ? 1 : 0)) n = 0
    else if (y === 0) n = 3
  } else if (kind === 'belt') {
    if (y < 9) return
    n = front ? rows.belt[y - 9][x] : y === 10 ? 1 : 0
  } else if (kind === 'leggings') {
    if (y > 8) return
    if (y === 8) n = 0
    if (front && (y === 5 || y === 6)) n = edge ? 3 : 1
  } else if (kind === 'boots') {
    if (y < 7) return
    if (y === 7) n = 3
    else if (y === 11) n = 0
    else if (y === 8) n = 1
    else if (front && y === 10) n = edge ? 3 : 2
  }
  if (n === '.') return
  if (mat === 'chainmail' && n > 0) {
    if ((x + y) % 2) return
    n = x % 2 ? 3 : 1
  }
  if (mat === 'turtle' && !front && n > 0) n = (x + (y >> 1) * 2) % 4 === 0 ? 1 : 2 + (y % 2)
  if (mat === 'leather' && front && kind === 'chestplate' && y > 2 && y < 10 && (x === 3 || x === 4))
    n = y % 3 === 0 ? 4 : 1
  return palette[mat][n]
}
function piece(kind, material, width, height, depth, inflate) {
  if (!Object.hasOwn(palette, material)) return null
  const key = kind + ':' + material + ':' + width
  if (cache.has(key)) return cache.get(key)
  const faces = {}
  for (const face of ['front', 'right', 'left', 'back', 'top', 'bottom']) {
    const w = face === 'left' || face === 'right' ? depth : width
    const h = face === 'top' || face === 'bottom' ? depth : height
    const tex = canvas(w, h),
      g = tex.getContext('2d')
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const col = pixel(kind, material, face, x, y, w, h)
        if (!col) continue
        g.fillStyle = col
        g.fillRect(x, y, 1, 1)
      }
    faces[face] = tex
  }
  const shell = { faces, inflate }
  cache.set(key, shell)
  return shell
}
export function armorLayers(id, o, width) {
  if (id === 'head') return [piece('helmet', o.helmet, 8, 8, 8, 1)]
  if (id === 'body')
    return [piece('chestplate', o.chestplate, 8, 12, 4, 0.68), piece('belt', o.leggings, 8, 12, 4, 0.78)]
  if (id[1] === 'a') return [piece('sleeve', o.chestplate, width, 12, 4, 0.75)]
  return [piece('leggings', o.leggings, 4, 12, 4, 0.62), piece('boots', o.boots, 4, 12, 4, 0.78)]
}
