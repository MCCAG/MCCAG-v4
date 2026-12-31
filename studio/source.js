import { readSkin } from './skin.js'
import { textureId, validPlayer } from './skin-profile.js'
import { post } from './requests.js'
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
  if (kind === 'skin') {
    const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer())
    if (signature.join(',') !== '137,80,78,71,13,10,26,10') throw Error('skinSize')
  }
  const src = URL.createObjectURL(file)
  try {
    const image = await loadImage(src)
    if (image.width * image.height > 24000000) throw Error('fileError')
    if (kind === 'skin') return readSkin(image)
    return image
  } finally {
    URL.revokeObjectURL(src)
  }
}
// Distinguish an explicit upstream response from a browser transport failure.
const reasons = {
  blockedSkin: 'skinBlocked',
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
// Concurrent lookups share a request. Never retain a completed player → texture mapping.
const resources = new Map()
function shared(key, load) {
  if (!resources.has(key)) resources.set(key, load().finally(() => resources.delete(key)))
  return resources.get(key)
}
// A browser or proxy hit inherits the original deadline, including time already spent in transit.
function textureDeadline(headers, started) {
  const control = headers.get('Cache-Control') || ''
  if (/\bno-(?:cache|store)\b/i.test(control)) return 0
  const ttl = Math.min(900, Number(control.match(/\bmax-age\s*=\s*"?(\d+)/i)?.[1] ?? 900))
  const date = Date.parse(headers.get('Date')) || started
  const age = Math.max(0, Number(headers.get('Age')) || 0) * 1000
  const until = headers.get('X-MCCAG-Texture-Until')
  const end = Math.min(date + ttl * 1000, until == null ? Infinity : Number(until) * 1000)
  return Math.min(end, started + (end - date) - age)
}
async function fetchResource(url, image = false, hashed = false) {
  if (globalThis.MCCAG_OFFLINE || navigator.onLine === false) throw Error('offlineError')
  const started = Date.now()
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), image ? 16000 : 11500)
  const official =
    /^https:\/\/(?:api\.mojang\.com|sessionserver\.mojang\.com|textures\.minecraft\.net)\//.test(url)
  const upstream = official ? 'minecraftError' : 'siteError'
  try {
    const res = await fetch(proxy + encodeURIComponent(url) + '&result=typed', {
      signal: ctrl.signal,
      credentials: 'omit',
      cache: hashed ? 'default' : 'no-store',
    })
    const cause = res.headers.get('X-MCCAG-Error')
    if (cause) throw Error(reasons[cause] || upstream)
    if ([204, 404, 410].includes(res.status)) throw Error('lookupFailed')
    if (!res.ok) throw Error(res.status === 429 ? 'rateError' : upstream)
    if (image && !res.headers.get('content-type')?.includes('application/json'))
      return { blob: await res.blob(), until: hashed ? textureDeadline(res.headers, started) : 0 }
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
// One decoded image per origin and texture hash, shared by the editor and gallery.
const textureCache = new Map()
const originalPNGs = new WeakMap()
export const originalSkin = skin => originalPNGs.get(skin)?.png
export const textureUntil = skin => originalPNGs.get(skin)?.until || 0
function forgetTexture(url) {
  const entry = textureCache.get(url)
  if (!entry) return
  clearTimeout(entry.timer)
  textureCache.delete(url)
  originalPNGs.delete(entry.skin)
}
async function texture(url, hashed, preserve = false) {
  const hit = textureCache.get(url)
  if (hit?.until > Date.now()) return hit.skin
  if (hit) forgetTexture(url)
  return shared(url, async () => {
    const { blob, until } = await fetchResource(url, true, hashed)
    const png = blob.slice(0, blob.size, 'image/png')
    const skin = await localFile(png, 'skin').catch(() => { throw Error('lookupInvalid') })
    const entry = { skin, until }
    if (preserve) {
      entry.png = png
      originalPNGs.set(skin, entry)
    }
    const remaining = until - Date.now()
    if (remaining > 0) {
      if (textureCache.size >= 24) forgetTexture(textureCache.keys().next().value)
      textureCache.set(url, entry)
      entry.timer = setTimeout(() => forgetTexture(url), remaining)
    }
    return skin
  })
}
// An accepted post always previews the texture checked by the moderator.
export async function approvedSkin(hash) {
  if (typeof hash !== 'string' || !/^[0-9a-f]{32,64}$/i.test(hash)) throw Error('lookupInvalid')
  return texture('https://textures.minecraft.net/texture/' + hash.toLowerCase(), true, true)
}
export function normalizeHost(site) {
  return (site || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '')
    .replace(/:443$/, '')
}
export async function lookup(method, name, site, identity) {
  if (method === 'website') {
    const host = normalizeHost(site)
    if (host.length > 253 || !/^([a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/.test(host))
      throw Error('invalidHost')
    if (!/^[-\w.]{1,48}$/.test(name)) throw Error('missing')
    const root = 'https://' + host
    const url = root + '/csl/' + encodeURIComponent(name) + '.json'
    const profile = await shared(url, () => fetchResource(url))
    const entry = textureId(profile)
    if (!entry) throw Error('lookupFailed')
    return texture(root + '/textures/' + entry, /^[0-9a-f]{32,64}$/i.test(entry))
  }
  if (!validPlayer(name)) throw Error('missing')
  const result = await verifyPlayer(name)
  const skin = await approvedSkin(result.texture)
  if (identity) Object.assign(identity, { name: result.player, uuid: result.uuid })
  return skin
}

// Coalesce concurrent lookups only. Every new user action rechecks restrictions on the server.
const profiles = new Map()
export function verifyPlayer(name) {
  if (globalThis.MCCAG_OFFLINE || navigator.onLine === false) throw Error('offlineError')
  const key = name.toLowerCase().replaceAll('-', '')
  if (!profiles.has(key)) profiles.set(key,
    post('skin', { player: name }, { timeout: 18000, keepalive: false })
      .then(data => {
        if (!/^[a-f0-9]{32}$/.test(data.uuid) || !/^\w{1,16}$/.test(data.player) ||
            !/^[a-f0-9]{32,64}$/.test(data.texture) ||
            (key.length === 32 ? data.uuid !== key : data.player.toLowerCase() !== key)) throw Error('minecraftError')
        return data
      })
      .catch(e => {
        if (navigator.onLine === false) throw Error('offlineError')
        if (e.name === 'AbortError') throw Error('timeoutError')
        if (e.reason === 'blockedSkin' || e.status === 403) throw Error('skinBlocked')
        if (e.status === 404) throw Error('lookupFailed')
        if (e.status === 429) throw Error('rateError')
        if (e instanceof TypeError) throw Error('proxyError')
        throw Error('minecraftError')
      }).finally(() => profiles.delete(key)))
  return profiles.get(key)
}
