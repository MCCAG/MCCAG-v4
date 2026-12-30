// Flood transparent runs from the image edges. Enclosed gaps (e.g. between
// a bent arm and the body) stay transparent, and skin pixels are never repainted.
function exterior(rgba, n) {
  const mask = new Uint8Array(n * n)
  const open = (p) => !mask[p] && !rgba[4 * p + 3]
  const todo = []
  for (let i = 0; i < n; i++) todo.push(i, mask.length - n + i, n * i, n * i + n - 1)
  while (todo.length) {
    const p = todo.pop()
    if (!open(p)) continue
    const start = p - (p % n)
    let left = p, right = p
    while (left > start && open(left - 1)) left--
    while (right + 1 < start + n && open(right + 1)) right++
    mask.fill(255, left, right + 1)
    for (let d = -n; d <= n; d += 2 * n) {
      if (p + d < 0 || p + d >= mask.length) continue
      for (let k = left + d; k <= right + d; k++) {
        if (!open(k)) continue
        todo.push(k)
        while (k < right + d && open(k + 1)) k++
      }
    }
  }
  return mask
}

// Exact Euclidean distance to the silhouette, in raster pixels. Two linear
// passes keep the cost bounded even for a large preview of a 64 px export.
export function outline(rgba, n, radius, color) {
  if (!(radius > 0)) return
  const d = exterior(rgba, n)
  const limit = Math.ceil(radius + 1)
  const rgb = parseInt(color.slice(1), 16)
  // Vertical distance. 255 is farther than the largest supported preview radius.
  for (let p = n; p < d.length; p++) if (d[p]) d[p] = Math.min(d[p], d[p - n] + 1)
  for (let p = d.length - n - 1; p >= 0; p--) if (d[p]) d[p] = Math.min(d[p], d[p + n] + 1)
  const sites = new Int32Array(n), starts = new Float64Array(n)
  for (let row = 0; row < d.length; row += n) {
    // Each column gives a squared distance (x - i)^2 + d[i]^2.
    // Keep just the columns closest to some pixel on this scanline.
    let count = 0
    for (let x = 0; x < n; x++) {
      const dy = d[row + x]
      if (dy >= limit) continue
      let start = 0
      while (count) {
        const i = sites[count - 1]
        start = (x * x + dy * dy - i * i - d[row + i] ** 2) / (2 * (x - i))
        if (start > starts[count - 1]) break
        count--
      }
      starts[count] = count ? start : 0
      sites[count++] = x
    }
    if (!count) continue
    for (let x = 0, site = 0; x < n; x++) {
      if (!d[row + x]) continue
      while (site + 1 < count && starts[site + 1] <= x) site++
      const i = sites[site]
      const dist2 = (x - i) ** 2 + d[row + i] ** 2
      if (dist2 >= limit * limit) continue
      const a = Math.min(1, radius + 1 - Math.sqrt(dist2))
      if (a <= 0) continue
      const k = 4 * (row + x)
      rgba[k] = rgb >> 16
      rgba[k + 1] = (rgb >> 8) & 255
      rgba[k + 2] = rgb & 255
      rgba[k + 3] = Math.round(255 * a)
    }
  }
}
