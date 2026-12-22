import { canvas, pixelContext } from './skin.js'

export const patterns = [
  'grass',
  'sakura',
  'bluesky',
  'nightsky',
  'desert',
  'mountains',
  'snowy',
  'village',
  'nether',
  'end',
  'jungle',
  'cabin',
]
const frames = new Map()

// One small pixel tile per animation frame, shared by previews and exports.
export function patternTile(kind, phase = 0) {
  const frame = Math.floor(phase * 16) % 16
  const key = kind + frame
  if (frames.has(key)) return frames.get(key)
  const tile = canvas(64),
    g = pixelContext(tile)
  const t = (frame * Math.PI) / 8,
    drift = Math.round(Math.sin(t) * 2)
  function box(x, y, w, h, fill) {
    g.fillStyle = fill
    g.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function sky(top, bottom) {
    const grad = g.createLinearGradient(0, 0, 0, 64)
    grad.addColorStop(0, top)
    grad.addColorStop(1, bottom)
    box(0, 0, 64, 64, grad)
  }
  function cloud(x, y, w) {
    box(x, y, w, 3, '#dcf4ff')
    box(x + 1, y - 2, w - 3, 4, '#ffffff')
    box(x + 4, y - 4, w - 10, 3, '#ffffff')
    box(x + 6, y - 5, 4, 2, '#ffffff')
  }
  function flower(x, y, color, mid, stem = false) {
    if (stem) {
      box(x, y + 2, 1, 55 - y, '#498048')
      box(x - 2, y + 4, 2, 1, '#70b938')
      box(x + 1, y + 3, 2, 1, '#4ea450')
    }
    box(x - 1, y - 2, 3, 5, color)
    box(x - 2, y - 1, 5, 3, color)
    box(x - 1, y + 1, 3, 1, mid)
    box(x, y, 1, 1, '#fff4a0')
  }
  function soil(y) {
    box(0, y, 64, 64 - y, '#98674a')
    for (let x = 0; x < 64; x += 2) {
      box(x, y + 3 + ((x * 5) % 4), 2, 2, x % 6 ? '#b98156' : '#815540')
      box(x, y + 6 + (x % 3), 2, 1, x % 8 ? '#c79166' : '#755039')
      box(x, y, 2, 2 + ((x * 7) % 3), x % 6 ? '#629941' : '#4b873d')
      box(x, y, 2, 1, x % 8 ? '#8ed54b' : '#b1df59')
      if (x % 10 === 0) {
        box(x, y - 2, 1, 2, '#75b944')
        box(x + 1 + Math.round(drift / 2), y - 3, 1, 2, '#92cc4c')
      }
    }
  }
  function ridge(height, amplitude, light, shade, shift = 0) {
    for (let x = 0; x < 64; x += 2) {
      const h =
        height +
        2 * Math.round((amplitude * (Math.sin(x * 0.13 + shift) + 0.46 * Math.sin(x * 0.29 + shift))) / 2)
      box(x, h, 2, 64 - h, shade)
      box(x, h, 2, 2, light)
    }
  }
  function pine(x, y, height, snow = false) {
    box(x - 1, y - height, 2, height, '#624e4f')
    for (let i = 0; i < 4; i++) {
      box(x - 2 - i, y - height + 2 * i, 5 + i * 2, 3, '#27565b')
      box(x - 2 - i, y - height + 2 * i, 4 + i * 2, 1, snow ? '#edf8ff' : '#5a9270')
    }
  }
  function home(x, y, k, night) {
    const brick = (a, b, w, h, c) => box(x + a * k, y + b * k, w * k, h * k, c)
    brick(2, -14, 2, 6, night ? '#563d42' : '#756564')
    for (let i = 0; i < 3; i++)
      box(x + 2 * k + Math.round(Math.sin(t + i) * 2), y - 16 * k - i * 3 - drift, k + 1, 2, '#ffffff88')
    brick(0, -9, 14, 9, night ? '#814539' : '#e7bb7a')
    for (let i = 0; i < 4; i++) brick(0, -8 + i * 2, 14, 1, night ? '#a96443' : '#f1d398')
    for (let i = 0; i < 4; i++) {
      brick(i * 2 - 1, -9 - i * 2, 16 - i * 4, 2, night ? '#452f43' : '#92512f')
      brick(i * 2 - 1, -10 - i * 2, 16 - i * 4, 1, night ? '#efe5ee' : '#d9803a')
    }
    for (const a of [0, 13]) brick(a, -8, 1, 8, '#643739')
    brick(5, -6, 4, 6, '#522f34')
    brick(7, -3, 1, 1, '#ffcf65')
    for (const a of [2, 10]) {
      brick(a, -6, 2, 3, night ? '#ff9d34' : '#63bac7')
      brick(a, -6, 2, 2, night ? '#fff077' : '#caf3ef')
    }
  }
  if (kind === 'desert') {
    sky('#f58c65', '#fff6be')
    box(46, 7, 10, 10, '#fff4a4')
    box(42, 14, 13, 1, '#ffd894')
    ridge(31, 7, '#efac61', '#dc8451')
    ridge(42, 5, '#ffcc78', '#ec9a57', 2)
    ridge(54, 4, '#ffe5a2', '#fac776', 5)
    for (const [x, y, h] of [
      [7, 52, 20],
      [55, 58, 16],
      [17, 42, 8],
    ]) {
      box(x, y - h, 4, h, '#498455')
      box(x, y - h, 2, h, '#85b84b')
      box(x - 3, y - h + 5, 3, 3, '#71a442')
      box(x - 4, y - h + 2, 2, 6, '#619240')
      box(x + 4, y - h + 9, 3, 2, '#478149')
      box(x + 6, y - h + 6, 2, 5, '#649642')
      box(x, y - h - 2, 3, 2, '#ed5966')
    }
    for (let i = 0; i < 12; i++) box((7 * i + drift + 70) % 64, 56 + (i % 8), 3, 1, '#e4a154')
  } else if (kind === 'mountains' || kind === 'snowy') {
    const snow = kind === 'snowy'
    sky(snow ? '#8cafe1' : '#5abada', snow ? '#fceafe' : '#fff5bf')
    cloud(4 + drift, 8, 19)
    cloud(35 - drift, 14, 22)
    for (const [x, y] of [
      [31, 18],
      [6, 22],
      [53, 10],
      [17, 14],
    ]) {
      for (let i = 0; i < 20; i++) {
        const cap = i < (snow ? 9 : 4)
        box(x - i * 2, y + i * 2, 2 + i * 2, 2, cap ? '#fcfbff' : snow ? '#a3bdee' : '#8399ac')
        box(x + 2, y + i * 2, 2 * i, 2, cap ? '#d9e7ff' : snow ? '#748fc4' : '#5f788a')
        if (i > 1 && i < (snow ? 12 : 6)) box(x + 2 - i, y + i * 2, 2, 2, '#edf8ff')
      }
    }
    ridge(46, 4, snow ? '#e3f2ff' : '#8cbe6b', snow ? '#adc7eb' : '#639456')
    for (const x of [2, 10, 18, 46, 58, 63]) pine(x, 54, 12 + (x % 9), snow)
    ridge(54, 3, snow ? '#fffaff' : '#acda69', snow ? '#d3e8ff' : '#78b956', 1)
    if (snow)
      for (let i = 0; i < 40; i++) box((i * 37 + drift + 64) % 64, (i * 23 + frame * 4) % 64, 1, 1, '#fff')
  } else if (kind === 'village') {
    sky('#77cafa', '#ffefd0')
    cloud(1 + drift, 12, 18)
    cloud(42 - drift, 7, 22)
    ridge(29, 6, '#89b673', '#78ab61')
    home(24, 34, 1, false)
    ridge(36, 3, '#a6d766', '#8ac550')
    home(1, 45, 1, false)
    home(42, 49, 2, false)
    for (let i = 0; i < 11; i++) box(25 - i + Math.sin(i / 2) * 5, 43 + i * 2, 9 + i * 2, 2, '#ecc16d')
    for (const x of [4, 8, 12, 54, 59]) flower(x, 54 + (x % 5), x % 2 ? '#fff' : '#ff684b', '#ffaf37')
  } else if (kind === 'nether') {
    sky('#350e28', '#ff6524')
    for (let i = 0; i < 32; i++) {
      const depth = 4 + ((i * 7) % 12) + Math.round(4 * Math.cos(i * 0.45))
      box(i * 2, 0, 2, depth, i % 4 ? '#4b1525' : '#6c1c26')
      box(i * 2, depth, 2, 2, '#a5372f')
    }
    for (const x of [6, 49, 57]) {
      box(x, 4, 3, 52, '#ff6220')
      for (let i = 0; i < 7; i++) box(x + 1, 5 + ((i * 7 + frame * 3) % 48), 2, 4, '#ffc32c')
    }
    box(0, 48, 64, 16, '#ff6021')
    for (let i = 0; i < 25; i++) box((i * 19 + drift + 64) % 64, 48 + (i % 12), 5, 1, '#ffcc3f')
    ridge(56, 5, '#ac3330', '#631625', 3)
    for (let i = 0; i < 28; i++)
      box((i * 7 + drift + 64) % 64, (i * 23 + 64 - frame * 4) % 64, 1, 2, '#ffae55')
  } else if (kind === 'end') {
    sky('#1d1238', '#9f5eaf')
    for (let i = 0; i < 48; i++) box((i * 37) % 64, (i * 13) % 54, 1, 1, '#bb83df')
    for (const [x, y, w] of [
      [12, 26, 5],
      [43, 22, 6],
      [53, 12, 8],
      [1, 15, 7],
    ]) {
      box(x, y, w, 54 - y, '#261632')
      box(x, y, 2, 54 - y, '#463063')
      box(x - 1, y, w + 2, 1, '#81648b')
      const mid = x + Math.floor(w / 2),
        h = y - 6 + Math.round(drift / 2)
      box(mid - 2, h - 2, 5, 5, '#ff69e1')
      box(mid - 1, h - 3, 3, 7, '#ffadf6')
      box(mid - 1, h - 1, 3, 3, '#fff5ff')
    }
    ridge(49, 3, '#fbf7c7', '#d7d799')
    for (let i = 0; i < 40; i++) box((i * 15) % 64, 52 + ((i * 7) % 12), 2, 1, i % 2 ? '#beb47d' : '#f9efb5')
  } else if (kind === 'jungle') {
    sky('#53b59f', '#b4ee79')
    for (const x of [2, 17, 42, 56]) {
      box(x, 3, 5, 55, '#596036')
      box(x + 1, 7, 2, 49, '#847440')
      for (let j = 0; j < 5; j++) box(x - 5 + j * 2, (x + j * 7) % 12, 9, 10, j % 2 ? '#229657' : '#166b49')
    }
    for (let i = 0; i < 14; i++) {
      const x = i * 5,
        h = 12 + ((i * 11) % 24)
      box(x, 6, 1, h, '#24704b')
      for (let y = 10; y < h + 6; y += 5) box(x - 1 + Math.round(drift / 2), y, 3, 2, '#7dbd37')
    }
    ridge(44, 5, '#77c939', '#379343')
    ridge(53, 6, '#2c9046', '#175845', 2)
    for (const x of [4, 12, 53, 59]) flower(x, 47 + (x % 9), '#ff8243', '#ffc86b')
  } else if (kind === 'cabin') {
    sky('#343768', '#ffab87')
    box(47, 5, 8, 8, '#fff1b4')
    box(45, 4, 7, 7, '#474572')
    for (let i = 0; i < 19; i++) box((i * 23) % 64, (i * 17) % 22, 1, 1, '#ffd592')
    for (let x = 1; x < 65; x += 6) pine(x, 48, 18 + (x % 12), true)
    ridge(48, 3, '#efd8eb', '#c8b6db')
    home(35, 53, 2, true)
    pine(6, 55, 33, true)
    pine(15, 58, 19, true)
    ridge(58, 3, '#fff1f1', '#e6d3e5')
  } else if (kind === 'grass') {
    sky('#ace6fa', '#fffdd7')
    cloud(3 + drift, 12, 17)
    cloud(41 - drift, 20, 23)
    soil(56)
    for (const [x, y, col, shade] of [
      [10, 48, '#fffdfa', '#ffcc42'],
      [52, 47, '#ff6378', '#d63459'],
      [58, 50, '#ffd84f', '#f89741'],
    ]) {
      flower(x + Math.round(drift / 2), y, col, shade, true)
    }
  } else if (kind === 'sakura') {
    sky('#ffc9e1', '#fff3ed')
    for (const side of [0, 1]) {
      g.save()
      if (side) {
        g.translate(64, 0)
        g.scale(-1, 1)
      }
      for (let i = 0; i < 6; i++) box(i * 3, 10 - i * 2, 4, 2, '#a66673')
      for (const [x, y] of [
        [1, 12],
        [4, 8],
        [8, 4],
        [12, 6],
        [14, 2],
        [19, 1],
        [2, 1],
      ]) {
        flower(x, y + 1, '#f590b5', '#f77ea6')
        flower(x + 1, y - 1, '#fff3fb', '#ffabc8')
      }
      g.restore()
    }
    for (let i = 0; i < 16; i++) {
      const x = ((i * 23 + 6) % 64) + Math.sin(t + i) * 2,
        y = (i * 13 + frame * 4) % 64
      box(x, y, 2, 2, i % 2 ? '#ffa2c1' : '#ffffff')
      box(x + 1, y - 1, 2, 1, '#ffbdd9')
    }
  } else if (kind === 'bluesky') {
    sky('#60b6ff', '#c5f3ff')
    cloud(3 + drift, 12, 22)
    cloud(38 - drift, 22, 24)
    cloud(-8 - drift, 34, 19)
    cloud(52 + drift, 45, 17)
    soil(60)
  } else {
    sky('#202459', '#6363a8')
    for (let i = 0; i < 32; i++) box((i * 19) % 64, (i * i * 7 + 11 * i + 1) % 63, 1, 1, '#becbff')
    for (const [x, y] of [
      [7, 9],
      [18, 17],
      [38, 5],
      [10, 36],
      [55, 28],
      [50, 53],
      [23, 57],
    ]) {
      const r = Math.sin(t + x) > 0 ? 2 : 1
      box(x - r, y, r * 2 + 1, 1, '#ffe797')
      box(x, y - r, 1, r * 2 + 1, '#fff8b1')
      box(x, y, 1, 1, 'white')
    }
    const moon = [
      '...###...',
      '..##.....',
      '.###.....',
      '####.....',
      '####.....',
      '#####...#',
      '.#######.',
      '..#####..',
      '...###...',
    ]
    moon.forEach((line, y) =>
      [...line].forEach((cell, x) => {
        if (cell === '#') box(46 + x, 7 + y, 1, 1, '#fff4b0')
      }),
    )
  }
  frames.set(key, tile)
  return tile
}
