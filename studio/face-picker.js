import { expressions, faceGroups, faceRanges } from './rig-options.js'
import { faceBox, faceLayer, naturalTone, shiftFace, withExpression } from './expressions.js'
import { pixelContext } from './skin.js'

// Move in UV space so the handles remain accurate from any camera angle.
export function facePicker(parent, state, t, refresh) {
  const o = state.all.rig
  const words = t('expressionNames')
  const make = (tag, cls, text = '') => {
    const n = document.createElement(tag)
    n.className = cls
    n.textContent = text
    return n
  }
  const press = (text, fn, cls = '') => {
    const b = make('button', cls, text)
    b.type = 'button'
    b.onclick = fn
    return b
  }
  const tabs = make('div', 'options face-tabs')
  tabs.style.setProperty('--cols', faceGroups.length)
  const grid = make('div', 'emotion-grid')
  grid.setAttribute('role', 'group')
  grid.setAttribute('aria-label', t('expression'))
  const name = make('output', 'expression-name')
  parent.querySelector('summary').append(name)
  const tools = make('div', 'face-adjust')
  const board = make('canvas', 'face-board')
  board.width = board.height = 192
  board.setAttribute('aria-label', t('dragFace'))
  board.title = t('dragFace')
  const controls = make('div', 'face-position')
  const side = make('div', 'face-row')
  side.append(board, controls)
  const hint = make('div', 'face-help', t('dragFace'))
  const back = press(
    t('faceReset'),
    () => {
      Object.assign(o, { faceX: 0, faceY: 0, faceScale: 100 })
      update()
    },
    'gear-remove',
  )
  const row = make('div', 'rowHead')
  row.append(hint, back)
  tools.append(row, side)
  const sliders = {}
  for (const [k, label] of [
    ['faceX', 'X'],
    ['faceY', 'Y'],
    ['faceScale', t('faceScale')],
  ]) {
    const line = make('label', 'face-range')
    const slider = make('input', 'range-slider')
    slider.type = 'range'
    const [min, max] = faceRanges[k]
    slider.min = min
    slider.max = max
    slider.step = 1
    slider.dataset.key = k
    slider.setAttribute('aria-label', t('expression') + ' ' + label)
    const text = make('output', '')
    sliders[k] = () => {
      slider.value = o[k]
      slider.style.setProperty('--pc', (100 * (o[k] - slider.min)) / (slider.max - slider.min) + '%')
      text.textContent = o[k] + '%'
    }
    slider.oninput = () => {
      o[k] = slider.valueAsNumber
      update(true)
    }
    slider.onchange = () => refresh()
    line.append(make('span', '', label), slider, text)
    controls.append(line)
  }
  const tone = make('div', 'face-tone')
  const color = make('input', '')
  color.type = 'color'
  color.setAttribute('aria-label', t('faceColor'))
  color.oninput = () => {
    o.faceColor = color.value
    o.faceManual = true
    update(true)
  }
  color.onchange = () => refresh()
  const auto = press(
    t('faceAuto'),
    () => {
      o.faceManual = false
      update()
    },
    'gear-remove',
  )
  const wrap = make('label', 'check-face')
  const cover = make('input', '')
  cover.type = 'checkbox'
  cover.checked = o.faceCover
  cover.onchange = () => {
    o.faceCover = cover.checked
    update()
  }
  wrap.append(cover, t('faceCover'))
  tone.append(wrap, auto, color)
  tools.append(tone)
  const face = state.skin.parts(o.arms, o.layer, o.coat).head.front
  function draw(target, opts) {
    const { base, outer } = opts.expression === 'none' ? face : withExpression(face, opts)
    const ctx = pixelContext(target)
    const n = target.width
    ctx.clearRect(0, 0, n, n)
    const ratio = outer ? 8 / (o.voxelLayer ? 9.5 : 9) : 1
    const edge = Math.round((n / 2) * (1 - ratio))
    ctx.drawImage(base, edge, edge, n - 2 * edge, n - 2 * edge)
    if (outer) ctx.drawImage(outer, 0, 0, n, n)
    return faceLayer(face) === 'outer' ? 1 : ratio
  }
  function show(group) {
    for (const b of tabs.children) b.setAttribute('aria-pressed', +b.dataset.faces === group)
    grid.replaceChildren()
    for (const id of faceGroups[group]) {
      const word = words[expressions.indexOf(id)]
      const b = press('', () => {
        o.expression = id
        update()
      })
      b.dataset.expression = id
      b.title = word
      b.setAttribute('aria-label', word)
      b.setAttribute('aria-pressed', o.expression === id)
      const icon = make('canvas', '')
      icon.width = icon.height = 76
      icon.setAttribute('aria-hidden', 'true')
      draw(icon, {
        ...o,
        expression: id,
        faceCover: true,
        faceManual: false,
        faceX: 0,
        faceY: 0,
        faceScale: 100,
      })
      b.append(icon, make('span', '', word))
      grid.append(b)
    }
  }
  for (const [index, label] of t('faceGroups').entries()) {
    const b = press(label, () => show(index))
    b.dataset.faces = index
    tabs.append(b)
  }
  show(
    Math.max(
      0,
      faceGroups.findIndex((list) => list.includes(o.expression)),
    ),
  )
  let drag
  let surfaceRatio = 1
  const point = (e) => {
    const r = board.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(
      (v) => (v - 0.5) / surfaceRatio + 0.5,
    )
  }
  board.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    e.preventDefault()
    board.setPointerCapture(e.pointerId)
    const [x, y] = point(e),
      r = faceBox(o)
    drag = { x: x - r.x, y: y - r.y, id: e.pointerId }
  }
  board.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const [x, y] = point(e)
    shiftFace(o, x - drag.x, y - drag.y)
    update(true)
  }
  board.onlostpointercapture = () => {
    drag = null
    refresh()
  }
  function update(quick = false, initial = false) {
    for (const b of grid.children)
      b.setAttribute('aria-pressed', String(b.dataset.expression === o.expression))
    name.textContent = words[expressions.indexOf(o.expression)]
    tools.hidden = o.expression === 'none'
    if (!tools.hidden) {
      surfaceRatio = draw(board, o)
      Object.values(sliders).forEach((f) => f())
      back.disabled = !o.faceX && !o.faceY && o.faceScale === 100
      color.value = o.faceManual ? o.faceColor : naturalTone(face[faceLayer(face)])
      color.style.backgroundColor = color.value
      color.hidden = auto.hidden = !o.faceCover
      auto.disabled = !o.faceManual
    }
    if (!initial) refresh(quick)
  }
  parent.append(tabs, grid, tools)
  update(false, true)
}
