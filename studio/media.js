// Only the latest request for a frame may finish or retry after a breakpoint change.
const pending = new WeakMap()
export function loadArt(img, url, fallback, retry = false) {
  pending.get(img)?.()
  const frame = img.parentElement
  frame.classList.remove('art-ready', 'art-missing')
  frame.setAttribute('aria-busy', 'true')
  let timer
  function cancel() {
    clearTimeout(timer)
    img.onload = img.onerror = null
    pending.delete(img)
  }
  function finish(ok) {
    if (pending.get(img) !== cancel) return
    cancel()
    if (!ok && retry) {
      retry = false
      pending.set(img, cancel)
      // WebKit can reuse a failed request when assigning the same src twice.
      img.removeAttribute('src')
      timer = setTimeout(start, 600)
      return
    }
    frame.removeAttribute('aria-busy')
    frame.classList.add(ok ? 'art-ready' : 'art-missing')
    if (!ok) fallback?.()
  }
  function start() {
    pending.set(img, cancel)
    timer = setTimeout(() => finish(img.complete && img.naturalWidth > 0), 8000)
    img.onload = () => finish(img.naturalWidth > 0)
    img.onerror = () => finish(false)
    img.src = url
    // A memory-cache hit may be complete before the load event is delivered.
    if (img.complete && img.naturalWidth > 0) finish(true)
  }
  start()
}
