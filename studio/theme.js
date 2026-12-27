import { $ } from './dom.js'

// A manual choice lasts until the next local 07:00 / 20:00 boundary or reload.
export function setupTheme() {
  const root = document.documentElement,
    button = $('#theme-switch')
  let period,
    busy = false
  function apply(night) {
    root.dataset.theme = night ? 'night' : 'day'
    button.setAttribute('aria-pressed', String(night))
    document.querySelector('meta[name="theme-color"]').content = night ? '#16253c' : '#ffffff'
  }
  function clock() {
    const now = new Date(),
      h = now.getHours()
    const boundary = new Date(now)
    boundary.setHours(h < 7 ? -4 : h < 20 ? 7 : 20, 0, 0, 0)
    if (period !== +boundary) apply(h < 7 || h >= 20)
    period = +boundary
  }
  clock()
  setInterval(clock, 30000)
  document.addEventListener('visibilitychange', clock)
  button.onclick = async () => {
    if (busy) return
    const next = root.dataset.theme !== 'night'
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return apply(next)
    const box = button.getBoundingClientRect()
    const x = box.left + box.width / 2,
      y = box.top + box.height / 2
    const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))
    const circle = (r) => 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'
    const timing = { duration: 510, easing: 'cubic-bezier(.2,.65,.25,1)' }
    busy = true
    try {
      if (document.startViewTransition) {
        const change = document.startViewTransition(() => apply(next))
        await change.ready
        root.animate(
          { clipPath: [circle(0), circle(radius)] },
          { ...timing, pseudoElement: '::view-transition-new(root)' },
        )
        await change.finished
      } else {
        // Older engines can still show the circular reveal without duplicating the editor.
        const veil = document.createElement('div')
        veil.className = 'theme-veil'
        veil.style.background = next ? '#0e182b' : '#fff'
        document.body.append(veil)
        try {
          await veil.animate({ clipPath: [circle(0), circle(radius)] }, { ...timing, fill: 'forwards' })
            .finished
          apply(next)
          await veil.animate({ opacity: [1, 0] }, { duration: 140 }).finished
        } finally {
          veil.remove()
        }
      }
    } catch {
      apply(next)
    } finally {
      busy = false
    }
  }
}
