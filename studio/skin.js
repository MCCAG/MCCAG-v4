// Read Minecraft box UVs once. All six faces are kept in their native resolution.
export function canvas(w, h = w) {
  const node = document.createElement('canvas')
  node.width = w
  node.height = h
  return node
}
export function pixelContext(c) {
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = false
  return ctx
}
export function readSkin(image) {
  const { width: w, height: h } = image
  if (w < 64 || w > 1024 || w % 64 || (w !== h && w !== 2 * h)) throw Error('skinSize')
  const hd = w / 64,
    old = w !== h,
    input = canvas(w, h),
    ctx = pixelContext(input)
  ctx.drawImage(image, 0, 0)
  const rgba = ctx.getImageData(0, 0, w, h).data
  function empty(x, y, a, b) {
    for (let j = y * hd; j < (y + b) * hd; j++)
      for (let i = x * hd; i < (x + a) * hd; i++) if (rgba[(j * w + i) * 4 + 3] > 20) return false
    return true
  }
  if (empty(8, 8, 8, 8) && empty(40, 8, 8, 8)) throw Error('skinSize')
  const slim =
    !old && (empty(54, 20, 2, 12) || empty(46, 52, 2, 12) || (empty(50, 16, 2, 4) && empty(42, 48, 2, 4)))
  // In some legacy skins the unused half, including the hat, was filled opaque.
  let opaqueHat = old
  if (old)
    for (let j = 0; j < 16 * hd && opaqueHat; j++)
      for (let i = 32 * hd; i < w; i++)
        if (rgba[4 * (j * w + i) + 3] < 128) {
          opaqueHat = false
          break
        }
  // Classic renderers sample the image directly, bypassing parts(). Normalize the old
  // opaque filler on our private canvas so both render paths see the same empty hat.
  if (opaqueHat) ctx.clearRect(32 * hd, 0, 32 * hd, 16 * hd)
  const cache = new Map()
  function parts(arms = 'auto', layer = 'raised', coat = true) {
    const arm = (arms === 'auto' ? slim : arms === 'slim') ? 3 : 4
    const key = [arm, layer, coat].join(':')
    if (cache.has(key)) return cache.get(key)
    const result = { arm }
    function box(name, addr, over, a, b, d, flip = false) {
      const faces = {}
      const uv = {
        front: [d, d, a, b],
        right: [0, d, d, b],
        left: [a + d, d, d, b],
        back: [a + d + d, d, a, b],
        top: [d, 0, a, d],
        bottom: [a + d, 0, a, d],
      }
      const mode = name === 'head' ? layer : coat ? 'raised' : 'off'
      for (const face of Object.keys(uv)) {
        const [x, y, width, height] = uv[flip ? { right: 'left', left: 'right' }[face] || face : face]
        const W = width * hd,
          H = height * hd
        function region(pos) {
          const c = canvas(W, H),
            g = pixelContext(c)
          if (flip) {
            g.translate(W, 0)
            g.scale(-1, 1)
          }
          if (pos) g.drawImage(input, (x + pos[0]) * hd, (y + pos[1]) * hd, W, H, 0, 0, W, H)
          return c
        }
        const under = region(addr),
          top = region(mode !== 'off' && over)
        const flat = canvas(W, H),
          f = pixelContext(flat)
        f.drawImage(under, 0, 0)
        f.drawImage(top, 0, 0)
        faces[face] = {
          base: mode === 'flat' ? flat : under,
          outer: mode === 'raised' && over ? top : null,
          flat,
        }
      }
      if (name === 'head' && faces.front.outer) {
        // Project the side wall and front from the same top edge if the wall
        // spans most of the crown and the front edge is exposed. Isolated
        // tufts, ears and translucent details retain the raised silhouette.
        function edge(x) {
          let longest = 0, run = 0, any = false
          for (let col = x * hd; col < (x + 8) * hd; col++) {
            let coverage = 0
            for (let row = 8 * hd; row < 9 * hd; row++) {
              const alpha = rgba[(row * w + col) * 4 + 3]
              if (alpha > 20) any = true
              coverage += alpha
            }
            run = coverage >= 128 * hd ? run + 1 : 0
            longest = Math.max(longest, run)
          }
          return { any, broad: longest >= 4 * hd }
        }
        const exposed = !edge(40).any
        faces.right.alignTop = exposed && edge(32).broad
        faces.left.alignTop = exposed && edge(48).broad
      }
      result[name] = faces
    }
    box('head', [0, 0], !opaqueHat && [32, 0], 8, 8, 8)
    box('body', [16, 16], !old && [16, 32], 8, 12, 4)
    box('ra', [40, 16], !old && [40, 32], arm, 12, 4)
    box('la', old ? [40, 16] : [32, 48], !old && [48, 48], arm, 12, 4, old)
    box('rl', [0, 16], !old && [0, 32], 4, 12, 4)
    box('ll', old ? [0, 16] : [16, 48], !old && [0, 48], 4, 12, 4, old)
    if (cache.size >= 4) cache.delete(cache.keys().next().value)
    cache.set(key, result)
    return result
  }
  return { image: opaqueHat ? input : image, old, hd, slim, parts }
}

// Expand only the opaque silhouette, retaining square corners at sprite resolution.
export function outline(source, r, color, drop = 0, round = false) {
  if (!r && !drop) return source
  const { width: w, height: h } = source,
    mask = canvas(w, h),
    m = pixelContext(mask)
  if (r) {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        if (round && x * x + y * y > r * r + r / 2) continue
        m.drawImage(source, x, y)
      }
    m.globalCompositeOperation = 'source-in'
    m.fillStyle = color
    m.fillRect(0, 0, w, h)
    m.globalCompositeOperation = 'source-over'
  }
  m.drawImage(source, 0, 0)
  if (!drop) return mask
  const out = canvas(w, h),
    g = pixelContext(out)
  g.drawImage(mask, 2, 2)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = 'rgba(23,20,44,' + drop + ')'
  g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = 'source-over'
  g.drawImage(mask, 0, 0)
  return out
}
const tones = new WeakMap()
export function shade(src, value) {
  if (!value) return src
  let variants = tones.get(src)
  if (!variants) {
    variants = new Map()
    tones.set(src, variants)
  }
  if (!variants.has(value)) {
    const out = canvas(src.width, src.height),
      g = pixelContext(out)
    g.drawImage(src, 0, 0)
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = 'rgba(12,17,42,' + value + ')'
    g.fillRect(0, 0, out.width, out.height)
    if (variants.size > 12) variants.clear()
    variants.set(value, out)
  }
  return variants.get(value)
}
