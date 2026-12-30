export const backgrounds = [
  '#649df7', '#7c6ed9', '#40baae', '#e78759', '#ed7596', '#597496',
  '#e4ab4c', '#5fba78', '#83cfee', '#f3a688', '#bc97e3', '#273956',
]
// Base, light, shade and face ink.
export const coats = [
  ['#fffaf0', '#ffffff', '#e6d9cf', '#373147'],
  ['#343440', '#515361', '#232232', '#fff6df'],
  ['#ea982e', '#ffc358', '#c66b25', '#482f32'],
  ['#ffe493', '#fff2bf', '#efba62', '#46313c'],
  ['#bcc9d8', '#e0e8f1', '#8595ac', '#293649'],
  ['#855337', '#a86d4a', '#5a392e', '#fff2dc'],
  ['#f28a53', '#ffb376', '#c65732', '#452835'],
  ['#e1b387', '#f9d5ab', '#b07f5a', '#46313c'],
  ['#f8b2cc', '#ffdae7', '#d57ca0', '#552946'],
  ['#bcb0f0', '#e0d7ff', '#8f7bcc', '#392f5d'],
  ['#93dcca', '#c5f6e8', '#55ae99', '#223f4a'],
  ['#8dc8f5', '#c3e6ff', '#578fc8', '#27344e'],
]

// Left halves of 16px sprites. Each row is mirrored, then runs of the same colour
// become a single SVG path. Keep this order stable for previously saved avatars.
export const heads = [
  // Cat
  ['.aa.....','.aha....','.apaa...','.apaaaaa','.aahhahs','.aaaaaaa','aaaaeaaa','aaaaeaap','appaaada','asaawada','.aaaaaaa','..aaaaaa','...sssss'],
  // Rabbit
  ['..aaa...','..apa...','..aph...','..apa...','..apa...','..aaaaaa','.aahhhha','.aaaaaaa','.aaaeaaa','.aaaeaaa','.appaaar','.saaaaad','..aaaaaa','...sssss'],
  // Bear
  ['..aaa...','.ahhaa..','aappaaaa','aapahhhh','.aaaaaaa','.aaaaaaa','.aaaeaam','.aaaeamm','.appammd','.aaaammm','..saaamm','...sssss'],
  // Dog
  ['..ss....','.sddaaaa','sdddaahh','sdddaaaa','sddaaaaa','sddaaeam','sddaaemd','ssdaammd','.saaammm','..saaamp','...ssssa'],
  // Fox
  ['.dd.....','.dad....','.aaha...','.apaaa..','.apaaaah','.aaaaaaa','aaaaeaaa','wwaaeaaa','.wwwaaaa','.wwwwwad','..wwwwww','...mwwww','.....mmm'],
  // Panda
  ['.dddd...','dddsdaaa','dddaaaah','.daahhaa','..aaaaaa','.aadddaa','.addwdaa','.addddaa','.pdddaad','.aaaaaaa','..aaaaaa','...sssss'],
  // Frog
  ['..aaa...','.ahhhaa.','.awwwaaa','.awiwaaa','.awwhaaa','.aaaaaaa','aappaaaa','aaaaaddd','aaaaddaa','.aaaaaaa','..smmmmm','...sssss'],
  // Chick
  ['......a.','.....aha','....aaaa','..aahhhh','..aaaaaa','.aaaaaaa','.aaaeaaa','.aaaeaao','.appaooo','.aaaaaar','..aaaaaa','...sssss'],
  // Piglet
  ['.aaa....','.apaaaaa','.appahhh','..aaaaaa','..aaaaaa','.aaaeaaa','.aaaeapp','.apppppp','.aappdpp','.aaapppp','..aaaaaa','...sssss'],
  // Koala
  ['.aaaa...','aahhaaaa','appaaahh','appaaaaa','appaaaaa','aaaeaaad','.saeaadd','..apaadd','..aaaaad','...aaaaa','....ssss'],
  // Hamster
  ['..aaa...','.aapaa..','.apaaahh','..aaaaaa','.aaaaaaa','.aaaeaam','aaaaeamm','maaaammp','mppmmmmn','mmmmmnnw','.mmmmmmw','..mmmmmm'],
  // Penguin
  ['....aaaa','...aahhh','..aaaaaa','..aammma','.aammmmm','.ammmimm','.ammmimm','.ampmmoo','.ampmmmr','.aammmmm','..smmmmm','...ssmmm'],
]
export const legacy = 8
export const count = heads.length * coats.length * backgrounds.length
// Keep old codes stable. Additional colours occupy new blocks of four coats.
const block = 4
export function pack(head, coat, bg) {
  const style = (Math.floor(coat / block) * heads.length + head) * block + coat % block
  return legacy + style * backgrounds.length + bg
}
export function parts(code) {
  if (code < legacy) return [code % 4, code < 4 ? 0 : 1, code]
  const n = code - legacy
  const style = Math.floor(n / backgrounds.length)
  const group = Math.floor(style / block)
  return [group % heads.length, Math.floor(group / heads.length) * block + style % block, n % backgrounds.length]
}
const silhouettes = heads.map(rows => {
  const paths = {}
  const top = Math.floor((16 - rows.length) / 2)
  rows.forEach((half, i) => {
    const row = half + [...half].reverse().join('')
    for (const run of row.matchAll(/([a-z])\1*/g)) {
      const n = run[0].length
      paths[run[1]] = (paths[run[1]] || '') + 'M' + run.index + ' ' + (top + i) + 'h' + n + 'v1h-' + n + 'z'
    }
  })
  return Object.entries(paths)
})

function sprite(size) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size)
  svg.classList.add('cm-avatar')
  function paint(d, fill) {
    const path = document.createElementNS(ns, 'path')
    path.setAttribute('fill', fill)
    path.setAttribute('d', d)
    svg.append(path)
  }
  return { svg, paint }
}
function original(n) {
  const ears = [
    'M1 1h3v3H1zM8 1h3v3H8z',
    'M2 0h2v4H2zM8 0h2v4H8z',
    'M2 1h2v2H2zM8 1h2v2H8z',
    'M1 2h4v2H1zM7 2h4v2H7z',
  ]
  const {svg,paint} = sprite(12)
  paint('M0 0h12v12H0z', backgrounds[n])
  paint(ears[n % 4] + 'M2 3h8v1h1v6h-1v1H2v-1H1V4h1z', n < 4 ? '#fff8e8' : '#28374f')
  paint('M3 5h1v2H3zM8 5h1v2H8zM5 7h2v1H5z', n < 4 ? '#24324a' : '#fffdf7')
  paint('M2 8h2v1H2zM8 8h2v1H8z', '#ffa5af')
  return svg
}

export function avatar(code = 0) {
  if (!Number.isInteger(code) || code < 0 || code >= legacy + count) code = 0
  if (code < legacy) return original(code)
  const [head, coat, bg] = parts(code)
  const [a, h, s, e] = coats[coat]
  const colors = { a, h, s, e, i:'#292539', d:'#292539', w:'#ffffff', m:'#fff2d9', n:'#995543',
    p:'#fb9994', r:'#ee7951', o:'#ffb32d' }
  const {svg,paint} = sprite(16)
  paint('M0 0h16v16H0z', backgrounds[bg])
  for (const [key,path] of silhouettes[head]) paint(path, colors[key])
  return svg
}
