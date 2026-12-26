// Hide empty <img> elements from the first paint, including before JavaScript starts.
const pending = new WeakMap()
export function loadArt(img, url, fallback) {
  const frame = img.parentElement
  pending.get(img)?.()
  frame.classList.remove('art-ready', 'art-missing')
  frame.setAttribute('aria-busy', 'true')
  const timer = setTimeout(() => finish(false), 15000)
  const cancel = () => {
    clearTimeout(timer)
    img.onload = img.onerror = null
    pending.delete(img)
  }
  function finish(ok) {
    if (pending.get(img) !== cancel) return
    cancel()
    frame.removeAttribute('aria-busy')
    if (!ok && fallback) return fallback()
    frame.classList.add(ok ? 'art-ready' : 'art-missing')
  }
  pending.set(img, cancel)
  img.onload = async () => {
    try {
      if (img.decode) await img.decode()
    } catch {}
    finish(img.naturalWidth > 0)
  }
  img.onerror = () => finish(false)
  img.src = url
}
