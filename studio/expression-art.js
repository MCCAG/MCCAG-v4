// A face occupies 6 × 3½ skin pixels. The eyes keep their two-pixel width.
// A quarter-pixel grid leaves room for a brow, a lid and a short mouth.
// l = brow/lid, w = sclera, i/t = iris, x = dark ink, m = lip, a = cheek.
const white = 'wwwwiiii', light = 'wwwwtttt', line = 'llllllll'
const brows = {
  level: ['.llllll.'],
  arch: ['.llllll.', 'll....ll'],
  low: ['llll....', '...llll.'],
  worry: ['.....lll', '..llll..', 'll......'],
  anger: ['lll.....', '.llll...', '...llll.', '.....lll'],
  raised: ['...lllll', 'lll.....'],
}
const eyes = {
  open: [white, white, white, white],
  bright: [line, 'wwwwhhii', 'wwwwhhii', white, white, light],
  smile: ['..llll..', '.llllll.', 'll....ll'],
  wink: ['lll.....', '..lllll.', 'llllllll', 'll......'],
  closed: ['ll....ll', '.llllll.'],
  happy: ['..llll..', '.llllll.', 'lll..lll', 'll....ll'],
  down: [line, 'wwwwwwww', white, white, light],
  tired: [line, line, white, light],
  blank: ['wwwiiiww', 'wwwiiiww', 'wwwiiiww', 'wwwiiiww'],
  sad: [line, white, white, light, 'wwwhtttt'],
  tear: ['l......l', 'llllllll', '.bb.....', '.hbb....', '.hbb....', '.bb.....', '.bb.....'],
  mad: ['llll....', 'wwllll..', 'wwwwllll', white, white],
  wide: ['wwwwwwww', 'wwwiiiww', 'wwwiiiww', 'wwwiiiww', 'wwwwwwww'],
  glance: ['iiiiwwww', 'iiiiwwww', 'ttttwwww', 'ttttwwww'],
  cat: ['.llllll.', 'llwiiwwl', 'lwwiiwwl', '.wwiiww.'],
  heart: ['.rr..rr.', 'rphrrprr', 'rprrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rddr..', '...dd...'],
  star: ['....g....', '...gyg...', '...yyy...', 'gyyyyyyyg', '.gyhhyyg.', '..yyyyy..', '..yygyy..', '.gg...gg.'],
  shades: ['kkkkkkkkkk', 'kbbjkkkkkk', 'kbjkkkkkkk', 'kjkkkkkkjk', '.kkkkkkkk.', '..kkkkkk..'],
  dizzy: ['ll....ll', 'lll..lll', '..llll..', '..llll..', 'lll..lll', 'll....ll'],
}
const mouths = {
  smile: ['mm......mm', '.mmmmmmmm.'],
  soft: ['m....m', '.mmmm.'],
  laugh: ['xxxxxxxxxxxx', '.hhhhhhhhhh.', '.xxxxxxxxxx.', '..xxppppxx..', '...mppppm...'],
  teeth: ['mmmmmmmmmmmm', '.mhhhhhhhhm.', '..mhhhhhhm..', '...mmmmmm...'],
  tiny: ['mmmm'],
  line: ['mmmmmm'],
  yawn: ['.mm.', 'mxxm', 'mxxm', '.mm.'],
  o: ['.mmmm.', 'mxxxxm', 'mxxxxm', '.mppm.'],
  frown: ['..mmmm..', 'mm....mm'],
  cry: ['.mmmmmm.', 'mxhhhhxm', 'mm....mm'],
  cat: ['m...mm...m', '.mmm..mmm.'],
  pout: ['.mmmm.', '..ppmm', '.mmmm.'],
  slant: ['......mm', 'mmmmmmm.'],
  nervous: ['.mmmmmm.', 'mm....mm'],
  dizzy: ['..mm....mm', 'mm..mmmm..'],
}
// Eye and brow positions use the same origin on both sides. The right side
// mirrors the left unless the expression specifically looks in one direction.
const looks = {
  bright: ['bright', 3, 'level'],
  smile: ['smile', 5, 'arch', 'smile'],
  wink: ['wink', 4, 'low', 'smile', 'open', 'arch'],
  laugh: ['happy', 3, 'arch', 'laugh'],
  grin: ['open', 4, 'arch', 'teeth'],
  shy: ['down', 4, 'level', 'tiny'],
  closed: ['closed', 6, 'level'],
  sleepy: ['tired', 5, 'worry', 'yawn'],
  blank: ['blank', 4, null, 'line'],
  sad: ['sad', 4, 'worry', 'frown'],
  cry: ['tear', 5, 'worry', 'cry'],
  mad: ['mad', 4, 'anger', 'line'],
  wow: ['wide', 3, 'arch', 'o'],
  love: ['heart', 2, null, 'soft'],
  stars: ['star', 0, null, 'teeth'],
  cat: ['cat', 4, 'arch', 'cat'],
  cool: ['shades', 3, null, 'slant'],
  pout: ['glance', 4, 'low', 'pout', 'open'],
  smug: ['open', 4, 'raised', 'slant', 'tired', 'level'],
  sweat: ['open', 5, 'worry', 'nervous', 'glance'],
  dizzy: ['dizzy', 3, null, 'dizzy'],
}

export function drawExpression(g, id, palettes, customBrow) {
  function put(rows, x, y, mirror = false) {
    const colors = palettes[+mirror]
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j]
      for (let i = 0; i < row.length; i++) {
        const color = colors[row[i]]
        if (!color) continue
        g.fillStyle = color
        g.fillRect(mirror ? 23 - x - i : x + i, y + j, 1, 1)
      }
    }
  }
  // These two shapes retain their V4.7 alignment and native colour choices.
  if (id === 'classic' || id === 'glance') {
    for (const right of [false, true]) {
      if (id === 'classic') {
        if (customBrow) put([line, line], 0, 0, right)
        put(eyes.open, 0, 4, right)
      } else {
        put([line, line], 0, 2, right)
        put(Array(4).fill(right ? white : 'iiiiwwww'), 0, 4, right)
        put(Array(4).fill(right ? light : 'ttttwwww'), 0, 8, right)
      }
    }
    return
  }
  const [left, y, brow, mouth, right = left, rightBrow = brow] = looks[id]
  for (const flip of [false, true]) {
    const b = flip ? rightBrow : brow
    if (b) put(brows[b], 0, 0, flip)
    const eye = eyes[flip ? right : left]
    put(eye, 0, y, flip)
    if (id === 'shy' || id === 'pout') put(['aaaaaa', '.aaaa.'], 0, 10, flip)
    if (id === 'cat') put(['aaaa', '....', 'aaa.'], 0, 9, flip)
  }
  if (id === 'cool') put(['kkkk', 'kkkk'], 10, 4)
  if (id === 'sweat') put(['..b.', '.bbb', 'bhbb', 'bhbb', '.bb.'], 20, 1)
  if (mouth) {
    const rows = mouths[mouth]
    put(rows, Math.floor((24 - rows[0].length) / 2), 13 - rows.length)
  }
}
