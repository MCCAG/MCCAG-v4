import { playGallery, stopGallery } from './gallery-motion.js'

// Decode one page at a time. Playing a thumbnail never changes the editor or reloads a skin.
export function artwork({ state, sample, offline, t, fault }) {
  const engine = state.engine
  let frame = Promise.resolve()
  const nextFrame = () => new Promise(requestAnimationFrame)
  async function skinFor(identity, texture) {
    if (offline || (!identity && !texture)) return sample
    const { method, name, host } = identity || {}
    // The engine owns texture lifetime. A player name must be resolved again on the next action.
    return (texture ? engine.approvedSkin(texture) : engine.lookup(method, name, host)).catch(() => null)
  }
  async function paint(host, decoded, big = false, cancelled) {
    const { model, options, identity } = decoded
    const alive = () => !cancelled?.() && host.isConnected && !!host.closest('dialog[open]')
    const [ready, skin] = await Promise.all([
      model === 'rig' ? state.prepareRig(options) : true,
      skinFor(identity, decoded.texture),
    ])
    if (!alive()) return
    if (!ready || (!skin && identity)) throw Object.assign(Error('resource'), { reported: !ready })
    // Two network lookups may overlap. Expensive canvas draws never share a frame.
    if (!big) {
      frame = frame.then(nextFrame)
      await frame
      if (!alive()) return
    }
    let animation
    const canvas = engine.renderPreview(skin || sample, decoded, {
      length: big ? 1024 : 256,
      exact: true,
      onAnimation(frames, draw) { animation = { frames, draw } },
    })
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', t('modelNames')[model] + ' · ' + canvas.width + ' × ' + canvas.height)
    host.replaceChildren(canvas)
    host.removeAttribute('aria-busy')
    if (animation) playGallery(host, big, animation)
    if (!skin || (identity && offline)) {
      const fallback = document.createElement('small')
      fallback.textContent = t('gallerySample')
      if (fallback.textContent) host.append(fallback)
    }
  }
  function queue(root, nodes) {
    const jobs = []
    let stopped = false,
      running = 0
    function pump() {
      if (stopped || !root.isConnected) return
      jobs.sort((a, b) => Number(!!nodes.get(a).identity) - Number(!!nodes.get(b).identity))
      while (running < 2 && jobs.length) {
        const job = jobs.shift()
        running++
        paint(job, nodes.get(job), false, () => stopped)
          .catch(e => {
            if (stopped) return
            fault('galleryArt', e)
            job.removeAttribute('aria-busy')
            job.textContent = t('galleryUnavailable')
          })
          .finally(() => {
            running--
            pump()
          })
      }
    }
    let observer
    if (!globalThis.IntersectionObserver) {
      jobs.push(...nodes.keys())
      pump()
    } else {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || stopped) continue
          observer.unobserve(entry.target)
          jobs.push(entry.target)
        }
        pump()
      }, { root, rootMargin: '36px' })
      for (const node of nodes.keys()) observer.observe(node)
    }
    return () => {
      stopped = true
      observer?.disconnect()
      jobs.length = 0
      stopGallery(nodes.keys())
    }
  }
  return { paint, queue, skinFor }
}
