// Run with node tools/check.mjs. The build-time defaults must match the live renderer.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as ui from '../studio/quick.js'
import * as draw from '../studio/render.js'
import { presets, setView, joints } from '../studio/rig.js'
import { moves, stills } from '../studio/chibi.js'
import { holidayPalette, recommendation, todayAt, windowAt } from '../studio/season.js'
import { patterns } from '../studio/patterns.js'
import { spritePoses } from '../studio/sprite.js'
import { readPose, writePose } from '../studio/rig-params.js'
import { armorSlots, outfits, partScales, itemAngles, expressions, faceFields, viewGroups, lastView, faceGroups } from '../studio/rig-options.js'
import { makeCode, readCode, shortToken, sizes } from '../studio/share.js'
import { firstItem, lastItem, pageSize } from '../studio/items.js'
import { parseRangeValue } from '../studio/range-value.js'

// Never silently round, clamp, or convert an empty numeric edit into a zero.
for (const [raw, min, max, step, expected] of [
  ['50', 0, 50, 1, 50], ['51', 0, 50, 1, null], ['-1', 0, 50, 1, null],
  [' －１２ ', -180, 180, 1, -12], ['0', -100, 100, 1, 0],
  ['1,25', 0.5, 2, 0.25, 1.25], ['.5', 0.5, 2, 0.25, 0.5],
  ['1.2', 0.5, 2, 0.25, null], ['3', 2, 26, 2, null], ['26', 2, 26, 2, 26],
  ['', 0, 50, 1, null], ['  ', 0, 100, 1, null], ['2px', 0, 50, 1, null],
  ['0x10', 0, 50, 1, null], ['3e1', 0, 50, 1, null], ['4.5', 0, 50, 1, null],
]) assert.equal(parseRangeValue(raw, { min, max, step }), expected, raw)

