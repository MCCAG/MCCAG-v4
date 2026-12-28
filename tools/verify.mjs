// One offline check for the renderer, static pages and editor workflows.
import './check.mjs'
import './check-pages.mjs'
import assert from 'node:assert/strict'
import { entryPoint, sourceTag } from '../studio/activity.js'
import { saveSnapshot } from '../studio/downloads.js'
import { textureId } from '../studio/skin-profile.js'
import { retryable } from '../studio/requests.js'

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
assert.equal(entryPoint(new URL('https://mccag.cn/#model=private'), '').target, '')
assert.deepEqual(['mojang','website','upload','sample'].map(sourceTag), ['m','w','u','e'])
assert.equal(textureId({ skins: { a: '..', b: { hash: 'test-1' } } }), 'test-1')
assert.equal(textureId({ skins: { a: 'folder/name' } }), undefined)
assert.equal(retryable({ status: 400 }), false)
assert.equal(retryable({ status: 502 }), true)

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
console.log('Entry privacy, skin profiles and export snapshot OK.')
