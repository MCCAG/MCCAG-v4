import { models, defaults, backgroundScale } from './render.js'
import { patterns } from './patterns.js'
import { spritePoses } from './sprite.js'
import { moves, stills } from './chibi.js'
import {
  partScales,
  armorSlots,
  itemAngles,
  expressions,
  originalFaceFields,
  faceColors,
  outlineFields,
  outlineRange,
  stripeRange,
  faceRanges,
  lastView,
} from './rig-options.js'
import { joints } from './rig.js'
import { firstItem, lastItem } from './items.js'

// MC1 is a versioned, offline format. Keep field / enum order stable and append new values.
export const sizes = [64, 128, 256, 512, 1024, 2048]
const formats = ['PNG', 'GIF', 'APNG']
const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const initialChoices = {
  arms: ['auto', 'wide', 'slim'],
  layer: ['raised', 'flat', 'off'],
  shape: ['square', 'circle', 'clear'],
  pattern: patterns,
  bgStyle: ['solid', 'gradient', 'radial', 'pattern'],
  type: ['full', 'big-head', 'head'],
  pose: spritePoses,
  facing: ['right', 'left'],
  motion: moves,
  still: stills,
}
const choices = { ...initialChoices, coatLayer: initialChoices.layer, ...armorSlots, expression: expressions }
const initialRanges = {
  scale: [30, 250],
  shadow: [0, 100],
  bgScale: [25, 200],
  count: stripeRange,
  vignette: [0, 100],
  angle: [0, 360],
  turnHead: [-180, 180],
  turnLA: [-180, 180],
  turnRA: [-180, 180],
  turnLL: [-180, 180],
  turnRL: [-180, 180],
  border: [0, 5],
  speed: [0.5, 2, 4],
  sun: [-180, 180],
  elevation: [-90, 90],
  light: [0, 130],
  ambient: [0, 130],
  quality: [0, 2],
  view: [0, lastView],
  dx: [-70, 70, 100],
  dy: [-70, 70, 100],
}
const itemScaleRanges = { raItemScale: [25, 200], laItemScale: [25, 200] }
const ranges = {
  ...initialRanges,
  ...itemScaleRanges,
  ...faceRanges,
  outlineWidth: outlineRange,
  ...Object.fromEntries(itemAngles.map((key) => [key, [-180, 180]])),
  captionY: [-50, 150],
  captionGap: [0, 50],
  ...Object.fromEntries(partScales.map((key) => [key, [25, 200]])),
}
const flags = [
  'coat',
  'texture',
  'mirror',
  'animate',
  'floor',
  'shadows',
  'onlyHead',
  'raGrip',
  'laGrip',
  'raVisible',
  'laVisible',
]
const colors = ['color', 'ink', 'lightColor', 'floorColor']
const rgbFields = new Set([...colors, 'ambientColor', 'faceColor', 'outlineColor', ...faceColors])
const items = ['raItem', 'laItem']
const fields = [
  ...Object.keys(initialChoices),
  ...Object.keys(initialRanges),
  ...flags,
  ...colors,
  ...items,
  ...joints,
  'colors',
  'caption',
  ...Object.keys(itemScaleRanges),
  'captionTop',
  'voxelLayer',
  'pixelated',
  'coatLayer',
  'originalModel',
  'captionY',
  'captionGap',
  'connectedJoints',
  ...partScales,
  'ambientColor',
  ...Object.keys(armorSlots),
  ...itemAngles,
  ...originalFaceFields,
  'portrait',
  ...outlineFields,
  ...faceColors,
]
// MC1 encoded 2D Side's shadow as an offset from zero. Keep old links readable.
function codeDefaults(model, seated) {
  const o = defaults(model)
  // The original MC1 rig slot used the standing isometric pose. Slot 7 uses seated defaults.
  if (model === 'rig' && !seated) {
    for (const key of joints) o[key].fill(0)
    o.model = [-28, 40, 0]
  }
  if (model === 'side') o.shadow = 0
  // Reserved default outside the slider range identifies older MC1 codes.
  if (model === 'chibi') {
    o.captionY = -51
    o.captionGap = -1
  }
  // MC1 booleans flip their original defaults. V4.0 links used flat overlays.
  if (model === 'rig') {
    o.voxelLayer = false
    o.connectedJoints = false
  }
  return o
}
const bgFields = ['bgStyle', 'bgScale', 'shape', 'colors', 'count', 'vignette', 'pattern', 'angle']
export function portable(model, options) {
  const settings = { ...options }
  if (options.image && options.shape !== 'clear') {
    const base = defaults(model)
    for (const key of bgFields) settings[key] = base[key]
  }
  for (const k of items) if (settings[k] === 'custom') settings[k] = 'none'
  return settings
}
function check(value) {
  if (!value) throw Error('invalidParams')
}
function checksum(bytes) {
  // Two rolling sums catch truncation and typos when pasting a code.
  let a = 1,
    b = 0
  for (const v of bytes) {
    a = (a + v) % 255
    b = (b + a) % 255
  }
  return [a, b]
}
function encode(bytes) {
  let x = 0n,
    result = ''
  for (const b of bytes) x = x * 256n + BigInt(b)
  while (x) {
    result = digits[Number(x % 62n)] + result
    x /= 62n
  }
  return 'MC1' + result
}
function decode(code) {
  check(/^MC1[1-9A-Za-z][0-9A-Za-z]{3,859}$/.test(code))
  let x = 0n
  for (const c of code.slice(3)) x = x * 62n + BigInt(digits.indexOf(c))
  const arr = []
  while (x) {
    arr.push(Number(x % 256n))
    x /= 256n
  }
  arr.reverse()
  const tail = arr.splice(-2)
  check(checksum(arr).every((n, i) => tail[i] === n))
  return arr
}
export function makeCode({ model, identity, format, size, options, phase = 0 }) {
  const o = portable(model, options),
    seated = model === 'rig' && o.view === 5,
    base = codeDefaults(model, seated)
  const mode = identity ? (identity.method === 'website' ? 2 : 1) : 0
  const bytes = [
    seated ? 7 : 1 + models.indexOf(model),
    sizes.indexOf(size) + 6 * formats.indexOf(format) + 18 * mode,
  ]
  const num = (n) => {
    while (n >= 128) {
      bytes.push(128 + (n % 128))
      n = Math.floor(n / 128)
    }
    bytes.push(n)
  }
  const signed = (n) => num(n < 0 ? -2 * n - 1 : 2 * n)
  function str(s) {
    const b = new TextEncoder().encode(s)
    num(b.length)
    bytes.push(...b)
  }
  function rgb(s) {
    for (let i = 1; i < 7; i += 2) bytes.push(parseInt(s.slice(i, i + 2), 16))
  }
  if (mode) str(identity.name)
  if (mode === 2) str(identity.host)
  if (model === 'chibi' && format === 'PNG') bytes.push(o.animate ? Math.floor(phase * 256) % 256 : 0)
  for (const [index, k] of fields.entries()) {
    if (k === 'captionY' && !o.percentCaption) continue
    if (k === 'captionGap' && (o.legacyCaption || o.percentCaption)) continue
    const v = o[k],
      d = base[k]
    if (
      d === undefined ||
      v === undefined ||
      v === d ||
      (Array.isArray(v) && v.every((n, i) => n === d[i]) && v.length === d.length)
    )
      continue
    bytes.push(index)
    if (choices[k]) bytes.push(choices[k].indexOf(v))
    else if (ranges[k]) signed(Math.round((v - d) * (ranges[k][2] || 1)))
    else if (rgbFields.has(k)) rgb(v)
    else if (items.includes(k)) num(v - firstItem)
    else if (joints.includes(k)) {
      const mask = v.reduce((m, n, i) => (n === d[i] ? m : m | (1 << i)), 0)
      bytes.push(mask)
      v.forEach((n, i) => {
        if (mask & (1 << i)) signed(n - d[i])
      })
    } else if (k === 'colors') {
      bytes.push(v.length)
      v.forEach(rgb)
    } else if (k === 'caption') str(v)
    // A boolean tag alone inverts its model default.
  }
  return encode([...bytes, ...checksum(bytes)])
}
// Accept the current first-line instructions and older messages with a final standalone token.
// Only a labelled or standalone token is eligible for a network lookup.
export function shortToken(text) {
  const message = String(text).trim()
  if (/MC1[0-9a-zA-Z]{4,860}/.test(message)) return ''
  const match = message.match(
    /(?:^|[:：])[\t ]*([2-9A-HJ-NP-Z]{4}[- ]?[2-9A-HJ-NP-Z]{4})[\t ]*(?=$|[\r\n。.!，,]|2\.)/im,
  )
  return match ? match[1].replace(/[- ]/, '').toUpperCase() : ''
}
export function readCode(text) {
  const code = String(text).match(/MC1[0-9a-zA-Z]{4,860}/)?.[0]
  check(code)
  const bytes = decode(code)
  let offset = 0
  function byte() {
    check(offset < bytes.length)
    return bytes[offset++]
  }
  function num() {
    let n = 0
    for (let shift = 0; shift <= 14; shift += 7) {
      const b = byte()
      n += (b & 127) << shift
      if (b < 128) return n
    }
    throw Error('invalidParams')
  }
  function signed() {
    const n = num()
    return n % 2 ? -(n + 1) / 2 : n / 2
  }
  function str(max) {
    const len = num()
    check(len <= max && len + offset <= bytes.length)
    const chunk = bytes.slice(offset, offset + len)
    offset += len
    return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(chunk))
  }
  const rgb = () => '#' + [byte(), byte(), byte()].map((v) => v.toString(16).padStart(2, '0')).join('')
  const slot = byte(),
    model = slot === 7 ? 'rig' : models[slot - 1],
    header = byte(),
    mode = Math.floor(header / 18)
  const size = sizes[header % 6],
    format = formats[Math.floor((header % 18) / 6)]
  check(model && mode <= 2 && (format === 'PNG' || model === 'chibi'))
  const o = codeDefaults(model, slot === 7)
  let identity = null
  if (mode) {
    const name = str(48),
      host = mode === 2 ? str(253) : ''
    if (mode === 2) {
      check(/^[-\w.]{1,48}$/.test(name) && /^([a-z\d-]+\.)+[a-z][a-z\d-]+(:\d{1,5})?$/i.test(host))
    } else check(/^\w{1,16}$/.test(name) || /^[\da-f]{32}$/i.test(name.replaceAll('-', '')))
    identity = { method: mode === 2 ? 'website' : 'mojang', name, host }
  }
  const phase = model === 'chibi' && format === 'PNG' ? byte() / 256 : 0
  let last = -1
  while (offset < bytes.length) {
    const tag = byte(),
      k = fields[tag]
    check(tag > last && k && Object.hasOwn(o, k))
    last = tag
    if (choices[k]) {
      o[k] = choices[k][byte()]
      check(o[k] !== undefined)
    } else if (ranges[k]) {
      const [lo, hi, f = 1] = ranges[k]
      o[k] += signed() / f
      check(o[k] >= lo && o[k] <= hi)
    } else if (typeof o[k] === 'boolean') o[k] = !o[k]
    else if (rgbFields.has(k)) o[k] = rgb()
    else if (items.includes(k)) {
      o[k] = firstItem + num()
      check(o[k] <= lastItem)
    } else if (joints.includes(k)) {
      const mask = byte()
      check(mask < 1 << o[k].length)
      o[k] = o[k].map((v, i) => {
        const n = v + (mask & (1 << i) ? signed() : 0)
        check(i === 3 ? n >= 0 && n <= 155 : Math.abs(n) <= 180)
        return n
      })
    } else if (k === 'colors') {
      const n = byte()
      check(n === 1 || n === 2)
      o.colors = Array.from({ length: n }, rgb)
    } else if (k === 'caption') o.caption = str(96)
  }
  check(o.bgStyle === 'pattern' || o.colors.length === (o.bgStyle === 'solid' ? 1 : 2))
  check(o.type !== 'big-head' || model !== 'vintage')
  if (model === 'chibi') {
    if (o.captionGap < 0) {
      o.captionGap = 0
      if (o.captionY === -51) o.legacyCaption = true
      else {
        o.percentCaption = true
        o.captionTop = o.captionY >= 50
      }
    } else check(o.captionY === -51)
    if (o.captionY === -51) o.captionY = 0
  }
  o.bgScale = backgroundScale(o)
  return { model, options: o, format, size, identity, code, phase }
}
