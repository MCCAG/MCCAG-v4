import {
  partScales,
  armorSlots,
  itemAngles,
  expressions,
  faceFields,
  faceColors,
  outlineFields,
  outlineRange,
  stripeRange,
  faceRanges,
  lastView,
} from './rig-options.js'
import { defaults, backgroundScale } from './render.js'
import { firstItem, lastItem } from './items.js'
import { patterns } from './patterns.js'
import { readCode, portable } from './share.js'

// Avatar Maker stores joint XYZ rotations in hundredths of a radian and uses Y-up.
const limbs = {
  skin: 'model',
  head: 'head',
  body: 'body',
  leftarm: 'la',
  rightarm: 'ra',
  leftleg: 'll',
  rightleg: 'rl',
}
const axes = [-1, 1, -1, 1],
  rad = Math.PI / 180
const round = (n) => Math.round(n * 1e5) / 1e5
function check(valid) {
  if (!valid) throw Error('invalidParams')
}
function number(v) {
  check((typeof v === 'number' || (typeof v === 'string' && v.trim())) && Number.isFinite(Number(v)))
  return Number(v)
}
function flag(v) {
  check([false, true, 0, 1, '0', '1'].includes(v))
  return Boolean(+v)
}
const limit = (n, min, max) => Math.max(min, Math.min(max, Math.round(number(n)))) || 0
function color(v) {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 16777215)
    return '#' + v.toString(16).padStart(6, '0')
  if (v && typeof v === 'object')
    return (
      '#' +
      ['r', 'g', 'b']
        .map((k) =>
          limit(number(v[k]) * 255, 0, 255)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    )
  check(typeof v === 'string' && /^#[\da-f]{6}$/i.test(v))
  return v.toLowerCase()
}
function vector(v, n) {
  check(Array.isArray(v) && v.length >= n)
  return v
}
export function writePose(options) {
  const o = portable('rig', options),
    z = o.elevation * rad,
    a = o.sun * rad
  const distance = 0.75 / Math.tan(z || 0.0001)
  const pose = {
    cam: [round(-o.dx / 25), round(o.dy / 25), 4, o.scale / 100, round(-o.dx / 25), round(o.dy / 25), 0],
    onlyhead: +o.onlyHead,
    floor: [+o.floor, o.floorColor],
    rbg: [+(o.shape !== 'clear'), o.colors[0], o.colors.at(-1)],
    light: [round((o.ambient * 20) / 67), round((o.light * 30) / 46), o.lightColor],
    light_pos: [round(distance * Math.sin(a)), round(distance * Math.cos(a))],
  }
  for (const [name, k] of Object.entries(limbs)) {
    pose[name] = o[k].map((v, i) => round(v * rad * 100 * axes[i]))
  }
  for (const [side, id] of [
    ['left', 'la'],
    ['right', 'ra'],
  ]) {
    const item = o[id + 'Item']
    pose[side + 'item'] = [item === 'none' ? 0 : item, +o[id + 'Grip']]
  }
  // Only settings without a native Avatar Maker field live in this extension.
  pose.mccag = Object.fromEntries(
    [
      'arms',
      'layer',
      'coat',
      'quality',
      'view',
      'portrait',
      'shadows',
      'voxelLayer',
      'connectedJoints',
      ...partScales,
      ...itemAngles,
      'ambientColor',
      ...Object.keys(armorSlots),
      ...faceFields,
      ...outlineFields,
      'laVisible',
      'raVisible',
      'raItemScale',
      'laItemScale',
      'bgStyle',
      'bgScale',
      'pattern',
      'count',
      'vignette',
      'angle',
      'shape',
    ].map((k) => [k, o[k]]),
  )
  if (o.elevation <= 0 || o.elevation === 90) {
    pose.mccag.sun = o.sun
    pose.mccag.elevation = o.elevation
  }
  return JSON.stringify(pose, null, 2).replace(
    /\[\s+([^\[\]]+?)\s+\]/g,
    (_, s) => '[' + s.replace(/\s+/g, ' ') + ']',
  )
}
export function readPose(input) {
  check(input.length <= 12000)
  if (!input.trim().startsWith('{')) {
    const p = readCode(input)
    check(p.model === 'rig')
    return p.options
  }
  const p = JSON.parse(input)
  const o = defaults('rig')
  check(
    p &&
      typeof p === 'object' &&
      Object.keys(p).some(
        (k) =>
          Object.hasOwn(limbs, k) ||
          [
            'cam',
            'onlyhead',
            'light',
            'light_pos',
            'rbg',
            'floor',
            'leftitem',
            'rightitem',
            'mccag',
          ].includes(k),
      ),
  )
  for (const [name, k] of Object.entries(limbs)) {
    if (!p[name]) {
      o[k].fill(0)
      continue
    }
    const v = vector(p[name], 3)
    o[k] = o[k].map((_, i) =>
      limit((number(v[i] ?? 0) * axes[i]) / rad / 100, i === 3 ? 0 : -180, i === 3 ? 155 : 180),
    )
  }
  o.onlyHead = flag(p.onlyhead ?? 0)
  o.view = o.onlyHead ? 0 : 3
  if (p.cam) {
    const [x, y, z, zoom, tx = 0, ty = 0, tz = 0] = vector(p.cam, 4).map(number)
    const cx = x - tx,
      cy = y - ty,
      cz = z - tz
    o.model[0] = limit(o.model[0] - Math.atan2(cy, Math.hypot(cx, cz)) / rad, -180, 180)
    o.model[1] = limit(o.model[1] - Math.atan2(cx, cz) / rad, -180, 180)
    o.scale = limit(zoom * 100, 30, 250)
    o.dx = Math.max(-70, Math.min(70, -25 * tx)) || 0
    o.dy = Math.max(-70, Math.min(70, 25 * ty))
  }
  if (p.light) {
    const [ambient, direct, col] = vector(p.light, 3)
    o.ambient = limit((number(ambient) * 67) / 20, 0, 130)
    o.light = limit((number(direct) * 46) / 30, 0, 130)
    o.lightColor = color(col)
  }
  if (p.light_pos) {
    const [x, z] = vector(p.light_pos, 2).map(number)
    o.sun = limit(Math.atan2(x, z) / rad, -180, 180)
    o.elevation = limit(Math.atan2(0.75, Math.hypot(x, z)) / rad, -90, 90)
  }
  if (p.floor) {
    const [visible, col] = vector(p.floor, 2)
    o.floor = flag(visible)
    o.floorColor = color(col)
  }
  if (p.rbg) {
    const [visible, start, end] = vector(p.rbg, 3)
    if (!flag(visible)) o.shape = 'clear'
    o.colors = [color(start), color(end)]
  }
  for (const [side, id] of [
    ['left', 'la'],
    ['right', 'ra'],
  ]) {
    if (!p[side + 'item']) continue
    const [n, grip] = vector(p[side + 'item'], 2)
    const item = number(n)
    check(!item || (Number.isInteger(item) && item >= firstItem && item <= lastItem))
    o[id + 'Item'] = item || 'none'
    o[id + 'Grip'] = flag(grip)
  }
  const extra = p.mccag || {}
  for (const [k, values] of Object.entries({
    ...armorSlots,
    expression: expressions,
    arms: ['auto', 'slim', 'wide'],
    layer: ['raised', 'flat', 'off'],
    pattern: patterns,
    bgStyle: ['pattern', 'gradient', 'solid', 'radial'],
    shape: ['circle', 'clear', 'square'],
  })) {
    if (k in extra) {
      check(values.includes(extra[k]))
      o[k] = extra[k]
    }
  }
  for (const k of ['faceColor', 'ambientColor', 'outlineColor', ...faceColors])
    if (k in extra && !(faceColors.includes(k) && extra[k] === '')) o[k] = color(extra[k])
  // MCCAG files created before joined limbs had two rigid pieces.
  if (p.mccag && !('connectedJoints' in extra)) o.connectedJoints = false
  for (const k of [
    'faceCover',
    'faceManual',
    'portrait',
    'connectedJoints',
    'coat',
    'shadows',
    'raVisible',
    'laVisible',
    'voxelLayer',
  ])
    if (k in extra) o[k] = flag(extra[k])
  for (const [k, min, max] of [
    ['quality', 0, 2],
    ['view', 0, lastView],
    ...Object.entries(faceRanges).map(([key, limits]) => [key, ...limits]),
    ...itemAngles.map((key) => [key, -180, 180]),
    ...partScales.map((key) => [key, 25, 200]),
    ['sun', -180, 180],
    ['elevation', -90, 90],
    ['bgScale', 25, 200],
    ['laItemScale', 25, 200],
    ['raItemScale', 25, 200],
    ['count', ...stripeRange],
    ['outlineWidth', ...outlineRange],
    ['vignette', 0, 100],
    ['angle', 0, 360],
  ])
    if (k in extra) o[k] = limit(extra[k], min, max)
  if (o.bgStyle === 'solid') o.colors.length = 1
  if (p.rbg && !flag(p.rbg[0])) o.shape = 'clear'
  if (o.view < 6) o.view = (o.view % 3) + (o.onlyHead ? 0 : 3)
  o.bgScale = backgroundScale(o)
  return o
}
