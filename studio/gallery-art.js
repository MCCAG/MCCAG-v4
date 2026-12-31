import { playGallery, stopGallery } from './gallery-motion.js'

// Decode one page at a time. Playing a thumbnail never changes the editor or reloads a skin.
export function artwork({ state, sample, offline, t, fault }) {
  const engine = state.engine
  let frame = Promise.resolve(), recover
  const nextFrame = () => new Promise(requestAnimationFrame)
  async function skinFor(identity, texture) {
    if (offline || (!identity && !texture)) return sample
    const { method, name, host } = identity || {}
    // The engine owns texture lifetime. A player name must be resolved again on the next action.
    return texture ? engine.approvedSkin(texture) : engine.lookup(method, name, host)
  }
  async function paint(host, decoded, big = false, batch) {
    const { model, options, identity } = decoded
    const alive = () => !batch?.cancelled() && host.isConnected && !!host.closest('dialog[open]')
    if (!alive()) return
    const [ready, skin] = await Promise.all([
      model === 'rig' ? state.prepareRig(options, batch?.atlas) : true,
      (batch ? batch.skin() : skinFor(identity, decoded.texture)).catch(error => {
        // Keep the submission form's resource error, but distinguish a temporary
        // transport failure from an explicit rate limit, missing or blocked skin.
        throw Object.assign(Error('resource'), { skinError: error.message })
      }),
    ])
    if (!alive()) return
    if (!ready || (!skin && (identity || decoded.texture))) throw Object.assign(Error('resource'), { reported: !ready })
    // Two network lookups may overlap. Expensive canvas draws never share a frame.
    if (!big) {
      frame = frame.then(() => alive() && nextFrame())
      await frame
      if (!alive()) return
    }
    let animation, canvas
    const render = () => engine.renderPreview(skin || sample, decoded, {
      length: big ? 1024 : 256,
      exact: true,
      onAnimation(frames, draw) { animation = { frames, draw } },
    })
    try {
      canvas = render()
    } catch (error) {
      // A busy mobile canvas can fail independently of the share code or network.
      if (big) throw error
      frame = frame.then(() => alive() && nextFrame())
      await frame
      if (!alive()) return
      canvas = render()
    }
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
    if (big) recover?.(decoded, skin)
  }
  function queue(root, nodes) {
    const jobs = new Map(), running = new Set(), failed = new Map()
    const skinErrors = new Map(), atlases = new Map()
    let stopped = false
    const cancelled = () => stopped || !root.isConnected || !root.closest('dialog[open]')

    // Share one retry per resource. Do not retry explicit refusals, limits or
    // missing records. The engine controls the lifetime of successful textures.
    async function attempt(load) {
      try {
        const value = await load()
        if (value !== false) return value
      } catch (error) {
        if (!['timeoutError', 'proxyError', 'minecraftError', 'siteError', 'network'].includes(error.message)) throw error
      }
      if (cancelled()) return
      await new Promise(resolve => setTimeout(resolve, 300))
      if (!cancelled()) return load()
    }
    function atlas(load) {
      if (!atlases.has(load)) atlases.set(load, attempt(load))
      return atlases.get(load)
    }
    function enqueue(host, skin) {
      const decoded = nodes.get(host)
      const key = decoded.texture || host
      const group = jobs.get(key) || { decoded, hosts: [] }
      group.hosts.push(host)
      if (skin) group.skin = skin
      jobs.set(key, group)
    }
    async function drawGroup({ decoded, hosts, skin }) {
      const hash = decoded.texture
      const previous = hash && skinErrors.get(hash)
      let pending, reported = !!previous
      const batch = {
        cancelled, atlas,
        skin() {
          if (skin) return Promise.resolve(skin)
          if (previous) return Promise.reject(previous)
          return pending ??= attempt(() => skinFor(decoded.identity, hash)).catch(error => {
            if (hash) skinErrors.set(hash, error)
            throw error
          })
        },
      }
      await Promise.all(hosts.map(async host => {
        const row = nodes.get(host)
        try {
          await paint(host, row, false, batch)
        } catch (error) {
          if (cancelled() || !host.isConnected) return
          if (!reported) fault('galleryArt', error)
          reported = true
          failed.set(host, error)
          host.removeAttribute('aria-busy')
          host.textContent = t('retryLoading')
        }
      }))
    }
    function pump() {
      if (cancelled()) return
      // Two distinct skins may load at once. A slow shared skin occupies only
      // one slot, and each pose still gets its own animation and drawing frame.
      for (const [key, group] of jobs) {
        if (running.size >= 2) break
        if (running.has(key)) continue
        jobs.delete(key)
        running.add(key)
        drawGroup(group).finally(() => {
          running.delete(key)
          pump()
        })
      }
    }
    // Opening a detail always bypasses a failed batch. Its successful result
    // also repairs siblings that missed the same approved texture.
    function restore(decoded, skin) {
      if (cancelled()) return
      if (decoded.texture) skinErrors.delete(decoded.texture)
      if (decoded.model === 'rig') atlases.clear()
      for (const [host, error] of failed) {
        const row = nodes.get(host)
        const shared = decoded.texture && decoded.texture === row.texture
        if (row !== decoded && !(shared && (error.skinError || error.reported))) continue
        failed.delete(host)
        host.setAttribute('aria-busy', 'true')
        host.textContent = ''
        enqueue(host, skin)
      }
      pump()
    }
    recover = restore
    let observer
    if (!globalThis.IntersectionObserver) {
      for (const host of nodes.keys()) enqueue(host)
      pump()
    } else {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || stopped) continue
          observer.unobserve(entry.target)
          enqueue(entry.target)
        }
        pump()
      }, { root, rootMargin: '36px' })
      for (const node of nodes.keys()) observer.observe(node)
    }
    return () => {
      stopped = true
      if (recover === restore) recover = null
      observer?.disconnect()
      jobs.clear()
      stopGallery(nodes.keys())
    }
  }
  return { paint, queue, skinFor }
}
