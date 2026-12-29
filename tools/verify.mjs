// One offline check for the renderer, static pages and editor workflows.
import './check.mjs'
import './check-pages.mjs'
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
  globalThis.fetch = async () => { throw Error('offline') }
  await assert.rejects(resolveShare('22223333'), /resolveError/)
  assert.deepEqual(await issueCodes(['uncached']), ['uncached'])
  globalThis.MCCAG_OFFLINE = true
  globalThis.fetch = () => { sent++ }
  assert.deepEqual(await issueCodes([full]), [full])
  assert.equal((await resolveShare(full)).model, 'minimal')
  await assert.rejects(resolveShare('22223333'), /resolveError/)
  assert.equal(sent, 1)
} finally {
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
console.log('Site cache, entry privacy, skin profiles, sharing and export snapshot OK.')
