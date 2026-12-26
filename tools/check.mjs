// Run with node tools/check.mjs. The build-time defaults must match the live renderer.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as ui from '../studio/quick.js'
import * as draw from '../studio/render.js'
import { presets, setView, joints } from '../studio/rig.js'
import { moves, stills } from '../studio/chibi.js'
import { patterns } from '../studio/patterns.js'
import { spritePoses } from '../studio/sprite.js'
import { sizes } from '../studio/share.js'
import { firstItem, lastItem, pageSize } from '../studio/items.js'

const constants = {
  presets,
  joints,
  moves,
  stills,
  patterns,
  spritePoses,
  sizes,
  firstItem,
  lastItem,
  pageSize,
}
for (const [name, value] of Object.entries(constants)) assert.deepEqual(ui[name], value, name)
for (const name of ['models', 'backgroundColors']) assert.deepEqual(ui[name], draw[name], name)
presets.forEach((_, i) => assert.deepEqual(ui.setView({}, i), setView({}, i)))
const images = []
for (const key of ui.models) {
  const settings = ui.defaults(key)
  assert.deepEqual(settings, draw.defaults(key))
  settings.colors[0] = 'test'
  assert.deepEqual(ui.defaults(key), draw.defaults(key))
  for (const device of ['pc', 'mobile']) images.push(device + '/' + key, device + '/' + key + '-card')
}
for (const name of ['moves', 'stills', 'patterns', 'sprite', 'rig', 'tip-chibi', 'tip-rig', 'tip-sprite'])
  images.push('editor/' + name)
for (const key of images) {
  const image = await readFile(new URL('../Resources/Previews/' + key + '.webp', import.meta.url))
  assert.equal(image.toString('ascii', 8, 12), 'WEBP', key)
}
console.log('Editor defaults, views and ' + images.length + ' static resources OK.')
