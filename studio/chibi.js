import { classic, holds, frameIndex } from './chibi-frames.js'
import { canvas, pixelContext, outline, shade } from './skin.js'

export const stills =
  'stand diag cheer hi fist head leap dance rain happy sing mine bow clap cry angry load wait'.split(' ')
export const moves =
  'idle walk diagonal crouch run wave shake bow clap nod laugh cry angry shock surprise unsure ok no circle cross jump turn sleep skip leap dance rain apple roll chicken balloon happy sing mine load wait spinLoad spinWait spin'.split(
    ' ',
  )
export function duration(id, pixelated = true) {
  if (!pixelated) return holds[id].reduce((a, b) => a + b, 0)
  if (['run', 'clap', 'laugh', 'dance', 'angry'].includes(id)) return 960
  if (['sleep', 'balloon', 'idle', 'rain', 'load', 'wait', 'spinLoad', 'spinWait'].includes(id)) return 1920
  return 1440
}
export function framePlan(o) {
  const total = duration(o.motion, o.pixelated)
  const times = o.pixelated === false ? holds[o.motion] : Array(16).fill(total / 16)
  let elapsed = 0
  return times.map((ms) => {
    const phase = elapsed / total
    elapsed += ms
    return { phase, delay: Math.round(ms / o.speed) }
  })
}
export function snapPhase(o, phase) {
  if (!o.animate || o.pixelated !== false) return phase
  const i = frameIndex(o.motion, phase)
  return holds[o.motion].slice(0, i).reduce((a, b) => a + b, 0) / duration(o.motion, false)
}
const art = {
  heart: ['.rr.rr.', 'rpprppr', 'rwppppr', 'rpppppr', '.rpppr.', '..rpr..', '...r...'],
  apple: ['....g..', '...kg..', '.yyyyy.', 'ywwyyyo', 'ywyyyyo', 'yyyyyoo', '.yyooo.', '..o.o..'],
  note: ['..kkk', '..k.k', '..k..', '.kk..', 'kkk..', 'kk...'],
  star: ['..y..', '..y..', 'yywyy', '..y..', '..y..'],
  zz: ['kkkk', '..k.', '.k..', 'kkkk'],
  bang: ['kk', 'kk', 'kk', '..', 'kk'],
  query: ['.kkk.', 'kk.kk', '...kk', '..kk.', '..k..', '.....', '..k..'],
  mad: ['.r.r.', 'rr.rr', '.....', 'rr.rr', '.r.r.'],
  tear: ['.b.', '.b.', 'bbb', 'bwb', '.b.'],
  pick: [
    '..kkkkk..',
    '.ktttttk.',
    'ktkkokktt',
    'kk..o..kk',
    '....o....',
    '....o....',
    '....o....',
    '....o....',
    '....o....',
    '....k....',
  ],
  bird: [
    '....rr....',
    '...wwww...',
    '..wwwwww..',
    '..wkwkw...',
    '...oyyy...',
    '....rr....',
    '.wwwwwwww.',
    'wwwwwwwwww',
    '.wwwwwwww.',
    '..wwwwww..',
    '...o..o...',
    '..oo..oo..',
  ],
}
const colors = {
  r: '#e14562',
  p: '#ff8099',
  k: '#343352',
  t: '#34ded7',
  b: '#4ba9fe',
  y: '#ffdc55',
  o: '#c78032',
  g: '#59b249',
  w: '#fffef9',
}
function stamp(g, pattern, x, y, s = 1, tint = {}) {
  art[pattern].forEach((row, i) =>
    [...row].forEach((p, j) => {
      if (p !== '.') {
        g.fillStyle = tint[p] || colors[p]
        g.fillRect(Math.round(x + j * s), Math.round(y + i * s), s, s)
      }
    }),
  )
}
function tile(g, source, x, y, w, h, tone = 0, rounded = false) {
  if (w <= 0 || h <= 0) return
  g.save()
  if (rounded) {
    g.beginPath()
    g.rect(x + 1, y, w - 2, h)
    g.rect(x, y + 1, w, h - 2)
    g.clip()
  }
  g.drawImage(shade(source, tone), x, y, w, h)
  g.fillStyle = 'rgba(255,255,255,.16)'
  g.fillRect(x + 1, y, w - 2, 1)
  g.fillStyle = 'rgba(19,21,61,.13)'
  g.fillRect(x + 1, y + h - 1, w - 2, 1)
  g.restore()
}
function symbol(g, positive, text, x, y) {
  g.save()
  g.translate(x, y)
  const c = positive ? '#ef496a' : '#528ded'
  g.fillStyle = c
  g.fillRect(-10, -6, 20, 12)
  g.fillRect(-9, -7, 18, 14)
  g.fillStyle = 'white'
  g.fillRect(-9, -5, 18, 10)
  g.fillRect(-8, -6, 16, 12)
  g.fillStyle = c
  const glyphs = {
    O: ['01110', '11011', '11011', '11011', '01110'],
    K: ['11001', '11010', '11100', '11010', '11001'],
    N: ['10001', '11001', '10101', '10011', '10001'],
    G: ['01111', '10000', '10111', '10001', '01110'],
  }
  if (text)
    [...(positive ? 'OK' : 'NG')].forEach((s, n) =>
      glyphs[s].forEach((r, j) =>
        [...r].forEach((b, i) => {
          if (b === '1') g.fillRect(n * 7 + i - 6, j * 2 - 5, 1, 2)
        }),
      ),
    )
  else if (positive) {
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) if (i * i + j * j < 24 && i * i + j * j > 6) g.fillRect(i, j, 1, 1)
  } else
    for (let i = -4; i <= 4; i++) {
      g.fillRect(i - 1, i, 3, 1)
      g.fillRect(i - 1, -i, 3, 1)
    }
  g.restore()
}
function umbrella(g, x, y) {
  g.fillStyle = '#6a4a60'
  g.fillRect(x, y - 26, 1, 42)
  g.fillRect(x - 2, y + 15, 3, 1)
  for (let row = 0; row < 9; row++) {
    const half = [1, 5, 9, 12, 14, 16, 18, 19, 19][row]
    g.fillStyle = '#b63368'
    g.fillRect(x - half, y - 25 + row, half * 2 + 1, 1)
    g.fillStyle = '#ff7da0'
    g.fillRect(x - half + 1, y - 25 + row, half * 2 - 1, 1)
    g.fillStyle = '#ffe3df'
    g.fillRect(x - Math.round(half * 0.36), y - 25 + row, Math.round(half * 0.72) + 1, 1)
  }
}
function animation(id, phase, animated) {
  // Joint angles are absolute offsets from the standing pose, animated around the shoulders and hips.
  const t = (animated ? phase : 0.21) * Math.PI * 2,
    s = Math.sin(t),
    c = Math.cos(t),
    v = (1 - c) / 2
  const leap = Math.pow(Math.max(0, Math.sin(t * 0.5)), 1.3)
  const p = {
    x: 0,
    y: 0,
    body: 0,
    head: 0,
    face: 0,
    look: 0,
    sink: 0,
    drop: 0,
    bob: 0,
    arms: [5, -5],
    legs: [0, 0],
    stretch: [1, 1],
    front: false,
    turn: 0,
    spin: 0,
    scale: 1,
  }
  switch (id) {
    case 'diag':
      p.face = 1
      break
    case 'cheer':
      p.arms = [142, -142]
      p.legs = [12, -12]
      break
    case 'hi':
      p.arms = [152, -12]
      p.head = 5
      break
    case 'fist':
      p.arms = [149, -120]
      p.legs = [10, -3]
      p.front = true
      break
    case 'idle':
      p.bob = 1 - v * 2
      p.arms = [6 + 4 * v, -6 - 4 * v]
      p.head = s * 2
      break
    case 'walk':
    case 'diagonal':
    case 'run':
    case 'skip': {
      const run = id === 'run',
        hop = id === 'skip',
        stride = run ? 48 : 24
      p.face = id === 'walk' ? 0 : 1
      p.body = run ? 9 : hop ? 4 * s : 2 * s
      p.arms = [16 + s * stride + (hop ? 58 : 0), -16 - s * stride - (hop ? 58 : 0)]
      p.legs = [9 + s * stride, -9 - s * stride]
      p.stretch = [1 - Math.max(0, s) * 0.3, 1 + Math.min(0, s) * 0.3]
      p.scale = run || hop ? 0.93 : 1
      p.y = -(hop ? 5 : run ? 4 : 2) * Math.abs(s)
      p.x = run ? -2 : 0
      p.head = -p.body * 0.6
      break
    }
    case 'crouch':
      p.face = 1
      p.sink = 6 * v
      p.arms = [10 + 45 * v, -8 - 40 * v]
      p.body = 9 * v
      p.head = 4 * v
      break
    case 'wave':
      p.arms = [127 + 26 * s, -18]
      p.head = 5 + c * 4
      p.body = 3 * s
      p.bob = -v
      break
    case 'shake':
      p.look = s * 5
      p.head = s * 8
      p.arms = [18, -18]
      break
    case 'bow':
      p.drop = animated ? v * 7 : 6
      p.body = animated ? 5 * v : 5
      p.arms = [-12, 12]
      p.head = p.drop
      break
    case 'clap':
      p.arms = [-54 - 24 * v, 54 + 24 * v]
      p.front = true
      p.bob = -2 * v
      break
    case 'nod':
      p.drop = 4 * v
      p.bob = v
      p.arms = [5, -5]
      break
    case 'laugh':
      p.head = s * 9
      p.arms = [-30, 33]
      p.bob = -2 * Math.abs(s)
      p.front = true
      p.scale = 0.94
      break
    case 'cry':
      p.arms = [-127, 127]
      p.head = s * 5
      p.drop = 2
      p.front = true
      p.bob = 2 * v
      break
    case 'angry':
      p.head = s * 6
      p.arms = [85 + 28 * s, -85 + 28 * s]
      p.y = -2 * Math.abs(c)
      p.x = Math.sign(s)
      break
    case 'shock':
      p.drop = 4 * v
      p.sink = 4 * v
      p.arms = [3, -3]
      p.head = -8 * v
      break
    case 'surprise':
      p.arms = [6 + 110 * v, -6 - 110 * v]
      p.scale = 0.94
      p.y = -4 * v
      p.head = -6 * v
      p.legs = [17 * v, -17 * v]
      break
    case 'unsure':
      p.arms = [70, -67]
      p.head = 11 * c
      p.bob = -v
      break
    case 'ok':
    case 'no':
    case 'circle':
    case 'cross':
      p.arms = [-53, 53]
      p.front = true
      p.head = 4 * s
      p.y = -v * 3
      break
    case 'jump':
    case 'leap':
      p.arms = [8 + 142 * leap, id === 'jump' ? -8 - 142 * leap : -16 - 26 * leap]
      p.legs = [36 * leap, -22 * leap]
      p.scale = 0.92
      p.y = -5 * leap
      p.body = id === 'leap' ? 7 * leap : 0
      break
    case 'turn':
      p.turn = 360 * (0.5 - 0.5 * Math.cos(Math.PI * phase))
      p.arms = [33, -33]
      break
    case 'spin':
    case 'spinLoad':
    case 'spinWait':
      p.turn = phase * 360
      p.arms = [80, -80]
      p.bob = -2 * v
      break
    case 'sleep':
      p.spin = 86 + 2 * s
      p.arms = [0, 0]
      p.y = 7 + v
      p.head = -6
      break
    case 'dance':
      p.scale = 0.94
      p.x = 4 * s
      p.y = -Math.abs(s) * 2
      p.body = 10 * s
      p.head = -19 * s
      p.arms = [85 + s * 56, -85 + s * 56]
      p.legs = [18 - s * 17, -18 - s * 17]
      break
    case 'rain':
      p.arms = [32, -8]
      p.bob = s
      p.head = -5
      p.scale = 0.8
      p.x = 4
      p.y = 5
      break
    case 'apple':
      p.arms = [-71 - 22 * v, 69 + 22 * v]
      p.front = true
      p.drop = v * 2
      break
    case 'roll':
      p.spin = 360 * phase
      p.y = -4 * leap
      p.scale = 0.87
      p.arms = [-26, 26]
      p.sink = 5 * leap
      break
    case 'chicken':
      p.y = -5 - 2 * Math.abs(s)
      p.scale = 0.82
      p.arms = [40, -40]
      p.legs = [47, -47]
      p.head = s * 5
      break
    case 'balloon':
      p.arms = [141, -23]
      p.legs = [14, -9]
      p.y = 2 - 5 * v
      p.x = 3 + 2 * s
      p.scale = 0.83
      p.body = 5 + s * 4
      break
    case 'happy':
      p.head = 7 * s
      p.arms = [132 + 12 * s, -132 - 12 * s]
      p.legs = [14, -14]
      p.scale = 0.92
      p.y = -4 * leap
      break
    case 'sing':
      p.head = s * 8
      p.body = s * 4
      p.arms = [-73, 58 + 35 * s]
      p.front = true
      p.bob = -2 * v
      break
    case 'mine':
      p.arms = [16, -85 + 53 * s]
      p.body = 7 * s
      p.face = 1
      p.scale = 0.86
      p.x = -6
      p.head = s * 4
      p.front = true
      break
    case 'load':
    case 'wait':
      p.bob = -v * 2
      p.look = 3 * s
      p.arms = [20 + 12 * c, -20 - 12 * c]
      break
  }
  if (['load', 'wait', 'spinLoad', 'spinWait'].includes(id)) {
    p.scale = 0.82
    p.y = -5
  }
  return p
}

