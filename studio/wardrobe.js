// Small front embroideries, in the same 8 × 12 coordinates as a skin's torso.
// Palette order is cloth, shadow, lining, metal, trim, trousers and shoes.
const designs = {
  lion: [
    'da3741 9b2240 ffe7c6 ffca44 178d89 8d2340 9e2036',
    'scbccbcs|bcgbbgcb|bbcggcbb|gbbccbbg|bbtggtbb|bsbccbsb|cbbggbbc|ssbggbss|gggggggg|tttggttt|gggbbggg|sbsbbsbs',
  ],
  jade: [
    '269788 11616c e0ffdf f9cb73 80e2c4 184361 103656',
    'stcttcts|bbcctcbb|bbbccbbb|bbccbsbb|bctssbtb|ctbsbtgt|tbsbbbtb|bsbbbsbb|gggggggg|sssgtsss|bbctbbbt|sctbbtgt',
  ],
  fox: [
    'fff0d5 d95135 f29c52 fdd574 a32039 7d3143 592533',
    'csbbbbsc|bcsttscb|bbcsscbb|bbbccbbb|bbscsgbb|bscbgggb|scbbbgbb|cbbbbbbs|tttttttt|sssggsss|tttggttt|csbbcbsc',
  ],
  neon: [
    '302b58 181c36 9160dc 53f2f2 ff5fbc 363257 1e2040',
    'csgbbtsc|scgtgtcs|bbccccbb|bsbggbsb|bgtbbtgb|bttttttb|bbttttbb|sbbttbbs|bsbbbbsb|csgbbtsc|bccccccb|gggggggg',
  ],
  berry: [
    'ff9cae e8597e fff0e2 ffd15c 62be83 ffe2d7 b94062',
    'ccsccscc|bccssccb|bbccccbb|bbbttbbb|bbsttsbb|bsgssgsb|bssgsssb|bbssgsbb|cbbssbbc|sccbbccs|cbccccbc|ccsccscc',
  ],
  dino: [
    '53bd87 187762 e5ffb7 f9b744 309e80 3cad7d 287e6d',
    'tsbbbbst|bbsccsbb|bbccccbb|bccccccb|bccttccb|bccccccb|bccccccb|bccttccb|bccccccb|bbccccbb|tbbccbbt|sttbbtts',
  ],
  penguin: [
    '253f65 142741 fffbed ffc356 f15d47 1c3151 dd7121',
    'tttttttt|ggttggtt|tttttttt|btgccccb|sttccccs|bggccccb|bccccccb|sttccccs|bggccccb|bccccccb|sbccccbs|bsbccbsb',
  ],
  bee: [
    'ffd053 573549 fff6d9 f1913e 83c487 5b374b 37243d',
    'bccttccb|bbcttcbb|ggbbbbgg|ssssssss|ssssssss|bbccbbbb|bbccttbb|ssstccss|sssbccss|gbbbbbbg|bbbbbbbb|ssssssss',
  ],
  detective: [
    'b68050 694330 ffe4ae e4ae67 a03632 55414a 55302a',
    'gsccccsg|bgsccsgb|sbgttgbs|gsbgtbsg|bgsbgsgb|bbbsgbbb|gsgsgsgs|bgbsbgbb|bsbggbsb|sssggsss|bbssbbgb|gsbbgbsg',
  ],
  pilot: [
    '935133 573141 f8d696 f7bd56 40bac4 364661 46283a',
    'cccbbccc|bccssccb|bbcscbbb|sbbgbbbs|tsbgsbtt|btsgsbbb|bbtgsbgg|bbsgtsbb|bssgbtsb|sssggsss|bbbgsbbt|cccbbccc',
  ],
  sakura: [
    'f496af b24f7d fff7eb fdd56d 8e427a 823963 9d455f',
    'scbbbbcs|bbcbbcsb|bcbccsbb|cgcscbbc|bcscbbcg|bscbbbbc|scbbbcbb|tttttttt|sssggsss|cttggttc|gcbscbcb|cbscbcgc',
  ],
  cosmos: [
    '3b3587 251d54 e3daff ffd66a 79d5ed 272052 44307c',
    'gcbbbbcg|bgcbbctb|bbgcctbb|sbbggbbs|bbggggbb|gbbggbbg|bbbgbtbb|bbgbtbtb|bgbsbtbg|gggttggg|sssggsss|bgbsstbb',
  ],
}
for (const [key, [palette, pattern]] of Object.entries(designs)) {
  const colors = palette.split(' ').map((c) => '#' + c)
  designs[key] = { colors, rows: pattern.split('|') }
}
export function garmentFace(ctx, name, kind, side, w, h) {
  const {
    colors: [b, s, c, g, t, trousers, shoes],
    rows,
  } = designs[name]
  const rect = (color, x, y, width, height) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, width, height)
  }
  const band = (color, y, height = 1) => rect(color, 0, y, w, height)
  const center = (color, y) => rect(color, 1, y, w - 2, 1)
  const top = side === 'top',
    bottom = side === 'bottom'
  const front = side === 'front',
    back = side === 'back'
  const stripes = name === 'bee' || name === 'neon'
  if (kind === 'boots') {
    if (top) return
    if (bottom) return band(s, 0, h)
    band(shoes, 8, 4)
    band(name === 'penguin' ? g : c, 8)
    band(s, 11)
    if (front) center(name === 'neon' ? t : g, 9)
    if (!back) rect(name === 'penguin' ? g : b, 0, 10, 1, 1)
    return
  }
  if (kind === 'leggings') {
    band(trousers, 0, h)
    if (top || bottom) return
    band(s, 0)
    if (!back) {
      if (side === 'right') {
        rect(b, 0, 0, 1, 8)
        rect(g, 0, 1, 1, 2)
      }
      if (front) {
        rect(b, 0, 0, 1, 4)
        rect(s, 0, 4, 1, 2)
        if (name === 'sakura' || name === 'jade' || name === 'fox') {
          band(b, 0, 5)
          band(c, 4)
          rect(t, 0, 1, 1, 3)
          rect(g, 1, 2, 1, 1)
        }
      }
    }
    if (stripes) band(name === 'bee' ? b : t, 6)
    return
  }
  if (bottom && kind === 'sleeve') return
  if (top || bottom) return band(top ? b : s, 0, h)
  if (kind === 'sleeve') {
    band(b, 0, 10)
    band(s, 0)
    if (stripes) {
      band(s, 3, 2)
      band(name === 'neon' ? t : s, 7, 2)
    } else {
      band(name === 'penguin' || name === 'dino' ? s : b, 6)
      band(name === 'pilot' || name === 'sakura' ? c : s, 7)
      if (side === 'right') {
        center(t, 2)
        center(g, 3)
        if (name === 'sakura' || name === 'berry') band(c, 4)
      }
      if (name === 'detective') for (const y of [1, 4, 6]) band(g, y)
    }
    band(name === 'bee' ? g : c, 9)
    if (front) center(name === 'neon' ? g : s, 8)
    return
  }
  band(b, 0, h)
  if (front) {
    const inks = { b, s, c, g, t }
    for (const [y, line] of rows.entries())
      for (const [x, key] of [...line].entries()) rect(inks[key], x, y, 1, 1)
    return
  }
  band(s, 0)
  band(s, 9)
  if (stripes) for (const y of [3, 7]) band(s, y, 2)
  if (back) {
    if (name === 'bee') {
      for (const x of [1, 5]) rect(c, x, 1, 2, 5)
      rect(c, 2, 6, 4, 1)
    } else if (name === 'sakura' || name === 'fox') {
      rect(t, 0, 7, 8, 3)
      rect(c, 1, 6, 2, 5)
      rect(c, 5, 6, 2, 5)
      rect(g, 3, 7, 2, 2)
    } else if (name === 'dino') {
      for (const y of [0, 4, 8]) rect(g, 3, y, 2, 3)
    } else {
      band(c, 1)
      rect(s, 2, 2, 4, 2)
      rect(g, 3, 4, 2, 1)
      rect(t, 3, 5, 2, 1)
    }
  }
}
