import { readSkin, canvas } from './skin.js'
import { serviceRoot } from './environment.js'
const proxy = serviceRoot + '?url='
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image()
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
      reject(Error('fileError'))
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
// Read the status before decoding the PNG. Image.onerror alone cannot tell a
// missing texture from a timeout, a rate limit or a broken file.
async function request(url, image) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), image ? 15000 : 9500)
  try {
    const res = await fetch(url, { signal: ctrl.signal, credentials: 'omit' })
    if ([204, 404, 410].includes(res.status)) throw Error('lookupFailed')
    if (!res.ok) throw Error('lookupOffline')
    if (image) {
      const file = await res.blob()
      if (!file.size) throw Error('lookupFailed')
      return file
    }
    const body = await res.text()
    if (!body.trim()) throw Error('lookupFailed')
    return JSON.parse(body)
  } finally {
    clearTimeout(timer)
  }
}

async function resource(url, image = false, allowDirect = false) {
  try {
    return await request(proxy + encodeURIComponent(url), image)
  } catch (error) {
    // Never turn a definite 404 into a browser CORS error. Only a skin site
    // explicitly typed by the visitor can be retried outside the proxy.
    if (!allowDirect || error.message === 'lookupFailed') throw error
    return request(url, image)
  }
}
async function texture(url, allowDirect = false) {
  const file = await resource(url, true, allowDirect)
  try {
    // Some skin sites serve valid PNG bytes as application/octet-stream.
    return await localFile(file.slice(0, file.size, 'image/png'), 'skin')
  } catch {
    throw Error('lookupInvalid')
  }
}

export async function lookup(method, name, site, shared = false) {
  if (!name || !/^[-\w.]{1,48}$/.test(name)) throw Error('missing')
  if (method === 'website') {
    const host = (site || '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, '')
    if (!/^([a-z\d-]+\.)+[a-z][a-z\d-]+(:\d{1,5})?$/i.test(host)) throw Error('invalidHost')
    const root = 'https://' + host
    const profile = await resource(root + '/csl/' + encodeURIComponent(name) + '.json', false, !shared)
    const entry = Object.values(profile?.skins || {}).find(
      (v) => typeof v === 'string' && /^[-\w.]+$/.test(v),
    )
    if (!entry) throw Error('lookupFailed')
    return texture(root + '/textures/' + entry, !shared)
  }
  if (!/^\w{1,16}$/.test(name) && !/^[a-f\d]{32}$/i.test(name.replaceAll('-', ''))) throw Error('missing')
  let uuid = name.replaceAll('-', '')
  if (uuid.length !== 32) {
    const profile = await resource('https://api.mojang.com/users/profiles/minecraft/' + name)
    if (!/^[a-f\d]{32}$/i.test(profile?.id)) throw Error('lookupFailed')
    uuid = profile.id
  }
  // Image mirrors can return a valid default PNG for a missing player. Verify the profile first.
  const profile = await resource('https://sessionserver.mojang.com/session/minecraft/profile/' + uuid)
  const textures = profile?.properties?.find((p) => p.name === 'textures')?.value
  if (!textures || profile.id?.toLowerCase() !== uuid.toLowerCase()) throw Error('lookupFailed')
  const url = JSON.parse(atob(textures))?.textures?.SKIN?.url
  if (!/^https?:\/\/textures\.minecraft\.net\/texture\/[a-f\d]{32,64}$/i.test(url))
    throw Error('lookupFailed')
  return texture(url.replace(/^http:/i, 'https:'))
}
