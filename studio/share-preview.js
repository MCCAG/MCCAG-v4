import { rigAssets } from './rig-assets.js'
// A preview runs only inside the management console. No editor, trackers, storage or URL parameters.
import { publicationPlayer, serviceRoot } from './environment.js'
const admin = new URL(serviceRoot).origin
const status = document.querySelector('p')
async function show(event) {
  if (
    window === parent ||
    event.source !== parent ||
    event.origin !== admin ||
    !['mccag:preview', 'mccag:outfit', 'mccag:batch'].includes(event.data?.type)
  )
    return
  window.removeEventListener('message', show)
  if (event.data.type === 'mccag:batch') {
    const { reviewThumbnails } = await import('./review-thumbnails.js')
    reviewThumbnails(admin)
    return
  }
  document.body.classList.toggle('dark', !!event.data.dark)
  const preset = event.data.type === 'mccag:outfit'
  let result, rendered = false
  status.textContent = '正在解析分享码…'
  try {
    const [{ resolveShare }, { renderPreview }, { readSkin }, { loadImage, lookup, approvedSkin }, { setItems }, { setArmor }] =
      await Promise.all([
        import('./short.js'),
        import('./art-preview.js'),
        import('./skin.js'),
        import('./source.js'),
        import('./items.js'),
        import('./armor.js'),
      ])
    const decoded = await resolveShare(event.data.code)
    const {model, options, identity, format, size} = decoded
    status.textContent = '正在加载皮肤…'
    const assets = rigAssets(
      () => ({ loadImage, setItems, setArmor }),
      null,
      () => {},
    )
    const ready = model === 'rig' ? assets.prepare(options) : true
    let skin,
      label = '示例皮肤 · 分享码不含本地图片'
    if (event.data.texture && !identity && !preset) {
      skin = await approvedSkin(event.data.texture)
      label = 'Minecraft · ' + publicationPlayer
    }
    if (identity && !preset) {
      try {
        if (event.data.texture && identity.method !== 'mojang') throw Error('invalidParams')
        skin = event.data.texture
          ? await approvedSkin(event.data.texture)
          : await lookup(identity.method, identity.name, identity.host)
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
        status.textContent = (reason[error.message] || '查询失败') + '，未能预览该作品。'
        return
      }
    }
    if (!skin) skin = readSkin(await loadImage('Resources/Default.png'))
    if (!(await ready)) throw Error('resource')
    const moving = model === 'chibi' && options.animate && (format === 'GIF' || format === 'APNG')
    const canvas = renderPreview(skin, decoded)
    canvas.setAttribute('aria-label', moving ? '分享码动画预览' : '分享码图片预览')
    const stage = document.createElement('div')
    if (event.data.texture && !preset) {
      const { skinSides } = await import('./review-skin.js')
      const pair = skinSides(skin, 512)
      const column = (image, labels) => {
        const figure = document.createElement('figure')
        const caption = document.createElement('figcaption')
        for (const label of labels) {
          const span = document.createElement('span')
          span.textContent = label
          caption.append(span)
        }
        figure.append(image, caption)
        return figure
      }
      stage.className = 'skin-compare'
      stage.append(column(canvas,['投稿原图']), column(pair,['正面','背面']))
    } else stage.append(canvas)
    document.body.prepend(stage)
    status.textContent = format + ' · ' + size + ' × ' + size
    const note = document.createElement('p')
    if (preset) {
      const { makeCode } = await import('./share.js')
      const code = makeCode({ ...decoded, identity: null })
      result = { code, model, stripped: !!identity }
      label = '使用访客自己的皮肤'
    }
    note.textContent = label
    document.body.append(note)
    rendered = true
  } catch {
    status.textContent = '此分享码无效或资源加载失败'
  } finally {
    parent.postMessage({ type: 'mccag:rendered', rendered, ...(preset ? {preset:result || null} : {}) }, admin)
  }
}
if (window !== parent) {
  window.addEventListener('message', show)
  parent.postMessage({ type: 'mccag:ready' }, admin)
}
