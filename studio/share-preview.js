// A preview runs only inside the management console. No editor, trackers, storage or URL parameters.
import { serviceRoot } from './environment.js'
const admin = new URL(serviceRoot).origin
const status = document.querySelector('p')
async function show(event) {
  if (
    window === parent ||
    event.source !== parent ||
    event.origin !== admin ||
    event.data?.type !== 'mccag:preview'
  )
    return
  window.removeEventListener('message', show)
  document.body.classList.toggle('dark', !!event.data.dark)
  status.textContent = '正在解析分享码…'
  try {
    const [{ readCode }, { render }, { readSkin }, { loadImage, lookup }, { setItems }] = await Promise.all([
      import('./share.js'),
      import('./render.js'),
      import('./skin.js'),
      import('./source.js'),
      import('./items.js'),
    ])
    const { model, options, identity, format, size, phase } = readCode(event.data.code)
    status.textContent = '正在加载皮肤…'
    const items = model === 'rig' ? loadImage('Resources/Items.png').catch(() => null) : null
    let skin,
      label = '示例皮肤 · 分享码不含本地图片'
    if (identity) {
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
    const atlas = await items
    if (atlas) setItems(atlas)
    const canvas = render(skin, model, options, 256, { phase, transparent: options.shape === 'clear' })
    canvas.setAttribute('aria-label', '分享码渲染预览')
    document.body.prepend(canvas)
    status.textContent = format + ' · ' + size + ' × ' + size + (format === 'PNG' ? '' : ' · 静帧')
    const note = document.createElement('p')
    note.textContent = label
    document.body.append(note)
  } catch {
    status.textContent = '此分享码无效或资源加载失败'
  }
}
if (window !== parent) {
  window.addEventListener('message', show)
  parent.postMessage({ type: 'mccag:ready' }, admin)
}
