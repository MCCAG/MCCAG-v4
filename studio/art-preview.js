import { render } from './render.js'
import { framePlan } from './chibi.js'

// Previews and exports share composition, text placement and the animation timeline.
// Work on a separate canvas. Copying the first render also avoids retaining its clip.
export function renderPreview(skin, decoded, { length = 512, canvas = document.createElement('canvas'), play = true, exact = false, onFrame, onAnimation } = {}) {
  const { model, options, size, phase, format } = decoded
  const moving = model === 'chibi' && options.animate && (format === 'GIF' || format === 'APNG')
  const frames = moving ? framePlan(options) : null
  // The community renders fixed resolutions while outputSize keeps the author's layout.
  const side = exact ? length : Math.min(size || length, length)
  canvas.width = canvas.height = side
  const g = canvas.getContext('2d')
  g.globalCompositeOperation = 'copy'
  const draw = (time) => {
    const source = render(skin, model, options, side, {
      transparent: options.shape === 'clear', phase: time, outputSize: size,
    })
    g.drawImage(source, 0, 0)
    // The copy owns its pixels. Release this temporary buffer between gallery frames.
    source.width = 0
    onFrame?.()
  }
  draw(frames ? frames[0].phase : phase)
  if (!play || !frames || frames.length < 2) return canvas
  // Gallery cards share a clock while keeping the same draw function and export timeline.
  if (onAnimation) {
    onAnimation(frames, draw)
    return canvas
  }

  let timer, index = 0
  const parent = () => canvas.closest('dialog')
  const running = () => canvas.isConnected && !canvas.hidden && parent()?.open !== false
  function schedule() {
    clearTimeout(timer)
    if (!running()) return stop()
    if (!document.hidden) timer = setTimeout(next, Math.max(20, frames[index].delay))
  }
  function next() {
    if (!running()) return stop()
    if (document.hidden) return
    index = (index + 1) % frames.length
    draw(frames[index].phase)
    schedule()
  }
  function stop() {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', schedule)
    window.removeEventListener('pagehide', stop)
    canvas.removeEventListener('preview-stop', stop)
  }
  document.addEventListener('visibilitychange', schedule)
  window.addEventListener('pagehide', stop)
  canvas.addEventListener('preview-stop', stop)
  // The caller attaches the finished canvas before the next microtask.
  queueMicrotask(schedule)
  return canvas
}
