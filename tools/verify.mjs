// One offline check for the renderer, static pages and editor workflows.
import './check.mjs'
import './check-pages.mjs'
import './check-gallery-art.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { siteCache } from '../studio/site.js'
import { entryPoint, sourceTag } from '../studio/activity.js'
import { saveSnapshot } from '../studio/downloads.js'
import { textureId, minecraftTexture, validPlayer } from '../studio/skin-profile.js'
import { normalizeHost } from '../studio/source.js'
import { issueCodes, resolveShare } from '../studio/short.js'
import { makeCode } from '../studio/share.js'
import { defaults } from '../studio/render.js'
import { retryable } from '../studio/requests.js'
import { activeAd } from '../studio/ads.js'
import { loadArt } from '../studio/media.js'

// The admin draft uses the current editor DOM and cannot silently start public analytics.
const frame = await readFile(new URL('../content-preview.html', import.meta.url), 'utf8')
const pageHTML = await readFile(new URL('../index.html', import.meta.url), 'utf8')
const ids = html => Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1])
assert.deepEqual(ids(frame), ids(pageHTML))
assert.match(frame, /studio\/content-preview\.js/)
assert.match(frame, /noindex,nofollow/)
assert.doesNotMatch(frame, /googletagmanager|studio\/app\.js/)

// An old desktop retry must not replace an already cached mobile image.
{
  const slot = { start: 20, end: 40 }
  const ads = { default: {}, schedule: [slot] }
  assert.deepEqual(activeAd(ads, 19), { active: ads.default, next: 20 })
  assert.equal(activeAd(ads, 20).active, slot)
  assert.equal(activeAd(ads, 40).active, ads.default)
  const classes = new Set()
  const image = {
    parentElement: {
      classList: { add: c => classes.add(c), remove: (...keys) => keys.forEach(k => classes.delete(k)) },
      setAttribute() {}, removeAttribute() {},
    },
    removeAttribute(key) { delete this[key] },
  }
  const fail = () => assert.fail('Unexpected fallback')
  loadArt(image, 'large', fail, true)
  const lateError = image.onerror
  lateError()
  assert.equal(image.src, undefined)
  image.complete = true
  image.naturalWidth = 889
  loadArt(image, 'small', fail)
  lateError()
  assert.equal(image.src, 'small')
  assert.ok(classes.has('art-ready') && !classes.has('art-missing'))
}

// Damaged entries must not suppress sync. Local defaults fill gaps without masking server edits.
const fallback = JSON.parse(await readFile(new URL('../Resources/Data/SiteFallback.json', import.meta.url)))
const cache = siteCache({
  data: { languages: { zh: {}, en: null }, friends: { items: 'broken' }, about: fallback.about },
  versions: { languages: 'old', friends: 'old', about: 'original' },
})
assert.deepEqual(cache.versions, { about: 'original' })
assert.equal(cache.complete(), false)
assert.equal(cache.merge({ about: { sections: [] } }, { about: 'new' }), true)
assert.equal(cache.merge({ friends: { items: [] } }, { friends: 42 }), false)
assert.deepEqual(cache.content(fallback).about.sections, [])
assert.equal(cache.content(fallback).friends, fallback.friends)
assert.deepEqual(JSON.parse(JSON.stringify(cache)).versions, { about: 'new' })
cache.merge(fallback, Object.fromEntries(Object.keys(fallback).map((key) => [key, 'full'])))
assert.equal(cache.complete(), true)

const page = new URL('https://mccag.cn/ja/?id=redacted#model=rig')
assert.deepEqual(entryPoint(page, 'https://www.example.org/a?q=sensitive#key'), {
  via: 'www.example.org', page: 'ja', target: 'rig',
})
assert.equal(entryPoint(page, '').via, 'unknown')
assert.equal(entryPoint(page, 'https://mccag.cn/guide/').via, 'guide')
assert.equal(entryPoint(page, 'https://mccag.cn/').via, 'internal')
assert.equal(entryPoint(page, '', 'back_forward').via, 'history')
assert.equal(entryPoint(page, 'https://example.org', 'reload').via, 'reload')
assert.equal(entryPoint(page, 'https://127.0.0.1/path').via, 'external')
for (const hash of ['model=private', 'model=upload', 'source=rig', 'source=upload&raw=private'])
  assert.equal(entryPoint(new URL('https://mccag.cn/#' + hash), '').target, '')
