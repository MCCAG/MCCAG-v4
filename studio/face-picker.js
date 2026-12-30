import { expressions, faceColors, faceGroups, faceRanges } from './rig-options.js'
import { faceBox, faceLayer, naturalColors, naturalTone, shiftFace, withExpression } from './expressions.js'
import { pixelContext } from './skin.js'
import { syncRange } from './dom.js'
import { rangeValue } from './range-value.js'

// Move in UV space so the handles remain accurate from any camera angle.
export function facePicker(parent, state, t, refresh, notify) {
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
    const line = make('div', 'face-range')
    const slider = make('input', 'range-slider')
    slider.type = 'range'
    const [min, max] = faceRanges[k]
    slider.min = min
    slider.max = max
    slider.step = 1
    slider.dataset.key = k
    slider.dataset.unit = '%'
    slider.setAttribute('aria-label', t('expression') + ' ' + label)
    sliders[k] = () => syncRange(slider, o[k])
    slider.oninput = () => {
      o[k] = slider.valueAsNumber
      update(true)
    }
    slider.onchange = () => refresh()
    line.append(make('span', '', label), slider, rangeValue(slider, t, notify))
    controls.append(line)
  }
  function colorInput(key) {
    const input = make('input', '')
    input.type = 'color'
    input.dataset.key = key
    input.setAttribute('aria-label', t(key))
    const apply = (quick) => {
      o[key] = input.value
      if (key === 'faceColor') o.faceManual = true
      update(quick)
    }
    input.oninput = () => apply(true)
    input.onchange = () => (o[key] === input.value ? refresh() : apply(false))
    return input
  }
  const tone = make('div', 'face-tone')
  const color = colorInput('faceColor')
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
  cover.dataset.key = 'faceCover'
  cover.checked = o.faceCover
  cover.onchange = () => {
    o.faceCover = cover.checked
    update()
  }
  wrap.append(cover, t('faceCover'))
  tone.append(wrap, auto, color)
  const colors = make('div', 'face-colors')
  const inputs = {}
  for (const key of faceColors) {
    const label = make('label', 'face-color')
    inputs[key] = colorInput(key)
    label.append(make('span', '', t(key)), inputs[key])
    colors.append(label)
  }
  const resetColors = press(
    t('faceAuto'),
    () => {
      for (const key of faceColors) o[key] = ''
      update()
    },
    'gear-remove',
  )
  auto.setAttribute('aria-label', t('faceColor') + ' · ' + t('faceAuto'))
  resetColors.setAttribute('aria-label', faceColors.map((key) => t(key)).join(' / ') + ' · ' + t('faceAuto'))
  colors.append(resetColors)
  tools.append(tone, colors)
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
  function drawIcons() {
    for (const b of grid.children)
      draw(b.querySelector('canvas'), {
        ...o,
        expression: b.dataset.expression,
        faceX: 0,
        faceY: 0,
        faceScale: 100,
      })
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
      b.append(icon, make('span', '', word))
      grid.append(b)
    }
    drawIcons()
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
  let iconKey
  function update(quick = false, initial = false) {
    for (const b of grid.children)
      b.setAttribute('aria-pressed', String(b.dataset.expression === o.expression))
    name.textContent = o.expression === 'none' ? '' : words[expressions.indexOf(o.expression)]
    name.hidden = o.expression === 'none'
    tools.hidden = o.expression === 'none'
    if (!tools.hidden) {
      const key = [o.expression, o.faceCover, o.faceManual, o.faceColor, ...faceColors.map((k) => o[k])].join('/')
      if (!initial && iconKey !== key) drawIcons()
      iconKey = key
      surfaceRatio = draw(board, o)
      Object.values(sliders).forEach((f) => f())
      back.disabled = !o.faceX && !o.faceY && o.faceScale === 100
      color.value = o.faceManual ? o.faceColor : naturalTone(face[faceLayer(face)])
      color.style.backgroundColor = color.value
      color.hidden = auto.hidden = !o.faceCover
      auto.disabled = !o.faceManual
      const defaults = naturalColors(face, o.expression)
      for (const k of faceColors) {
        inputs[k].value = o[k] || defaults[k]
        inputs[k].style.backgroundColor = inputs[k].value
      }
      resetColors.disabled = !faceColors.some((k) => o[k])
    }
    if (!initial) refresh(quick)
  }
  parent.append(tabs, grid, tools)
  update(false, true)
}
