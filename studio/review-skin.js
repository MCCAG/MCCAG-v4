import { defaults } from './render.js'
import { renderRig, setView } from './rig.js'

// Show the verified skin, including its own outer layer. Ignore all author-supplied
// camera, expression, equipment, lighting, background, and hidden-limb settings.
export function skinSides(skin, size = 192) {
  const pose = setView(defaults('rig'), 3)
  Object.assign(pose, { shadows:false, floor:false, ambient:88, light:18, scale:98 })
  const parts = skin.parts('auto','raised',true)
  const view = document.createElement('canvas')
  view.width = view.height = size
  view.setAttribute('aria-label', '原皮肤 3D 正面和背面全身参考')
  const ctx = view.getContext('2d')
  for (const i of [0,1]) {
    pose.model[1] = i * 180
    const shot = renderRig(parts, pose, size, size <= 192)
    // Only remove the empty side margins of an upright, centered 16 × 32 body.
    ctx.drawImage(shot, size/4, 0, size/2, size, i*size/2, 0, size/2, size)
  }
  return view
}