assert.equal(entryPoint(new URL('https://mccag.cn/#source=upload'), '').target, 'upload')
assert.deepEqual(['mojang','website','upload','sample'].map(sourceTag), ['m','w','u','e'])
assert.equal(textureId({ skins: { a: '..', b: { hash: 'test-1' } } }), 'test-1')
assert.equal(textureId({ skins: { a: 'folder/name' } }), undefined)
assert.equal(retryable({ status: 400 }), false)
assert.equal(retryable({ status: 502 }), true)

const id = '0123456789abcdef'.repeat(2)
const texture = 'textures.minecraft.net/texture/' + id
const profile = (url) => ({
  id: id.toUpperCase(),
  properties: [{ name: 'textures', value: btoa(JSON.stringify({ textures: { SKIN: { url } } })) }],
})
assert.equal(normalizeHost(' HTTPS://Skin.Example.org:443/// '), 'skin.example.org')
assert.ok(validPlayer('Alex') && validPlayer(id) && !validPlayer('a/b'))
let requests = 0
const skin = await minecraftTexture('Alex', async (url) => {
  requests++
  return url.endsWith('/Alex') ? { id } : profile('http://' + texture)
})
assert.equal(skin, 'https://' + texture)
assert.equal(requests, 2)
assert.equal(await minecraftTexture(id, () => profile('https://example.org/' + texture)), undefined)
assert.equal(await minecraftTexture(id, () => ({ ...profile(skin), id: '0'.repeat(32) })), undefined)

