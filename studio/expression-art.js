// Work in the skin's front 8×8 tile. Each eye occupies two skin pixels wide,
// with half pixels only for lids, highlights and a few angled expressions.
// One left eye is mirrored on the right. Mouths occupy the two centre columns.
// l = lid or brow, w = sclera, i/t = iris and light shade, c = dark pupil.
// Keep x (ink) and h (highlights) separate from all user-selectable colours.
const eyes = {
  classic: ['....', '....', 'wwcc', 'wwcc'],
  bright: ['llll', 'llll', 'wwii', 'wwii', 'wwtt', 'wwtt'],
  glance: ['....', 'llll', 'iiww', 'iiww', 'ttww', 'ttww'],
  side: ['....', 'llll', 'wwii', 'wwii', 'wwtt', 'wwtt'],
  smile: ['....', '.ll.', 'llll', 'l..l'],
  wink: ['....', 'll..', '..ll', 'll..'],
  close: ['....', '....', '....', 'llll', 'llll'],
  sleepy: ['....', '....', '....', 'l..l', '.ll.'],
  flat: ['....', 'llll', 'llll', 'wwii', 'wwii'],
  shy: ['....', 'llll', 'wwii', 'wwtt', 'wwtt'],
  alarm: ['....', 'wwww', 'wwcc', 'wwcc', 'wwww'],
  tear: ['....', 'llll', 'llll', '.bb.', '.bh.', '.bb.', '.bb.'],
  angry: ['ll..', 'llll', '..ll', 'wwii', 'wwcc'],
  sad: ['...l', '..ll', 'll..', 'wwii', 'wwtt'],
  heart: ['.p.p.', 'rr.rr', 'rrrrr', '.rrr.', '..r..'],
  star: ['..g..', '.gyg.', 'gyyyg', '.gyg.', '..g..'],
  smug: ['..ll', 'll..', '....', 'llll', 'wwii'],
  hurt: ['....', 'll..', '.lll', '.lll', 'll..'],
  shade: ['....', 'xxxx', 'xhxx', 'hxxx', 'xxxx'],
  dazed: ['....', 'l..l', '.ll.', '.ll.', 'l..l'],
  dot: ['....', '....', '.cc.', '.cc.'],
}
const mouths = {
  grin: ['xhhx', '.xx.'],
  smile: ['x..x', '.xx.'],
  laugh: ['xrrx', '.rr.'],
  tiny: ['.xx.'],
  frown: ['.xx.', 'x..x'],
  pout: ['.xx.', '..x.'],
  round: ['.xx.', '.xx.'],
  line: ['xxxx'],
}
const art = {
  classic: ['classic'],
  bright: ['bright'],
  glance: ['glance', null, null, 'side'],
  smile: ['smile', 'smile', 'blush'],
  wink: ['wink', null, 'blush', 'bright'],
  laugh: ['hurt', 'laugh'],
  grin: ['classic', 'grin'],
  shy: ['shy', 'tiny', 'blush'],
  closed: ['close'],
  sleepy: ['sleepy', 'round'],
  blank: ['dot', 'line'],
  sad: ['sad', 'frown'],
  cry: ['tear', 'frown'],
  mad: ['angry', 'line'],
  wow: ['alarm', 'round'],
  love: ['heart', 'tiny', 'blush'],
  stars: ['star', 'laugh'],
  cat: ['smile', 'smile', 'whisker'],
  pout: ['hurt', 'pout', 'blush'],
  cool: ['shade', 'grin', 'glasses'],
  smug: ['smug', 'smile', null, 'flat'],
  dizzy: ['dazed', 'tiny'],
  sweat: ['flat', 'line', 'sweat'],
}

export function darkPupils(id) {
  const eye = art[id]?.[0]
  return eye === 'classic' || eye === 'alarm' || eye === 'dot'
}

export function drawExpression(g, id, palettes, customBrow) {
  const [left, mouth, detail, right = left] = art[id]
  const put = (pattern, x, y, flip = false) => {
    const palette = palettes[+flip]
    for (const [j, row] of pattern.entries())
      for (let i = 0; i < row.length; i++) {
        const c = palette[row[i]]
        if (!c) continue
        g.fillStyle = c
        g.fillRect(x + (flip ? row.length - i - 1 : i), y + j, 1, 1)
      }
  }
  // Plain eyes have no extra line by default. Only an explicit custom brow adds it.
  if (customBrow && left === 'classic') {
    put(['llll'], 0, 0)
    put(['llll'], 8, 0, true)
  }
  put(eyes[left], 0, 0)
  put(eyes[right], 12 - eyes[right][0].length, 0, true)
  if (detail === 'blush') put(['aaa......aaa'], 0, 5)
  if (detail === 'whisker') put(['aa........aa', 'aa........aa'], 0, 5)
  if (detail === 'glasses') put(['xxxx'], 4, 2)
  if (detail === 'sweat') put(['bb', 'bh', 'bb'], 0, 0)
  if (mouth) put(mouths[mouth], 4, 7 - mouths[mouth].length)
}
