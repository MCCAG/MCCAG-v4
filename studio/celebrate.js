// Keep decoration separate from the exported image and from the success path.
// A manual popover can sit above a modal without changing its clipping or focus.
let clear
export function celebrate(kind, dialog) {
  clear?.()
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate)
    return
  const layer = document.createElement('div')
  layer.className = 'celebration'
  layer.setAttribute('aria-hidden', 'true')
  let timer
  function dispose() {
    clearTimeout(timer)
    dialog?.removeEventListener('close', dispose)
    layer.remove()
    if (clear === dispose) clear = null
  }
  clear = dispose
  try {
    ;(dialog || document.body).append(layer)
    if (dialog) {
      dialog.addEventListener('close', dispose, { once: true })
      if (layer.showPopover) {
        layer.popover = 'manual'
        layer.showPopover()
      } else layer.style.position = 'absolute'
    }
    const w = layer.clientWidth,
      h = layer.clientHeight
    const small = w < 620 || h < 500
    const panelWidth = Math.min(w, dialog?.offsetWidth || w)
    const panelHeight = Math.min(h, dialog?.offsetHeight || h)
    const top = (h - panelHeight) / 2
    const edge = (w - panelWidth) / 2
    const heart = kind === 'share'
    const colors = heart
      ? ['#ff6889', '#ff91ad', '#ff5279']
      : ['#5197ff', '#ff7693', '#ffbf36', '#42cfbd', '#a082ff', '#ff9760']
    const count = heart ? (small ? 6 : 12) : small ? 22 : 46
    const rand = (lo, hi) => lo + Math.random() * (hi - lo)
    const above = edge < 85 && top > 60
    const tight = !above && edge < 85
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i')
      const side = i % 2 ? 1 : -1
      const size = heart ? rand(13, 21) * (tight ? .65 : small ? .8 : 1) : (small ? rand(5,8) : rand(7,12))
      const lane = (Math.floor(i / 2) + .5) / (count / 2)
      let x, y, drift, lift
      if (heart) {
        // Hearts rise into the open space around the dialog, never over Close.
        x = above ? w * (.13 + lane * .34) : tight ? Math.max(8, edge * .56) : edge - rand(14,35)
        y = top + (above ? -rand(10,18) : tight ? 85 + lane * 123 : rand(70,165))
        lift = above ? (y - size) * rand(.48,1) : Math.min(y - size, (small ? 88 : 160) * rand(.57,1.4))
        drift = above ? rand(-9,15) : tight ? rand(-2,2) : Math.min(x - size,190) * lane
      } else {
        // Launch from the two edges INTO the foreground of the dialog.
        x = edge + panelWidth * rand(.01,.09)
        y = top + panelHeight * rand(.32,.44)
        drift = -panelWidth * (.08 + .77 * lane)
        lift = Math.min(y - size, panelHeight * rand(.23,.53))
      }
      const drop = heart ? 0 : panelHeight * rand(.36,.74)
      const spin = rand(-1, 1) * (heart ? 20 : 340)
      if (heart) piece.className = 'pixel-love'
      piece.style.cssText = `left:${side < 0 ? x : w - x}px;top:${y}px;width:${size}px;height:${size * (heart ? 0.89 : i % 3 ? 1.65 : 1)}px;background-color:${colors[i % colors.length]}`
      layer.append(piece)
      // Sample a ballistic arc once. Only opacity and transforms animate afterwards.
      const frames = Array.from({ length: 9 }, (_, j) => {
        const t = j / 8
        const dx = side * (drift * t + (tight ? 2 : heart ? 10 : 16) * Math.sin(t * Math.PI * 2))
        const dy = heart ? -lift * t : -4 * lift * t * (1 - t) + drop * t * t
        const a = heart ? spin * Math.cos(Math.PI * 2 * t) : spin * t
        const scale = heart ? Math.min(1, 0.55 + t * 2) : 1
        return {
          transform: `translate3d(${dx - size / 2}px,${dy - size / 2}px,0) rotate(${a}deg) rotateY(${heart ? 0 : t * 540}deg) scale(${scale})`,
          opacity: Math.min(1, t * 8, (1 - t) * 4),
        }
      })
      piece.animate(frames, {
        duration: (small ? 880 : 1140) * rand(0.82, 1.1),
        delay: (dialog ? 155 : 0) + rand(0, heart ? 230 : 145),
        fill: 'both',
      })
    }
    timer = setTimeout(dispose, small ? 1400 : 1700)
  } catch {
    // Missing top-layer or animation support must never block a download.
    dispose()
  }
}
