import { skinSides } from './review-skin.js'
// One sandbox per moderation list. Static and animated previews use the editor's actual renderer.
// The parent sends only an MC1 payload and its reviewed texture, never a session or user record.
import { readCode } from './share.js'
import { approvedSkin, loadImage, textureUntil } from './source.js'
import { renderPreview } from './art-preview.js'
import { rigAssets } from './rig-assets.js'
import { setItems } from './items.js'
import { setArmor } from './armor.js'

export function reviewThumbnails(origin) {
  const active = new Map()
  const assets = rigAssets(() => ({ loadImage, setItems, setArmor }), null, () => {})
  function stop(id) {
    const node = active.get(id)
    if (!node) return
    active.delete(id)
    node.dispatchEvent(new Event('preview-stop'))
    node.remove()
  }
  function failed(id) {
    if (!active.has(id)) return
    stop(id)
    parent.postMessage({ type: 'mccag:thumbnail', id, error: true }, origin)
  }
  async function paint({ id, code, texture, reference }) {
    if (active.size >= 40 || !Number.isSafeInteger(id) || active.has(id)) return
    const canvas = document.createElement('canvas')
    active.set(id, canvas)
    try {
      if (reference === true) {
        const skin = await approvedSkin(texture)
        if (!active.has(id)) return
        const image = await createImageBitmap(skinSides(skin))
        if (!active.has(id)) return image.close()
        parent.postMessage({ type:'mccag:thumbnail', id, image, until: textureUntil(skin) }, origin, [image])
        stop(id)
        return
      }
      const decoded = readCode(code)
      const { identity, model, options, format } = decoded
      if ((identity && identity.method !== 'mojang') || !texture) throw Error()
      const [skin, ready] = await Promise.all([approvedSkin(texture), model === 'rig' ? assets.prepare(options) : true])
      if (!active.has(id)) return
      if (!ready) throw Error()
      const moving = model === 'chibi' && options.animate && (format === 'GIF' || format === 'APNG')
      let sending = false
      const onFrame = async () => {
        if (sending || !active.has(id)) return
        sending = true
        try {
          const image = await createImageBitmap(canvas)
          if (!active.has(id)) return image.close()
          parent.postMessage({ type: 'mccag:thumbnail', id, image, moving, until: textureUntil(skin) }, origin, [image])
          if (!moving) stop(id)
        } catch {
          failed(id)
        } finally {
          sending = false
        }
      }
      document.body.append(canvas)
      renderPreview(skin, decoded, { length: 192, exact: true, canvas, onFrame })
    } catch {
      failed(id)
    }
  }
  window.addEventListener('message', event => {
    if (event.source !== parent || event.origin !== origin) return
    const msg = event.data
    if (msg?.type === 'mccag:draw') paint(msg)
    if (msg?.type === 'mccag:stop') stop(msg.id)
  })
  parent.postMessage({ type: 'mccag:batch-ready' }, origin)
}
