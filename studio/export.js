import { render } from './render.js'
import { framePlan } from './chibi.js'

export function png(frame) {
  return new Promise((resolve, reject) =>
    frame.toBlob((b) => (b ? resolve(b) : reject(Error('failed'))), 'image/png'),
  )
}
export async function gif(skin, o, n, transparent, progress = () => {}) {
  const {GIFEncoder,quantize,applyPalette}=await import('./gifenc.js')
  const stream = GIFEncoder(),
    plan = framePlan(o),
    frames = plan.length
  let elapsed = 0,
    encoded = 0
  for (let frame = 0; frame < frames; frame++) {
    elapsed += plan[frame].delay
    const delay = Math.max(20, Math.round((elapsed - encoded) / 10) * 10)
    encoded += delay
    const c = render(skin, 'chibi', o, n, { transparent, phase: plan[frame].phase })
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
