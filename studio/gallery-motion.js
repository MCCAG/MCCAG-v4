// One clock for visible works. Keep only the current canvas and the renderer's timeline.
const players = new Map()
let observer, reduced, timer, frame

function pause() {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
}
function forget(host) {
  if (players.delete(host)) observer?.unobserve(host)
}
// Older WebViews lack IntersectionObserver. Read geometry only on layout or scroll changes.
function measure() {
  for (const player of players.values()) {
    if (!player.host.isConnected) continue
    const rect = player.host.getBoundingClientRect()
    const clip = player.host.closest('.gal-scroll,.cm-view,dialog').getBoundingClientRect()
    player.visible = rect.height > 0 && rect.bottom > Math.max(0, clip.top) &&
      rect.top < Math.min(innerHeight, clip.bottom) && rect.right > 0 && rect.left < innerWidth
  }
  schedule()
}
function schedule() {
  if (!reduced) return
  pause()
  const dialogs = document.querySelectorAll('.gallery-dialog[open]')
  const top = dialogs[dialogs.length - 1]
  const now = performance.now()
  let next = Infinity
  for (const [host, player] of players) {
    if (!host.isConnected || !player.dialog?.open) {
      forget(host)
      continue
    }
    // A deliberate detail view can play even when automatic motion in the grid is disabled.
    if (document.hidden || player.dialog !== top || !player.visible || (!player.big && reduced.matches)) {
      player.next = 0
      continue
    }
    player.next ||= now + Math.max(20, player.frames[player.index].delay)
    next = Math.min(next, player.next)
  }
  if (!players.size) {
    observer?.disconnect()
    reduced.removeEventListener?.('change', schedule)
    reduced = observer = null
    document.removeEventListener('visibilitychange', schedule)
    document.removeEventListener('gallery-visibility', schedule)
    document.removeEventListener('scroll', measure, true)
    window.removeEventListener('resize', measure)
    window.removeEventListener('pagehide', pause)
    window.removeEventListener('pageshow', schedule)
  } else if (next < Infinity) {
    const request = () => { frame = requestAnimationFrame(tick) }
    if (next <= now + 8) request()
    else timer = setTimeout(request, next - now - 8)
  }
}
function tick() {
  if (document.hidden) return
  const now = performance.now()
  // Oldest deadline first. Skip missed poses on slow devices instead of replaying a backlog.
  const due = [...players.values()].filter(p => p.next && p.next <= now).sort((a, b) => a.next - b.next)
  for (const p of due) {
    if (now - p.next > 500) p.next = now
    do {
      p.index = (p.index + 1) % p.frames.length
      p.next += Math.max(20, p.frames[p.index].delay)
    } while (p.next <= now)
    try { p.draw(p.frames[p.index].phase) }
    catch { forget(p.host) }
    if (performance.now() - now >= 6) break
  }
  schedule()
}
export function playGallery(host, big, animation) {
  if (!reduced) {
    reduced = matchMedia('(prefers-reduced-motion: reduce)')
    reduced.addEventListener?.('change', schedule)
    document.addEventListener('visibilitychange', schedule)
    document.addEventListener('gallery-visibility', schedule)
    window.addEventListener('pagehide', pause)
    window.addEventListener('pageshow', schedule)
    if (globalThis.IntersectionObserver) {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const player = players.get(entry.target)
          if (player) player.visible = entry.isIntersecting
        }
        schedule()
      })
    } else {
      document.addEventListener('scroll', measure, true)
      window.addEventListener('resize', measure)
    }
  }
  players.set(host, { host, big, ...animation, dialog: host.closest('dialog'), visible: false, index: 0 })
  if (!observer) return measure()
  observer.observe(host)
  schedule()
}
export function stopGallery(hosts) {
  for (const host of hosts) forget(host)
  schedule()
}
