import { render } from './render.js'
import { framePlan } from './chibi.js'
import { setView, presets } from './rig.js'

// PNG chunks and uncompressed ZIP records both use the standard CRC-32 checksum.
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let j = 0; j < 8; j++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n
})
function crc32(bytes) {
  let value = 0xffffffff
  for (const b of bytes) value = (value >>> 8) ^ table[(value ^ b) & 255]
  return (value ^ 0xffffffff) >>> 0
}
const ascii = (s) => new TextEncoder().encode(s)
function ints(list, size = 4, le = false) {
  const arr = new Uint8Array(size * list.length),
    view = new DataView(arr.buffer)
  list.forEach((v, i) => (size === 4 ? view.setUint32(i * 4, v, le) : view.setUint16(i * 2, v, le)))
  return arr
}
function concat(...parts) {
  const bytes = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let offset = 0
  for (const p of parts) {
    bytes.set(p, offset)
    offset += p.length
  }
  return bytes
}
function chunk(type, bytes = new Uint8Array()) {
  const payload = concat(ascii(type), bytes)
  return concat(ints([bytes.length]), payload, ints([crc32(payload)]))
}
async function bytesOf(frame, encode) {
  const blob = await encode(frame)
  return new Uint8Array(await blob.arrayBuffer())
}
// The browser's PNG encoder supplies lossless IDAT data, including its alpha channel.
export async function apng(skin, o, n, transparent, progress, encode) {
  const plan = framePlan(o),
    frames = plan.length
  let sequence = 0,
    header
  const output = []
  for (let i = 0; i < frames; i++) {
    const { phase, delay } = plan[i]
    const frame = render(skin, 'chibi', o, n, { transparent, phase })
    const bytes = await bytesOf(frame, encode)
    const view = new DataView(bytes.buffer)
    const blocks = []
    for (let j = 8; j + 12 <= bytes.length;) {
      const length = view.getUint32(j),
        name = String.fromCharCode(...bytes.slice(j + 4, j + 8))
      const data = bytes.subarray(j + 8, j + 8 + length)
      if (name === 'IHDR') {
        if (!i) {
          header = data.slice()
          output.push(bytes.subarray(0, 8), chunk('IHDR', data), chunk('acTL', ints([frames, 0])))
        } else if (!header.every((v, k) => v === data[k])) throw Error('failed')
      }
      if (name === 'IDAT') blocks.push(data)
      j += length + 12
    }
    output.push(
      chunk('fcTL', concat(ints([sequence++, n, n, 0, 0]), ints([delay, 1000], 2), Uint8Array.of(0, 0))),
    )
    const body = concat(...blocks)
    output.push(i ? chunk('fdAT', concat(ints([sequence++]), body)) : chunk('IDAT', body))
    progress((i + 1) / frames)
  }
  return new Blob([...output, chunk('IEND')], { type: 'image/apng' })
}
const le16 = (...x) => ints(x, 2, true),
  le32 = (...x) => ints(x, 4, true)
const poseNames = [
  'front',
  'angled',
  'iso',
  'front',
  'angled',
  'seated',
  'mini-wave',
  'mini-prone',
  'mini-seated',
  'wave',
  'sprint',
  'cheer',
  'salute',
  'glide',
  'kneel',
  'mini-hands-up',
  'mini-hop',
  'mini-cheeks',
  'mini-sit-wave',
  'mini-bow',
  'mini-hug',
  'tilt',
  'look-up',
  'high-angle',
]
// Each PNG is already compressed. Store the preset views without a second compression pass.
export async function viewsZip(skin, o, n, progress, encode) {
  const files = [],
    records = []
  let pos = 0
  const now = new Date(),
    date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
  for (let index = 0; index < presets.length; index++) {
    const settings = setView({ ...o }, index)
    const data = await bytesOf(render(skin, 'rig', settings, n), encode)
    const kind = settings.onlyHead ? 'head' : 'body'
    const name = ascii('MCCAG-' + (index + 1) + '-' + kind + '-' + poseNames[index] + '.png')
    const info = concat(
      le16(20, 0, 0, time, date),
      le32(crc32(data), data.length, data.length),
      le16(name.length, 0),
    )
    const start = concat(le32(0x04034b50), info, name)
    files.push(start, data)
    records.push(concat(le32(0x02014b50), le16(20), info, le16(0, 0, 0), le32(0, pos), name))
    pos += start.length + data.length
    progress((index + 1) / presets.length)
  }
  const count = records.length,
    dir = concat(...records)
  const footer = concat(le32(0x06054b50), le16(0, 0, count, count), le32(dir.length, pos), le16(0))
  return new Blob([...files, dir, footer], { type: 'application/zip' })
}