// Duplicate requests share one in-flight transfer. Network failures must preserve the full code.
const originalFetch = globalThis.fetch
const full = makeCode({ model: 'minimal', size: 128, format: 'PNG', options: defaults('minimal') })
try {
  let sent = 0
  globalThis.fetch = async () => {
    sent++
    return Response.json({ codes: ['ABCDEFGH'] })
  }
  assert.deepEqual(await Promise.all([issueCodes([full, full]), issueCodes([full])]),
    [['ABCDEFGH', 'ABCDEFGH'], ['ABCDEFGH']])
  assert.equal((await resolveShare('ABCDEFGH')).model, 'minimal')
  assert.equal(sent, 1)
  globalThis.fetch = async () => new Response(null, { status: 404 })
  await assert.rejects(resolveShare('22223333'), /codeMissing/)
  globalThis.fetch = async () => new Response('<h1>Busy</h1>', { status: 429 })
  await assert.rejects(resolveShare('22223333'), /rateError/)
  // A proxy-generated HTML 429 must not turn into a network error or a mail-code warning.
  globalThis.location = { hostname: 'example.test' }
  globalThis.document = { documentElement: { lang: 'zh' } }
  const { community, errorText } = await import('../studio/community-api.js')
  const rateLimit = e => e.status === 429 && e.message === 'rate' && !retryable(e)
  await assert.rejects(community('inspect'), rateLimit)
  globalThis.fetch = async () => Response.json({ error: 'limited' }, { status: 429 })
  await assert.rejects(community('inspect'), rateLimit)
  await assert.rejects(community('send'), e => e.message === 'limited')
  // A localized quota uses server time even on a device outside China. Disabled
  // notifications stay silent, and an incomplete response cannot leak placeholders.
  const quota = { error: 'firstQuota', limit: 3, retryAt: Date.UTC(2026, 0, 1, 16) / 1000 }
  globalThis.fetch = async () => Response.json(quota, { status: 429 })
  await assert.rejects(community('inspect'), e => {
    assert.equal(e.status, 429)
    assert.equal(e.message, 'firstQuota')
    assert.equal(errorText(() => '', e), '')
    const custom = key => key === 'firstQuota' ? '{limit} / {time}' : key
    assert.match(errorText(custom, e), /^3 \/ .*00:00:00（北京时间）$/)
    document.documentElement.lang = 'en'
    assert.match(errorText(custom, e), /^3 \/ .*00:00:00 \(GMT\+8\)$/)
    assert.equal(errorText(custom, { message: e.message, limit: 3 }), 'rate')
    return true
  })
  globalThis.fetch = async () => new Response(null, { status: 503 })
  await assert.rejects(community('inspect'), e => e.status === 503 && retryable(e))
  globalThis.fetch = async () => { throw Error('offline') }
  await assert.rejects(resolveShare('22223333'), /resolveError/)
  assert.deepEqual(await issueCodes(['uncached']), ['uncached'])
  globalThis.MCCAG_OFFLINE = true
  globalThis.fetch = () => { sent++ }
  assert.deepEqual(await issueCodes([full]), [full])
  assert.equal((await resolveShare(full)).model, 'minimal')
  await assert.rejects(resolveShare('22223333'), /resolveError/)
  assert.equal(sent, 1)
  // The standalone preview must support review and voting without making a request.
  globalThis.MCCAG_OFFLINE = { content: fallback, languages: {} }
  await import('./offline-gallery.js')
  const { request } = globalThis.MCCAG_OFFLINE.gallery
  const [id] = await issueCodes([full])
  assert.match(id, /^[2-9A-HJ-NP-Z]{8}$/)
  assert.equal((await resolveShare(id)).size, 128)
  const list = async (view, avoid = []) =>
    (await request('gallery', { view, page: 1, turn: 0, avoid })).items
  const send = async () => (await request('gallerySubmit', {token:id})).status
  assert.equal((await list('month')).length, 1)
  assert.equal((await request('inspect', { token: id })).reviewFirst, true)
  assert.equal(await send(), 'submitted')
  assert.equal((await list('mine'))[0].token, id)
  assert.equal(await send(), 'pending')
  assert.equal((await list('pending'))[0].token, id)
  for (const view of ['mix','latest','hot']) assert.ok(!(await list(view)).some(r=>r.token===id))
  await assert.rejects(request('galleryLike', {token:id}))
  await request('review', {token:id, decision:'approve'})
  assert.equal((await list('latest'))[0].token, id)
  const first = (await list('mix')).map(row=>row.token)
  assert.equal(new Set(first).size, 6)
  assert.ok((await list('mix',first)).every(row=>!first.includes(row.token)))
  const top = (await list('hot'))[0]
  for (let i=0; i<2; i++)
    assert.equal((await request('galleryLike',{token:top.token})).likes,top.likes+1)
  assert.equal(new Set((await list('hot')).map(row=>row.token)).size,6)
  assert.equal(sent, 1)
} finally {
  delete globalThis.location
  delete globalThis.document
  delete globalThis.MCCAG_OFFLINE
  globalThis.fetch = originalFetch
}

// Simulate moving a joint or switching resolution while the export waits for an item texture.
const snapshot = { model: 'rig', size: 128, format: 'PNG', options: { view: 2, head: [0, 1, 2] } }
let saved
await saveSnapshot({
  snapshot,
  prepareRig: async () => {
    snapshot.options.head[0] = 90
    snapshot.size = 1024
    return true
  },
  prepareShare: (frozen) => (blob, name) => { saved = { frozen, blob, name } },
  engine: {
    render: (_, model, options, size) => ({ model, options, size }),
    png: async (image) => image,
    saveFile() {},
  },
})
assert.equal(saved.name, 'MCCAG-rig-view3.png')
assert.equal(saved.blob.size, 128)
assert.equal(saved.blob.options.head[0], 0)
assert.deepEqual(saved.blob.options, saved.frozen.options)
console.log('Site cache, entry privacy, skin profiles, sharing, gallery and export snapshot OK.')
