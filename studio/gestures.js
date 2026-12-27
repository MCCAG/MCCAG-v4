import { $$ } from './dom.js'
import { syncRange } from './editor.js'

export function gestures(c, state, site, refresh) {
  const points = new Map()
  const clamp = (n, l, h) => Math.max(l, Math.min(h, n))
  const wrap = (v) => ((Math.round(v) + 540) % 360) - 180
  const distance = () => {
    const [p, q] = [...points.values()]
    return Math.hypot(p.x - q.x, p.y - q.y)
  }
  function update(o) {
    for (const input of $$('#controls input[type=range]')) {
      const key = input.dataset.key
      if (key.startsWith('axis')) {
        if (state.part === 'model') syncRange(input, o.model[+key.slice(-1)])
      } else if (['scale', 'dx', 'dy'].includes(key)) syncRange(input, o[key])
    }
    refresh(true)
  }
  let rotateAfter = 0
  c.onpointerdown = (e) => {
    if (!state.skin || state.model !== 'rig') return
    if (e.pointerType === 'touch') rotateAfter = points.size ? Infinity : performance.now() + 180
    site.track('y', state.model)
    c.setPointerCapture(e.pointerId)
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  c.onpointermove = (e) => {
    if (state.model !== 'rig' || !points.has(e.pointerId)) return
    const prev = points.get(e.pointerId),
      dx = e.clientX - prev.x,
      dy = e.clientY - prev.y,
      o = state.all.rig
    const dist = points.size > 1 ? distance() : 0
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (dist > 0) o.scale = clamp(Math.round((o.scale * distance()) / dist), 30, 250)
    if (e.shiftKey || e.buttons === 2 || points.size > 1) {
      const k = 100 / c.clientWidth / points.size
      o.dx = clamp(o.dx + dx * k, -70, 70)
      o.dy = clamp(o.dy + dy * k, -70, 70)
    } else {
      if (e.pointerType === 'touch' && performance.now() < rotateAfter) return
      o.model[1] = wrap(o.model[1] + (dx * 180) / c.clientWidth)
      o.model[0] = wrap(o.model[0] - (dy * 180) / c.clientWidth)
    }
    update(o)
  }
  c.onlostpointercapture =
    c.onpointerup =
    c.onpointercancel =
      (e) => {
        if (points.delete(e.pointerId)) refresh()
      }
  c.oncontextmenu = (e) => {
    if (state.model === 'rig') e.preventDefault()
  }
  c.addEventListener(
    'wheel',
    (e) => {
      if (!state.skin || state.model !== 'rig') return
      e.preventDefault()
      const o = state.all.rig
      o.scale = clamp(o.scale - Math.sign(e.deltaY) * 5, 30, 250)
      update(o)
    },
    { passive: false },
  )
}