export function chibi(parts, o, phase = 0, thumb = false) {
  if (o.pixelated === false) return classic(parts, o, phase, effects, stamp, symbol)
  const id = o.animate ? o.motion : o.still,
    p = animation(id, phase, o.animate)
  if (o.legacyCaption && o.captionTop && !o.caption && ['load', 'wait', 'spinLoad', 'spinWait'].includes(id)) p.y = 5
  const board = canvas(64),
    g = pixelContext(board)
  const c = Math.cos(phase * Math.PI * 2),
    s = Math.sin(phase * Math.PI * 2),
    rad = Math.PI / 180
  const rounded = Math.round,
    only = id === 'head'
  const turn = p.turn * rad,
    back = Math.cos(turn) < 0
  const sideWidth = rounded(Math.abs(Math.sin(turn)) * 24) || p.face * 5 + Math.abs(rounded(p.look))
  const face = back ? 'back' : 'front'
  const side = p.look < 0 || Math.sin(turn) < 0 ? 'left' : 'right'
  function drawPart(key, x, y, w, h, a = 0, stretch = 1) {
    g.save()
    g.translate(rounded(x), rounded(y))
    g.rotate(a * rad)
    if (key !== 'body') {
      g.fillStyle = 'rgba(36,31,71,.42)'
      g.fillRect(-Math.floor(w / 2) - 1, 0, w + 2, rounded(h * stretch) + 1)
    }
    const idx = back ? { ra: 'la', la: 'ra', rl: 'll', ll: 'rl' }[key] || key : key
    const src = parts[idx],
      sw = Math.min(w, rounded((w * sideWidth) / 26)),
      height = rounded(h * stretch)
    tile(g, src[face].flat, -Math.floor(w / 2) + (side === 'right' ? sw : 0), 0, w - sw, height, 0, true)
    if (sw)
      tile(
        g,
        src[side].flat,
        side === 'right' ? -Math.floor(w / 2) : Math.ceil(w / 2) - sw,
        0,
        sw,
        height,
        0.21,
      )
    g.restore()
  }
  function limb(i) {
    const dir = i === 0 ? -1 : 1
    const width = parts.arm === 3 ? 4 : 5
    const x = dir * (11 - rounded(sideWidth * 0.26)),
      y = 2
    drawPart(i ? 'la' : 'ra', x, y, width, 12, p.arms[i])
    if (id === 'mine' && i === 1) {
      g.save()
      g.translate(x - 10 * Math.sin(p.arms[1] * rad), y + 10 * Math.cos(p.arms[1] * rad))
      g.rotate((40 + s * 53) * rad)
      stamp(g, 'pick', -8, -15, 2)
      g.restore()
    }
  }
  function drawHead() {
    g.save()
    g.translate(rounded(p.look * 0.6), rounded((only ? 0 : -12) + p.drop))
    g.rotate(p.head * rad)
    const w = 26,
      sw = Math.min(w, sideWidth + (sideWidth ? 0 : 1)),
      fx = side === 'right' ? -13 + sw : -13
    const sx = side === 'right' ? -13 : 13 - sw
    const height = 26 - rounded(p.drop)
    tile(g, parts.head[face].base, fx, -13, w - sw, height, 0, true)
    tile(g, parts.head[side].base, sx, -13, sw, height, 0.22)
    if (p.drop > 1) tile(g, parts.head.top.flat, -13, -13, w, rounded(p.drop), 0.09)
    const cap = parts.head[face].outer
    if (cap) {
      tile(g, cap, fx - 1, -14, w - sw + 2, height + 2, 0, true)
      tile(g, parts.head[side].outer, side === 'right' ? sx - 1 : sx, -14, sw + 1, height + 2, 0.2, true)
    }
    g.restore()
  }
  g.save()
  g.translate(32 + rounded(p.x), 32 + rounded(p.y))
  g.rotate(p.spin * rad)
  g.scale(only ? 1.84 : p.scale, only ? 1.84 : p.scale)
  if (!only) {
    for (let i = 0; i < 2; i++) {
      const x = (i ? 1 : -1) * (4 - rounded(sideWidth * 0.13))
      drawPart(i ? 'll' : 'rl', x, 13 + rounded(p.sink), 8, 12 - rounded(p.sink), p.legs[i], p.stretch[i])
    }
    g.translate(0, rounded(p.sink + p.bob))
    g.rotate(p.body * rad)
    const first = side === 'left' ? 0 : 1
    if (!p.front) limb(first)
    drawPart('body', 0, 0, 17, 14)
    if (!p.front) limb(1 - first)
  }
  drawHead()
  if (!only && !p.front && p.arms[0] > 110) limb(0)
  if (!only && !p.front && p.arms[1] < -110) limb(1)
  if (p.front) {
    limb(0)
    limb(1)
  }
  if (id === 'apple') stamp(g, 'apple', -7, 0, 2)
  if (id === 'sing') {
    g.fillStyle = '#3e455c'
    g.fillRect(-3, 0, 3, 8)
    g.fillRect(-4, -2, 5, 5)
    g.fillStyle = '#b5dcdf'
    g.fillRect(-3, -1, 3, 2)
  }
  if (['ok', 'no', 'circle', 'cross'].includes(id))
    symbol(g, id === 'ok' || id === 'circle', id === 'ok' || id === 'no', 0, 7 - rounded(s))
  g.restore()
  effects(g, id, phase)
  // Remove subpixel coverage left by rotated canvas edges before outlining the sprite.
  const pixels = g.getImageData(0, 0, 64, 64)
  for (let j = 3; j < pixels.data.length; j += 4) pixels.data[j] = pixels.data[j] < 112 ? 0 : 255
  g.putImageData(pixels, 0, 0)
  const framed = outline(board, o.border, o.ink, 0, true),
    out = canvas(64),
    ctx = pixelContext(out)
  if (o.floor && !only) {
    ctx.fillStyle = 'rgba(44,38,84,.19)'
    for (let dy = -2; dy <= 2; dy++) {
      const width = rounded((14 - dy * dy) * p.scale)
      ctx.fillRect(32 - width, id === 'sleep' ? 54 + dy : 57 + dy, width * 2, 1)
    }
  }
  ctx.drawImage(framed, 0, 0)
  return out
}
function effects(g, id, phase) {
  const rounded = Math.round,
    c = Math.cos(phase * Math.PI * 2),
    s = Math.sin(phase * Math.PI * 2)
  // Props, punctuation and particles are drawn on the same pixel grid as the character.
  if (id === 'rain') {
    umbrella(g, 22, 30 + rounded(s))
    g.fillStyle = '#a4dbff'
    for (let i = 0; i < 11; i++) {
      const x = 3 + ((i * 17 + 4) % 57),
        y = (i * 13 + Math.floor(phase * 64)) % 64
      if ((x < 14 || x > 49) && y > 3 && y < 59) g.fillRect(x, y, 1, 3)
    }
  }
  if (id === 'chicken') stamp(g, 'bird', 22, 36 - 2 * Math.abs(s), 2)
  if (id === 'balloon') {
    const x = 13 + rounded(2 * s),
      y = 11 + rounded(c * 2)
    g.fillStyle = '#766683'
    g.fillRect(x, y, 1, 20)
    g.fillRect(x, 30, 7, 1)
    g.fillStyle = '#ff668b'
    g.fillRect(x - 6, y - 5, 13, 11)
    g.fillRect(x - 4, y - 7, 9, 15)
    g.fillRect(x - 1, y + 7, 3, 3)
    g.fillStyle = '#ffdada'
    g.fillRect(x - 4, y - 3, 2, 4)
  }
  if (id === 'cry') {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) stamp(g, 'tear', 22 + i * 15, 24 + ((phase * 20 + j * 10) % 20), 2)
  }
  if (id === 'shock') {
    g.fillStyle = '#4b467a'
    for (let i = 0; i < 4; i++) g.fillRect(17 + i * 4, 5 + rounded(2 * s), 2, 8 + (i % 3) * 2)
  }
  if (id === 'angry') stamp(g, 'mad', 44, 4 + c * 2, 2)
  if (id === 'unsure') stamp(g, 'query', 48, 7 + c * 2, 2)
  if (id === 'surprise') stamp(g, 'bang', 50, 5 + 3 * c, 2)
  if (id === 'happy' || id === 'laugh') {
    stamp(g, 'heart', 4, 11 + 4 * c, 1)
    stamp(g, id === 'happy' ? 'heart' : 'star', 48, 9 - 4 * c, 2)
  }
  if (id === 'clap' || id === 'mine') {
    stamp(g, 'star', id === 'mine' ? 50 : 27, id === 'mine' ? 48 : 28, s > 0 ? 1 : 2)
  }
  if (id === 'sing' || id === 'dance') {
    stamp(g, 'note', 5, 13 + 3 * s, 2, { k: '#ef5896' })
    stamp(g, 'note', 49, 10 - 4 * s, 2, { k: '#8b6ae7' })
  }
  if (id === 'sleep' || id === 'fist') {
    stamp(g, id === 'sleep' ? 'zz' : 'star', 47, 7 + c * 3, 2)
    stamp(g, id === 'sleep' ? 'zz' : 'star', 41, 16 + c * 3)
  }
}
export function caption(o, phase) {
  const key = o.animate ? o.motion : o.still
  if (o.caption) return o.caption
  if (['wait', 'load', 'spinLoad', 'spinWait'].includes(key))
    return (
      (/wait/i.test(key) ? o.waitText : 'Now Loading') + '.'.repeat(o.animate ? 1 + Math.floor(phase * 3) : 3)
    )
  return ''
}
