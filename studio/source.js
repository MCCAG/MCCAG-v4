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
// Distinguish an explicit upstream response from a browser transport failure.
const reasons = {
  input: 'missing',
  host: 'invalidHost',
  account: 'lookupFailed',
  minecraft: 'minecraftError',
  site: 'siteError',
  rate: 'rateError',
  offline: 'offlineError',
  format: 'lookupInvalid',
  proxy: 'proxyError',
}
// Repeated previews and double clicks can share one transport. Success and error both release it.
const resources = new Map()
function resource(url, image = false) {
  const key = (image ? 'i:' : 'j:') + url
  if (!resources.has(key))
    resources.set(
      key,
      fetchResource(url, image).finally(() => resources.delete(key)),
    )
  return resources.get(key)
}
async function fetchResource(url, image) {
  if (navigator.onLine === false) throw Error('offlineError')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), image ? 16000 : 11500)
  const official =
    /^https:\/\/(?:api\.mojang\.com|sessionserver\.mojang\.com|textures\.minecraft\.net)\//.test(url)
  const upstream = official ? 'minecraftError' : 'siteError'
  try {
    const res = await fetch(proxy + encodeURIComponent(url) + '&result=typed', {
      signal: ctrl.signal,
      credentials: 'omit',
    })
    const cause = res.headers.get('X-MCCAG-Error')
    if (cause) throw Error(reasons[cause] || upstream)
    if ([204, 404, 410].includes(res.status)) throw Error('lookupFailed')
    if (!res.ok)
      throw Error(reasons[res.headers.get('X-MCCAG-Error')] || (res.status === 429 ? 'rateError' : upstream))
    if (image && !res.headers.get('content-type')?.includes('application/json')) return await res.blob()
    const raw = await res.text()
    if (!raw.trim()) throw Error('lookupFailed')
    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw Error(official ? upstream : 'invalidHost')
    }
    if (parsed?.error && parsed.status >= 400) throw Error(reasons[parsed.error] || upstream)
    if (image) throw Error('lookupInvalid')
    return parsed
  } catch (e) {
    if (navigator.onLine === false) throw Error('offlineError')
    if (e.name === 'AbortError') throw Error('timeoutError')
    if (e instanceof TypeError) throw Error('proxyError')
    throw e
  } finally {
    clearTimeout(timer)
  }
}
async function texture(url) {
  const blob = await resource(url, true)
  try {
    return await localFile(blob.slice(0, blob.size, 'image/png'), 'skin')
  } catch {
    throw Error('lookupInvalid')
  }
}
export function skinHost(site) {
  let host = (site || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '')
    .replace(/:443$/, '')
  if (host.length > 253 || !/^([a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/.test(host))
    throw Error('invalidHost')
  return host
}
export async function lookup(method, name, site, shared = false) {
  if (method === 'website') {
    const host = skinHost(site)
    if (!/^[-\w.]{1,48}$/.test(name)) throw Error('missing')
    const root = 'https://' + host
    const profile = await resource(root + '/csl/' + encodeURIComponent(name) + '.json')
    const skins = Object.values(profile?.skins || {})
    const entry = skins
      .map((v) => (typeof v === 'string' ? v : v?.hash))
      .find((v) => typeof v === 'string' && /^[-\w.]{1,160}$/.test(v))
    if (!entry) throw Error('lookupFailed')
    return texture(root + '/textures/' + entry)
  }
  if (
    !/^\w{1,16}$/.test(name) &&
    !(/^[\da-f-]{32,36}$/i.test(name) && /^[\da-f]{32}$/i.test(name.replaceAll('-', '')))
  )
    throw Error('missing')
  let uuid = name.replaceAll('-', '')
  if (uuid.length !== 32) {
    const result = await resource('https://api.mojang.com/users/profiles/minecraft/' + name)
    if (!/^[a-f\d]{32}$/i.test(result?.id)) throw Error('lookupFailed')
    uuid = result.id
  }
  const profile = await resource('https://sessionserver.mojang.com/session/minecraft/profile/' + uuid)
  const prop = profile?.properties?.find?.((p) => p.name === 'textures')?.value
  if (!prop || profile.id?.toLowerCase() !== uuid.toLowerCase()) throw Error('lookupFailed')
  let url
  try {
    url = JSON.parse(atob(prop))?.textures?.SKIN?.url
  } catch {
    throw Error('minecraftError')
  }
  if (!/^https?:\/\/textures\.minecraft\.net\/texture\/[a-f\d]{32,64}$/i.test(url))
    throw Error('lookupFailed')
  return texture(url.replace(/^http:/i, 'https:'))
}