// Some chat apps collapse both the newline and the space before step two.
assert.equal(shortToken('参数：5VPWN7VZ2.打开 mccag.cn'), '5VPWN7VZ')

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
assert.deepEqual(faceGroups.flat().sort(), [...expressions].sort())
assert.equal(presets.length, 24)
assert.equal(setView({}, 7).scale, 96)
assert.equal(setView({}, 18).scale, 100)
for (const i of [21, 22, 23]) {
  const close = setView(draw.defaults('rig'), i)
  assert.equal(close.onlyHead, false)
  assert.equal(close.portrait, true)
  assert.equal(setView(close, 5).portrait, false)
}
assert.deepEqual(presets.flatMap(([head], i) => head ? [i] : []), [0, 1, 2])
assert.equal(presets.length, lastView + 1)
assert.deepEqual(viewGroups.flatMap(([a,b])=>Array.from({length:b-a},(_,i)=>a+i)), [...presets.keys()])
assert.equal(readCode('MC1WsKTbm').options.connectedJoints, false)
const previousSanta = readCode('MC1m9DPKkDHVOwVwPQYFw').options
assert.equal(previousSanta.helmet, 'santa')
assert.equal(previousSanta.expression, 'none')
assert.equal(previousSanta.outlineWidth, 0)
assert.equal(previousSanta.outlineColor, '#ffffff')
for (const k of ['browColor', 'scleraColor', 'pupilColor']) assert.equal(previousSanta[k], '')
for (const count of [2, 4, 6, 26]) {
  const options = { ...draw.defaults('vintage'), count }
  const code = makeCode({ model: 'vintage', size: 512, format: 'PNG', options })
  assert.equal(readCode(code).options.count, count)
}
assert.equal(previousSanta.view, 5)
assert.equal(draw.defaults('rig').connectedJoints, true)
for (const i of presets.keys()) {
  const options = setView(draw.defaults('rig'), i)
  Object.assign(options, {
    laItem: firstItem, raItem: lastItem, laGrip: true,
    laItemX: -180, laItemY: 47, laItemZ: 1,
    raItemX: 180, raItemY: -88, raItemZ: -6,
    ambientColor: '#9270ea',
    lightColor: '#ffd179',
    connectedJoints: i % 2 === 0,
    expression: expressions[i % expressions.length], faceX: -100 + i, faceY: 100 - i,
    faceScale: i%2 === 0 ? 55 : 125, faceManual:true, faceColor:'#d4a69c', faceCover: !!(i%2),
    browColor: '#132456', scleraColor: '#fbfffc', pupilColor: i % 2 ? '#126285' : '',
    outlineWidth: i % 2 ? 50 : i, outlineColor: '#245f94', count: 2,
    helmet: 'turtle',
    chestplate: 'copper',
    leggings: 'chainmail',
    boots: 'diamond',
  })
  const code = makeCode({ model: 'rig', size: 512, format: 'PNG', options })
  for (const copy of [readCode(code).options, readPose(writePose(options))]) {
    for (const k of [
      'view',
      'onlyHead',
      'portrait',
      'scale',
      'connectedJoints',
      'ambientColor',
      'lightColor',
      'outlineWidth', 'outlineColor', 'count',
      ...faceFields,
      ...partScales,
      ...itemAngles,
      ...joints,
      ...Object.keys(armorSlots),
    ])
      assert.deepEqual(copy[k], options[k], '3D pose ' + i + ': ' + k)
  }
}
// Exercise every individual slot, including items added beyond the original enum.
for (const [slot, values] of Object.entries(armorSlots)) {
  for (const value of values) {
    const options = { ...draw.defaults('rig'), [slot]: value }
    const text = makeCode({ model: 'rig', size: 512, format: 'PNG', options })
    assert.equal(readCode(text).options[slot], value)
    assert.equal(readPose(writePose(options))[slot], value)
  }
}
for (const lang of ['zh', 'jp', 'ko', 'de', 'fr', 'en']) {
  const words = JSON.parse(
    await readFile(new URL('../Resources/Data/Languages/' + lang + '.json', import.meta.url)),
  )
  assert.equal(words.shareSteps.split('\n').length, 3)
  assert.equal(shortToken(words.shareSteps.replace('{code}', '5VPWN7VZ')), '5VPWN7VZ')
  assert.ok(words.shareSteps.includes(words.pasteParams))
  assert.ok(words.tryModel && words.seasonApplied)
  for (const key of ['galleryOpen','galleryTitle','galleryPublish','galleryNew','galleryHot','galleryMix',
    'galleryLike','galleryApply','galleryNotice','gallerySubmit','gallerySent'])
    assert.ok(words[key]?.trim(), lang + ' · ' + key)
  assert.ok(!('uploadItem' in words) && !('itemUploaded' in words))
  assert.ok(words.rangeLimits.includes('{min}') && words.rangeLimits.includes('{max}'))
  assert.ok(words.rangeStep.includes('{step}'))
  for (const key of ['rangeError', 'outlineSettings', 'outlineColor', 'browColor', 'scleraColor', 'pupilColor'])
    assert.ok(words[key]?.trim(), lang + ' · ' + key)
  assert.equal(words.viewNames.length, presets.length)
  assert.equal(words.expressionNames.length, expressions.length)
  assert.equal(words.faceGroups.length,faceGroups.length)
  assert.equal(words.viewGroups.length, viewGroups.length)
  assert.equal(words.outfitNames.length, outfits.length)
  assert.equal(words.armorNames.length, armorSlots.helmet.length)
}
// Test both stops of the button gradients, including extremes of the custom colour picker.
function luminance(color) {
  const [r, g, b] = color.slice(1).match(/../g).map(hex => {
    const n = parseInt(hex, 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function checkPalette(color) {
  const { day, night } = holidayPalette(color)
  assert.notDeepEqual(day, night)
  for (const [top, bottom, edge, text] of [day, night]) {
    for (const hex of [top, bottom, edge, text]) assert.match(hex, /^#[0-9a-f]{6}$/)
    for (const bg of [top, bottom]) {
      const a = luminance(bg), b = luminance(text)
      assert.ok((Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 4.5, color)
    }
  }
}
for (const color of ['#000000', '#ffffff', '#eeeeff', '#00ff00', '#ffff00', '#00ffff', '#ff00ff', '#0000ff', '#ff0000', '#808080', '']) checkPalette(color)
// Check adjacent years, UTC+8 midnight, explicit priority and portable outfits.
const {siteinfo} = JSON.parse(await readFile(new URL('../Resources/Data/SiteFallback.json',import.meta.url)))
for (const row of siteinfo.recommendations) {
  checkPalette(row.color)
  const decoded = readCode(row.code)
  assert.equal(decoded.identity, null)
  assert.ok(ui.models.includes(decoded.model))
  assert.ok(windowAt(row, siteinfo.calendar, 2027))
}
const winter = { ...siteinfo.recommendations[0], holiday:'newyear', before:2, after:2 }
const dayOnly = { ...winter, holiday:'custom',date:'2027-01-01',annual:false,before:0,after:0 }
const at = time => recommendation({recommendations:[winter,dayOnly,{...dayOnly,enabled:false}]}, todayAt(Date.parse(time+'Z')))
assert.equal(at('2026-12-29T15:59:59'), undefined)
assert.equal(at('2026-12-29T16:00'), winter)
assert.equal(at('2026-12-31T16:00'), dayOnly)
assert.equal(at('2027-01-01T16:00'), winter)
assert.equal(at('2027-01-03T15:59:59'), winter)
assert.equal(at('2027-01-03T16:00'), undefined)
assert.equal(at('2028-01-01T00:00'), winter)
assert.equal(recommendation(null, '2026-12-25'), undefined)
assert.equal(windowAt({ ...winter, holiday: 'spring' }, siteinfo.calendar, 2027).date, '2027-02-06')

const images = []
for (const key of ui.models) {
  const settings = ui.defaults(key)
  assert.deepEqual(settings, draw.defaults(key))
  settings.colors[0] = 'test'
  assert.deepEqual(ui.defaults(key), draw.defaults(key))
  for (const device of ['pc', 'mobile']) images.push(device + '/' + key + '-card')
}
for (const name of ['moves', 'stills', 'patterns', 'sprite', 'rig', 'wardrobe']) images.push('editor/' + name)
for (const key of images) {
  const image = await readFile(new URL('../Resources/Previews/' + key + '.webp', import.meta.url))
  assert.equal(image.toString('ascii', 8, 12), 'WEBP', key)
}
console.log('Editor defaults, views and ' + images.length + ' static resources OK.')
