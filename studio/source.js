import { readSkin, canvas } from './skin.js'
import { serviceRoot } from './environment.js'
const proxy = serviceRoot + '?url='
export function loadImage(src, remote = false) {
  return new Promise((resolve, reject) => {
    const im = new Image()
    if (remote) im.crossOrigin = 'anonymous'
    const timer = setTimeout(() => {
      im.src = ''
      reject(Error('network'))
    }, 15000)
    im.onload = () => {
      clearTimeout(timer)
      resolve(im)
    }
    im.onerror = () => {
      clearTimeout(timer)
      reject(Error(remote ? 'network' : 'fileError'))
    }
    im.src = src
  })
}
export async function localFile(file, kind) {
  if (!file || file.size > 10 * 1024 * 1024 || !/^image\/(png|jpeg|webp|gif|bmp)$/i.test(file.type))
    throw Error('fileError')
  if (kind === 'skin' || kind === 'item') {
    const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer())
    if (signature.join(',') !== '137,80,78,71,13,10,26,10') throw Error('skinSize')
  }
  const src = URL.createObjectURL(file)
  try {
    const image = await loadImage(src)
    if (image.width * image.height > 24000000) throw Error('fileError')
    if (kind === 'skin') return readSkin(image)
    if (kind === 'item') {
      const ratio = Math.min(1, 32 / Math.max(image.width, image.height))
      const c = canvas(
        Math.max(1, Math.round(image.width * ratio)),
        Math.max(1, Math.round(image.height * ratio)),
      )
      c.getContext('2d').drawImage(image, 0, 0, c.width, c.height)
      return c
    }
    return image
  } finally {
    URL.revokeObjectURL(src)
  }
}
async function json(url) {
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 9500)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw Error('network')
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}
export async function lookup(method, name, site, shared = false) {
  if (!name || !/^[-\w.]{1,48}$/.test(name)) throw Error('missing')
  if (method === 'website') {
    const host = site
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, '')
    if (!/^([a-z\d-]+\.)+[a-z\d-]+(:\d{1,5})?$/i.test(host)) throw Error('missing')
    const root = 'https://' + host
    const path = root + '/csl/' + encodeURIComponent(name) + '.json'
    // A shared code must not trigger direct browser requests to someone else's supplied host.
    const profile = await (shared ? json(proxy + path) : json(proxy + path).catch(() => json(path)))
    const entry = Object.values(profile?.skins || {})[0]
    if (!entry || !/^[-\w.]+$/.test(entry)) throw Error('network')
    const texture = root + '/textures/' + entry
    return readSkin(
      await (shared
        ? loadImage(proxy + texture, true)
        : loadImage(proxy + texture, true).catch(() => loadImage(texture, true))),
    )
  }
  if (!/^\w{1,16}$/.test(name) && !/^[a-f\d]{32}$/i.test(name.replaceAll('-', ''))) throw Error('missing')
  const clean = name.replaceAll('-', '')
  let uuid = clean.length === 32 ? clean : null
  if (!uuid) {
    try {
      const profile = await json(proxy + 'https://api.mojang.com/users/profiles/minecraft/' + name)
      if (/^[a-f\d]{32}$/i.test(profile?.id)) uuid = profile.id
    } catch {
      /* The public endpoint also accepts a player name. */
    }
  }
  return readSkin(await loadImage('https://minotar.net/skin/' + (uuid || name), true))
}
