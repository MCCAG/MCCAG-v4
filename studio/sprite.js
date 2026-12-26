import { canvas, pixelContext, outline, shade } from './skin.js'
export const spritePoses = ['stand', 'reach', 'sit', 'one', 'squat', 'head']
// A half-texel tie can round differently in browser and server canvases.
// Sample the outer face once at its target resolution to align the two sides.
function project(texture, w, h) {
  const { width, height } = texture
  const src = pixelContext(texture).getImageData(0, 0, width, height).data
  const image = canvas(w, h),
    ctx = pixelContext(image),
    dst = ctx.createImageData(w, h)
  const from = new Uint32Array(src.buffer),
    to = new Uint32Array(dst.data.buffer)
  for (let y = 0; y < h; y++) {
    const v = Math.floor(((y + 0.5) * height) / h)
    for (let x = 0; x < w; x++) to[y * w + x] = from[v * width + Math.floor(((x + 0.5) * width) / w)]
  }
  ctx.putImageData(dst, 0, 0)
  return image
}

export function sprite(parts, o) {
  // 40 × 40 pixel grid. Keep the face at two samples per skin pixel.
  const board = canvas(40),
    g = pixelContext(board)
  const left = o.facing === 'left',
    side = left ? 'left' : 'right',
    dir = left ? -1 : 1
  const near = left ? 'la' : 'ra',
    far = left ? 'ra' : 'la',
    nearLeg = left ? 'll' : 'rl',
    farLeg = left ? 'rl' : 'll'
  const { pose } = o,
    feetUp = pose === 'sit',
    down = pose === 'squat',
    alone = pose === 'head'
  const w = parts.arm,
    y = alone ? 12 : down ? 7 : feetUp ? 5 : 4
  const neck = y + 16,
    waist = neck + (down ? 7 : 9),
    shading = o.texture ? (feetUp || alone ? o.shadow / 100 : 1) : 0
  function put(img, x, t, a, b, dark = 0) {
    if (!img || a <= 0 || b <= 0) return
    g.drawImage(shade(img, dark * shading), left ? 40 - x - a : x, t, a, b)
  }
  function tile(id, face, x, t, a, b, dark) {
    put(parts[id][face].flat, x, t, a, b, dark)
  }
  function arm(id, x, raised, front) {
    const thickness = w + 2
    if (!raised) {
      tile(id, side, x, neck - 1, 3, 11, 0.27)
      tile(id, 'front', x + 3, neck - 1, w, 11, front ? 0.1 : 0.21)
      return
    }
    const t = neck + (front ? 0 : -1)
    g.save()
    const start = left ? 40 - x : x
    g.translate(start, t + thickness)
    g.rotate((-dir * Math.PI) / 2)
    // An extended arm points toward the viewer. Its end displays the palm.
    const sleeve = shade(parts[id].front.flat, shading * (front ? 0.06 : 0.13))
    g.drawImage(sleeve, dir === 1 ? 0 : -thickness, 0, thickness, 8)
    g.restore()
    put(parts[id].bottom.flat, x + 7, t, w, thickness, 0)
    g.fillStyle = 'rgba(20,23,43,' + 0.16 * shading + ')'
    g.fillRect(left ? 40 - x - 7 : x, t + thickness - 1, 7, 1)
  }
  if (feetUp) {
    // In this pose the palms and soles face forward. Rotate the side UVs, keeping
    // each wrist and ankle at the end of its own sleeve or trouser leg.
    function horizontal(id, wall, x, t, length, dark) {
      const tex = shade(parts[id][wall].flat, dark * shading)
      g.save()
      g.translate(left ? 40 - x : x, t + (left ? 0 : 6))
      g.rotate((-dir * Math.PI) / 2)
      g.drawImage(tex, 0, 0, 6, length)
      g.restore()
    }
    const x = 6,
      palm = w
    tile('body', side, x + 4, neck, 4, 8, 0.27)
    tile('body', 'front', x + 8, neck, 10, 8)
    horizontal(far, left ? 'right' : 'left', x + 18, neck, 6, 0.28)
    tile(far, 'bottom', x + 24, neck, palm, 6, 0.06)
    horizontal(near, side, x, neck, 8, 0.32)
    tile(near, 'bottom', x + 8, neck, palm, 6, 0.08)
    for (const [id, offset, end] of [
      [nearLeg, 2, 'top'],
      [farLeg, 13, 'bottom'],
    ]) {
      horizontal(id, side, x + offset, neck + 8, 6, 0.27)
      tile(id, end, x + offset + 6, neck + 8, 5, 6, end === 'top' ? 0.05 : 0.12)
    }
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = 'rgba(19,20,40,' + 0.18 * shading + ')'
    g.fillRect(left ? 16 : 14 + palm, neck, 10 - palm, 1)
    g.globalCompositeOperation = 'source-over'
  } else if (!alone) {
    const raised = pose === 'reach' || pose === 'one'
    arm(far, 24, raised, false)
    const legH = down ? 5 : 7
    tile(nearLeg, side, 13, waist - 1, 3, legH + 1, 0.24)
    tile(nearLeg, 'front', 16, waist - 1, 6, legH + 1, 0.09)
    tile(farLeg, 'front', 22, waist - 1, 5, legH + 1, 0.04)
    tile('body', side, 12, neck - 1, 4, waist - neck + 1, 0.22)
    tile('body', 'front', 16, neck - 1, 10, waist - neck + 1, 0.04)
    arm(near, pose === 'reach' ? 9 : 13 - w, pose === 'reach', true)
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = 'rgba(19,20,40,' + 0.11 * shading + ')'
    g.fillRect(0, neck, 40, 1)
    g.globalCompositeOperation = 'source-over'
  }
  const head = parts.head
  const headX = feetUp ? 6 : 9
  put(head[side].base, headX, y, 6, 16, 0.18)
  put(head.front.base, headX + 6, y, 16, 16)
  if (head.front.outer) {
    // Give the projected hat one extra column on each side of the front face.
    const lift = head[side].alignTop ? 0 : 1
    if (alone || feetUp) {
      put(project(head[side].outer, 6, 16 + lift), headX - 1, y - lift, 6, 16 + lift, 0.16)
      put(project(head.front.outer, 18, 16 + lift), headX + 5, y - lift, 18, 16 + lift)
    } else {
      put(head[side].outer, headX - 1, y - lift, 7, 16 + lift, 0.16)
      put(head.front.outer, headX + 6, y - lift, 17, 16 + lift)
    }
  }
  // All poses share the 40 px grid. Cropping to the silhouette changes the scale
  // whenever a pose, outer layer or outline width changes.
  if (feetUp || alone) return outline(board, o.border, o.ink)
  return outline(board, o.border, o.ink, 0.22 * (o.shadow / 100))
}
