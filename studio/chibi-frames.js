import { canvas, pixelContext, outline } from './skin.js'

// Frame holds in milliseconds. Keep poses on a 36-unit grid with three samples per unit.
// Each animation can pause on individual frames, independent of the display refresh rate.
const repeat = (n, ms) => Array(n).fill(ms)
const walking = repeat(4, 180),
  spin = repeat(32, 50)
export const holds = {
  idle: [500, 500],
  walk: walking,
  diagonal: walking,
  crouch: [260, 140, 320, 140],
  run: repeat(4, 110),
  wave: [250, 250],
  shake: [130, 130, 130, 130, 300],
  bow: [300, 140, 600, 140, 420],
  clap: repeat(6, 170),
  nod: [260, 300, 220, 300, 420],
  laugh: [200, 220, 180, 220, 320],
  cry: repeat(6, 240),
  angry: [150, 220, 150, 220, 150, 320],
  shock: [260, 300, 700, 700, 300],
  surprise: [180, 100, 90, 100, 90, 120, 300],
  unsure: [320, 320, 420],
  ok: [500, 650, 500],
  no: [160, 160, 160, 160, 320],
  circle: [500, 650, 500],
  cross: [160, 160, 160, 160, 320],
  jump: [300, 140, 320, 140],
  turn: repeat(32, 35),
  sleep: repeat(4, 450),
  skip: [280, 80, 170, 110, 280, 80, 170, 110],
  leap: [260, 120, 300, 120],
  dance: [260, 180, 260, 180],
  rain: repeat(4, 250),
  apple: [380, 260, 260, 260, 260, 200, 450],
  roll: [320, 200, 130, 130, 130, 130, 200, 550],
  chicken: [260, 200, 260, 200],
  balloon: [420, 240, 240, 240, 240, 240, 600],
  happy: [220, 100, 240, 100],
  sing: repeat(6, 300),
  mine: [220, 150, 130, 190, 130, 150],
  load: [250, 250, 250, 350],
  wait: repeat(4, 400),
  spinLoad: spin,
  spinWait: spin,
  spin,
}
export function frameIndex(id, phase) {
  const times = holds[id]
  let ms = phase * times.reduce((a, b) => a + b, 0)
  for (let i = 0; i < times.length; i++) if ((ms -= times[i]) < -1e-6) return i
  return 0
}

