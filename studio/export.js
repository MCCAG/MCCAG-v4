import { GIFEncoder, quantize, applyPalette } from './gifenc.js'
import { render } from './render.js'
import { duration } from './chibi.js'

export function png(frame) {
  return new Promise((resolve, reject) =>
    frame.toBlob((b) => (b ? resolve(b) : reject(Error('failed'))), 'image/png'),
  )
}
export async function gif(skin, o, n, transparent, progress = () => {}) {
  const stream = GIFEncoder(),
    frames = 16
  const delay = Math.max(20, Math.round(duration(o.motion) / frames / o.speed / 10) * 10)
  for (let frame = 0; frame < frames; frame++) {
    const c = render(skin, 'chibi', o, n, { transparent, phase: frame / frames })
    const { data } = c.getContext('2d').getImageData(0, 0, n, n)
    // Keep a dedicated transparent entry. Opaque black pixels must survive color reduction.
    const alpha = transparent || o.shape !== 'square' || o.bgScale < 100 || o.image
    const palette = quantize(data, alpha ? 255 : 256)
    const pixels = applyPalette(data, palette)
    if (alpha) {
      palette.unshift([0, 0, 0])
      for (let j = 0; j < pixels.length; j++) pixels[j] = data[j * 4 + 3] < 84 ? 0 : pixels[j] + 1
    }
    stream.writeFrame(pixels, n, n, {
      palette,
      delay,
      repeat: 0,
      transparent: !!alpha,
      transparentIndex: 0,
      dispose: 2,
    })
    progress((frame + 1) / frames)
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  stream.finish()
  return new Blob([stream.bytes()], { type: 'image/gif' })
}
export function saveFile(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 45000)
}
