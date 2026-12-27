import { rigAssets } from './rig-assets.js'
// A preview runs only inside the management console. No editor, trackers, storage or URL parameters.
import { serviceRoot } from './environment.js'
const admin = new URL(serviceRoot).origin
const status = document.querySelector('p')
async function show(event) {
  if (
    window === parent ||
    event.source !== parent ||
    event.origin !== admin ||
    !['mccag:preview', 'mccag:outfit'].includes(event.data?.type)
  )
    return
  window.removeEventListener('message', show)
  document.body.classList.toggle('dark', !!event.data.dark)
  const preset = event.data.type === 'mccag:outfit'
  let result
  status.textContent = '正在解析分享码…'
  try {
    const [{ resolveShare }, { render }, { readSkin }, { loadImage, lookup }, { setItems }, { setArmor }] =
      await Promise.all([
        import('./short.js'),
        import('./render.js'),
        import('./skin.js'),
        import('./source.js'),
        import('./items.js'),
        import('./armor.js'),
      ])
    const decoded = await resolveShare(event.data.code)
    const {model, options, identity, format, size, phase} = decoded
    status.textContent = '正在加载皮肤…'
    const assets = rigAssets(
      () => ({ loadImage, setItems, setArmor }),
      null,
      () => {},
    )
    const ready = model === 'rig' ? assets.prepare(options) : true
    let skin,
      label = '示例皮肤 · 分享码不含本地图片'
    if (identity && !preset) {
      try {
        skin = await lookup(identity.method, identity.name, identity.host, true)
        label = (identity.method === 'website' ? identity.host : 'Minecraft') + ' · ' + identity.name
      } catch (error) {
        const reason = {
          lookupFailed: '皮肤不存在',
          invalidHost: '地址无效',
          siteError: '皮肤站连接失败',
          minecraftError: 'Minecraft 连接失败',
          rateError: '请求频繁',
          offlineError: '本地离线',
          lookupInvalid: '图片格式无效',
        }
        label = (reason[error.message] || '查询失败') + ' · 显示示例皮肤'
      }
    }
    if (!skin) skin = readSkin(await loadImage('Resources/Default.png'))
    if (!(await ready)) throw Error('resource')
    const moving = model === 'chibi' && options.animate && (format === 'GIF' || format === 'APNG')
    const frames = moving ? (await import('./chibi.js')).framePlan(options) : null
    const draw = (phase) =>
      render(skin, model, options, 256, { phase, outputSize: size, transparent: options.shape === 'clear' })
    const canvas = draw(frames ? frames[0].phase : phase)
    canvas.setAttribute('aria-label', moving ? '分享码动画预览' : '分享码图片预览')
    const stage = document.createElement('div')
    stage.append(canvas)
    document.body.prepend(stage)
    status.textContent = format + ' · ' + size + ' × ' + size
    if (frames && frames.length > 1) {
      const ctx = canvas.getContext('2d')
      ctx.globalCompositeOperation = 'copy'
      let index = 0,
        timer
      function schedule() {
        clearTimeout(timer)
        if (!document.hidden) timer = setTimeout(next, Math.max(20, frames[index].delay))
      }
      function next() {
        if (document.hidden) return
        index = (index + 1) % frames.length
        ctx.drawImage(draw(frames[index].phase), 0, 0)
        schedule()
      }
      document.addEventListener('visibilitychange', schedule)
      window.addEventListener('pagehide', () => clearTimeout(timer), { once: true })
      schedule()
    }
    const note = document.createElement('p')
    if (preset) {
      const { makeCode } = await import('./share.js')
      const code = makeCode({ ...decoded, identity: null })
      result = { code, model, stripped: !!identity }
      label = '使用访客自己的皮肤'
    }
    note.textContent = label
    document.body.append(note)
  } catch {
    status.textContent = '此分享码无效或资源加载失败'
  } finally {
    parent.postMessage({ type: 'mccag:rendered', ...(preset ? {preset:result || null} : {}) }, admin)
  }
}
if (window !== parent) {
  window.addEventListener('message', show)
  parent.postMessage({ type: 'mccag:ready' }, admin)
}
