import { canvas, pixelContext, outline, shade } from './skin.js'
export const spritePoses = ['stand', 'reach', 'sit', 'one', 'squat', 'head']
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
    sitting = pose === 'sit',
    down = pose === 'squat',
    alone = pose === 'head'
  const w = parts.arm,
    y = alone ? 12 : down ? 7 : sitting ? 6 : 4
  const neck = y + 16,
    waist = neck + (down ? 7 : 9),
    shading = o.texture ? 1 : 0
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
  if (!alone) {
    const raised = pose === 'reach' || pose === 'one'
    arm(far, 24, raised, false)
    if (!sitting) {
      const legH = down ? 5 : 7
      tile(nearLeg, side, 13, waist - 1, 3, legH + 1, 0.24)
      tile(nearLeg, 'front', 16, waist - 1, 6, legH + 1, 0.09)
      tile(farLeg, 'front', 22, waist - 1, 5, legH + 1, 0.04)
    }
    tile('body', side, 12, neck - 1, 4, waist - neck + 1, 0.22)
    tile('body', 'front', 16, neck - 1, 10, waist - neck + 1, 0.04)
    if (sitting) {
      for (const [id, x] of [
        [farLeg, 21],
        [nearLeg, 13],
      ]) {
        tile(id, 'front', x, waist - 2, 8, 4, 0.04)
        tile(id, side, x, waist + 2, 3, 4, 0.23)
        tile(id, 'bottom', x + 3, waist + 2, 6, 4, 0.18)
      }
    }
    arm(near, pose === 'reach' ? 9 : 13 - w, pose === 'reach', true)
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = 'rgba(19,20,40,' + 0.11 * shading + ')'
    g.fillRect(0, neck, 40, 1)
    g.globalCompositeOperation = 'source-over'
  }
  const head = parts.head
  put(head[side].base, 9, y, 6, 16, 0.18)
  put(head.front.base, 15, y, 16, 16)
  if (head.front.outer) {
    // Keep the extra horizontal sample on both walls, even for flush tops.
    const lift = head[side].alignTop ? 0 : 1
    put(head[side].outer, 8, y - lift, 7, 16 + lift, 0.16)
    put(head.front.outer, 15, y - lift, 17, 16 + lift)
  }
  const result = outline(board, o.border, o.ink, 0.22 * (o.shadow / 100))
  if (!alone) return result
  const out = canvas(40),
    ctx = pixelContext(out)
  ctx.drawImage(result, -7, -7, 54, 54)
  return out
}