export function classic(parts, o, phase, effects, stamp, symbol) {
  const id = o.animate ? o.motion : o.still
  const i = o.animate ? frameIndex(id, phase) : ['leap', 'bow', 'mine'].includes(id) ? 2 : 0
  const odd = i % 2,
    step = i % 4
  const board = canvas(108),
    g = pixelContext(board)
  const arm = parts.arm,
    spinHead = id.startsWith('spin'),
    only = spinHead || id === 'head'
  const arms = ['down', 'down'],
    legY = [0, 0],
    armY = [0, 0]
  let upper = 0,
    lift = 0,
    dx = 0,
    turn = 0,
    tilt = 0,
    crouch = 0,
    angle = 0,
    nod = false
  let headView,
    scale = 1,
    headSize = 1
  function walk(run = false) {
    if (odd) upper = 1
    else {
      upper = run ? -1 : 0
      legY[step / 2] = run ? -3 : -2
      armY[1 - step / 2] = run ? -2 : -1
    }
  }
  function jump() {
    if (i === 2) {
      lift = -5
      crouch = 2
      arms[0] = 'up'
      if (id === 'jump') arms[1] = 'up'
    } else if (odd) upper = crouch = 2
  }
  switch (id) {
    case 'diag':
      turn = 7
      break
    case 'cheer':
      arms.fill('up')
      break
    case 'hi':
      arms[0] = 'up'
      break
    case 'fist':
      arms.fill('in')
      break
    case 'idle':
      upper = i
      break
    case 'diagonal':
      turn = 7
      walk()
      break
    case 'walk':
    case 'run':
      walk(id === 'run')
      break
    case 'crouch':
      turn = 7
      upper = crouch = [0, 1, 2, 1][i]
      break
    case 'wave':
      arms[0] = odd ? 'out' : 'up'
      break
    case 'shake':
    case 'unsure':
    case 'no':
    case 'cross':
      headView = i === holds[id].length - 1 ? 0 : odd ? 1 : 7
      upper = headView ? 0 : 1
      if (id === 'no' || id === 'cross') arms.fill('in')
      break
    case 'bow':
      upper = [0, 1, 2, 1, 0][i]
      nod = !!upper
      tilt = upper * 2
      if (nod) arms.fill('in')
      break
    case 'nod':
      nod = !!odd
      upper = odd
      break
    case 'clap':
      arms.fill(odd ? 'clap' : 'in')
      upper = odd
      break
    case 'laugh':
      headSize = odd ? 1.12 : 0.9
      upper = odd
      break
    case 'cry':
      arms.fill('eyes')
      upper = 1 - odd
      break
    case 'angry':
      arms.fill(odd ? 'up' : 'out')
      upper = odd
      break
    case 'shock':
      upper = crouch = [0, 1, 2, 2, 1][i]
      nod = i === 2 || i === 3
      break
    case 'surprise':
      lift = [0, 0, -3, 0, -2, 0, 0][i]
      if (lift) arms.fill('out')
      break
    case 'ok':
    case 'circle':
      arms.fill('in')
      nod = i === 1
      break
    case 'jump':
    case 'leap':
      jump()
      break
    case 'turn':
    case 'spin':
    case 'spinWait':
    case 'spinLoad':
      turn = Math.floor(i / 4)
      break
    case 'sleep':
      angle = 90
      lift = 6
      upper = odd
      scale = 0.92
      break
    case 'skip':
      walk()
      lift = [0, 0, -4, -1][step]
      arms[i < 4 ? 0 : 1] = lift ? 'up' : 'out'
      break
    case 'dance':
      arms[step < 2 ? 0 : 1] = odd ? 'up' : 'out'
      dx = step < 2 ? -1 : 1
      legY[step < 2 ? 1 : 0] = -2
      break
    case 'rain':
      upper = odd
      scale = 0.8
      lift = 3
      dx = 2
      arms[0] = 'in'
      break
    case 'apple':
      arms.fill('in')
      nod = !!odd
      upper = odd
      break
    case 'roll':
      angle = [0, 0, 90, 180, 270, 360, 360, 360][i]
      scale = 0.86
      upper = crouch = i > 0 && i < 7 ? 2 : 0
      nod = !!upper
      break
    case 'chicken':
      upper = -odd
      lift = -3
      crouch = 3
      arms.fill('out')
      break
    case 'balloon':
      lift = [0, -1, -2, -3, -2, -1, 0][i]
      dx = 2
      arms[0] = 'up'
      break
    case 'happy':
      arms.fill(odd ? 'out' : 'up')
      lift = i === 2 ? -3 : 0
      upper = odd
      break
    case 'sing':
      arms[0] = 'in'
      arms[1] = odd ? 'out' : 'up'
      upper = odd
      break
    case 'mine':
      turn = 7
      arms[1] = ['up', 'up', 'out', 'down', 'out', 'up'][i]
      upper = i === 3 ? 2 : 0
      break
    case 'load':
    case 'wait':
      upper = odd
      headView = [7, 0, 1, 0][i]
      break
  }
  // Use complete skin faces. Downsample torso and limbs to half height, double the head.
  const back = turn >= 3 && turn <= 5
  const profile = turn === 2 || turn === 6
  const diag = turn % 2,
    near = turn > 4 ? 0 : 1
  const side = near === 0 ? 'right' : 'left'
  const face = back ? 'back' : 'front'
  function part(name, face, x, y, w, h, quarter = 0, crop = 0) {
    const tex = parts[name][face].flat
    g.save()
    g.translate(
      x + (quarter === 1 ? h : quarter === 2 ? w : 0),
      y + (quarter === 3 ? w : quarter === 2 ? h : 0),
    )
    if (quarter) g.rotate((quarter * Math.PI) / 2)
    g.drawImage(tex, 0, 0, tex.width, tex.height * (1 - crop / 6), 0, 0, w, h)
    g.restore()
  }
  function limb(j) {
    const name = (back ? 1 - j : j) ? 'la' : 'ra'
    const x = j ? 17 - diag : 9 - arm + diag,
      y = 22 + upper + armY[j]
    switch (arms[j]) {
      case 'out':
        part(name, face, j ? 17 : 3, y, arm, 6, j ? 3 : 1)
        break
      case 'up':
        part(name, face, x, y - 4, arm, 6, 2)
        break
      case 'eyes':
        part(name, face, j ? 15 : 11 - arm, y - 6, arm, 6, 2)
        break
      case 'in':
      case 'clap': {
        const shift = arms[j] === 'clap' ? 2 : 0
        part(name, face, j ? 15 - shift : 5 + shift, y - 1, arm, 6, j ? 1 : 3)
        break
      }
      default:
        part(name, profile ? side : face, profile ? 11 : x, y, profile ? 4 : arm, 6)
    }
  }
  function head(view) {
    g.save()
    g.translate(13, 14 + upper + tilt)
    g.scale(headSize, headSize)
    const front = view >= 3 && view <= 5 ? 'back' : 'front'
    const cheek = view > 4 ? 'right' : 'left'
    if (nod) {
      part('head', 'top', -8, -8, 16, 6)
      part('head', 'front', -8, -2, 16, 10)
    } else if (view % 2) {
      const right = view === 7 || view === 3
      part('head', cheek, right ? -9 : 4, -8, 5, 16)
      const img = parts.head[front].flat
      g.drawImage(img, img.width / 16, 0, (img.width * 7) / 8, img.height, right ? -5 : -9, -8, 14, 16)
    } else part('head', view === 2 || view === 6 ? cheek : front, -8, -8, 16, 16)
    g.restore()
  }
  g.save()
  g.scale(3, 3)
  g.translate(18 + dx, 18 + lift)
  g.rotate((angle * Math.PI) / 180)
  if (only) scale = spinHead && id !== 'spin' ? 1.35 : 1.63
  g.scale(scale, scale)
  g.translate(-13, only ? -14 : -18)
  if (!only) {
    for (const j of [1 - near, near]) {
      const key = (back ? 1 - j : j) ? 'll' : 'rl'
      const x = profile ? 11 : 9 + j * 4 + (near ? -diag : diag)
      part(key, profile ? side : face, x, 28 + legY[j] + (lift < 0 ? 0 : crouch), 4, 6 - crouch, 0, crouch)
    }
    if (arms[1 - near] === 'down') limb(1 - near)
    if (diag) part('body', side, near ? 15 : 9, 22 + upper, 2, 6)
    part(
      'body',
      profile ? side : face,
      profile ? 11 : 9 + (!near ? diag * 2 : 0),
      22 + upper,
      profile ? 4 : 8 - diag * 2,
      6,
    )
    if (arms[near] === 'down') limb(near)
  }
  head(headView ?? turn)
  if (!only) for (let j = 0; j < 2; j++) if (arms[j] !== 'down') limb(j)
  if (id === 'apple') stamp(g, 'apple', 9, 18 + upper)
  if (id === 'mine') {
    g.save()
    g.translate(19, 22 + upper)
    g.rotate([-0.5, 0, 0.8, 1.7, 0.8, 0][i])
    stamp(g, 'pick', -4, -9)
    g.restore()
  }
  if (id === 'sing') {
    g.fillStyle = '#34405c'
    g.fillRect(11, 21 + upper, 2, 5)
    g.fillRect(10, 20 + upper, 4, 3)
  }
  if (['ok', 'circle', 'no', 'cross'].includes(id)) {
    g.translate(13, 26)
    g.scale(0.55, 0.55)
    symbol(g, id === 'ok' || id === 'circle', id === 'ok' || id === 'no', 0, 0)
  }
  g.restore()
  g.save()
  g.scale(108 / 64, 108 / 64)
  effects(g, id, o.animate ? i / holds[id].length : 0)
  g.restore()
  const framed = outline(board, o.border * 2, o.ink, 0, true)
  if (!o.floor || only) return framed
  const ctx = pixelContext(framed)
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = 'rgba(44,38,84,.2)'
  ctx.beginPath()
  ctx.ellipse(54, id === 'sleep' ? 96 : 101, 24, 4, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  return framed
}
