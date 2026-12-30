import { editorTip } from './content.js'
import { element, button, syncRange } from './dom.js'
import { rangeValue } from './range-value.js'
import { itemPicker } from './item-picker.js'
import { poseControls } from './pose-controls.js'
import { menu } from './menus.js'
import {
  defaults,
  models,
  backgroundColors,
  backgroundLimit,
  backgroundScale,
  patterns,
  spritePoses,
  moves,
  stills,
  presets,
  joints,
  setView,
} from './quick.js'

import { viewGroups, outlineRange, stripeRange } from './rig-options.js'
import { poseTiles } from './pose-tiles.js'
import { equipmentPicker } from './equipment-picker.js'

// Static and live modes use the same controls and parameter state.
function strip(group, index = 0, count = 1) {
  const node = element('i', 'still-tile')
  node.setAttribute('aria-hidden', 'true')
  const url = new URL('Resources/Previews/editor/' + group + '.webp', document.baseURI)
  if (group === 'rig') url.searchParams.set('views', count + '-48')
  if (group === 'sprite') url.searchParams.set('poses', '45-grid')
  node.style.backgroundImage = globalThis.MCCAG_OFFLINE ? 'var(--sheet-' + group + ')' : 'url("' + url.href + '")'
  node.style.backgroundSize = count * 100 + '% 100%'
  node.style.backgroundPosition = (count === 1 ? 0 : (index * 100) / (count - 1)) + '% center'
  return node
}
export function editor(root, state, t, refresh, notify, keep = false) {
  const { render, paint, patternTile } = state.engine || {}
  const { skin, model, tab } = state,
    o = state.all[model]
  const scroller = root.closest('.settings-body')
  const scroll = keep ? scroller.scrollTop : 0
  const opened = keep ? [...root.querySelectorAll('details[open]')].map((n) => n.dataset.id) : []
  const oldGrid = root.querySelector('.sampleGrid.scroll')
  const offset = keep && oldGrid?.dataset.mode === String(o.animate) ? oldGrid.scrollTop : 0
  state.tipObserver?.disconnect()
  scroller.querySelector('.model-tip-space')?.remove()
  state.sampleObserver?.disconnect()
  delete state.sampleObserver
  state.poseTiles?.close()
  delete state.poseTiles
  if (state.rigTiles?.skin !== skin) delete state.rigTiles
  root.replaceChildren()
  let parent = root
  const redraw = () => {
    // Imports replace the whole pose. Only paint the pose and skin still selected.
    const active = state.all[model]
    if (model === 'rig' && skin && !active.onlyHead) {
      state.prepareRig(active).then((ready) => {
        if (ready && state.skin === skin && state.model === model && state.all[model] === active) refresh()
      })
    } else refresh()
    editor(root, state, t, refresh, notify, true)
  }
  function field(title) {
    const wrap = element('div', 'field')
    if (title) wrap.append(element('div', 'rowHead', title))
    parent.append(wrap)
    return wrap
  }
  function group(id, callback) {
    const prev = parent
    const details = element('details')
    details.dataset.id = id
    details.open = opened.includes(id)
    details.append(element('summary', '', t(id)))
    parent.append(details)
    const build = () => {
      parent = details
      try {
        callback()
      } finally {
        parent = prev
      }
    }
    // Avoid constructing 40 item tiles and binding their listeners for a closed panel.
    if (!['tools', 'armor', 'expression'].includes(id) || details.open) build()
    else {
      const onOpen = () => {
        if (!details.open) return
        details.removeEventListener('toggle', onOpen)
        build()
      }
      details.addEventListener('toggle', onOpen)
    }
  }
  function pick(title, items, value, onChange, cols = items.length) {
    const area = field(title)
    const grid = element('div', 'options')
    grid.style.setProperty('--cols', cols)
    for (const [key, name] of items)
      grid.append(
        button(
          name,
          () => {
            onChange(key)
            redraw()
          },
          value === key,
        ),
      )
    if (title) area.classList.add('choice-row')
    area.append(grid)
    return area
  }
  function options(name, values, title = t(name)) {
    return pick(
      title,
      values.map((v) => [v, t(v)]),
      o[name],
      (v) => (o[name] = v),
    )
  }
  function facing() {
    pick(
      t('facing'),
      [
        ['right', t('right')],
        ['left', t('left')],
      ],
      o.mirror ? 'left' : o.facing,
      (value) => {
        o.facing = value
        // Only imported legacy 2D codes still flip the completed picture.
        if (model === 'side') o.mirror = false
      },
    )
  }
  function useCaptionLayout() {
    delete o.legacyCaption
    delete o.percentCaption
    o.captionY = 0
  }
  function slider(key, label, min, max, unit = '%', step = 1, ref = o, index = key) {
    const node = field(label),
      input = element('input')
    node.classList.add('dialog-row')
    input.className = 'range-slider'
    input.type = 'range'
    input.min = min
    input.max = max
    input.step = step
    input.dataset.unit = unit
    input.dataset.key = key
    input.setAttribute('aria-label', label)
    node.append(input, rangeValue(input, t, notify))
    syncRange(input, ref[index])
    input.oninput = () => {
      if (key === 'captionGap') useCaptionLayout()
      ref[index] = Number(input.value)
      syncRange(input, input.value)
      // The whole-model size is also available beside the rotation axes.
      if (model === 'rig' && key === 'scale')
        for (const peer of root.querySelectorAll('input[data-key="scale"]'))
          if (peer !== input) syncRange(peer, input.value)
      refresh(true)
    }
    input.onchange = () => {
      refresh()
      if (model === 'rig') state.poseTiles?.draw()
    }
    return input
  }
  function toggle(name, label = t(name), rebuild = false) {
    const outer = element('label', 'toggle', label),
      input = element('input')
    input.type = 'checkbox'
    input.checked = o[name]
    input.dataset.key = name
    input.onchange = () => {
      o[name] = input.checked
      if (name === 'onlyHead' && o.view < 6) o.view = (o.view % 3) + (o.onlyHead ? 0 : 3)
      if (rebuild) redraw()
      else {
        refresh()
        if (model === 'rig') state.poseTiles?.draw()
      }
    }
    outer.append(input)
    parent.append(outer)
  }
  function color(parent, label, value, callback, key) {
    const input = element('input')
    input.type = 'color'
    if (key) input.dataset.key = key
    input.value = value
    input.style.backgroundColor = value
    input.setAttribute('aria-label', label)
    input.oninput = () => {
      input.style.backgroundColor = input.value
      callback(input.value)
      refresh(true)
    }
    input.onchange = redraw
    parent.append(input)
  }
  function select(label, values, names, value, set) {
    const node = field(label),
      sel = element('select')
    values.forEach((value, i) => sel.add(new Option(names[i], value)))
    sel.value = value
    sel.dataset.key = 'joint'
    sel.setAttribute('aria-label', label)
    sel.onchange = () => {
      set(sel.value)
      redraw()
    }
    node.classList.add('part-field')
    node.append(sel)
    menu(sel)
    return node
  }
  function uploadBackground(assign) {
    const node = field(),
      b = button(t('dialog-minimal-upload-background'), () => input.click()),
      input = element('input')
    b.className = 'drop'
    input.type = 'file'
    input.hidden = true
    input.accept = 'image/png,image/jpeg,image/webp,image/gif,image/bmp'
    input.onchange = async () => {
      if (!input.files.length) return
      try {
        const { localFile } = state.engine || (await import('./engine.js'))
        const file = await localFile(input.files[0], 'bg')
        if (state.all[model] === o) {
          assign(file)
          if (state.model === model && state.tab === tab) redraw()
          notify(t('backgroundUploaded'))
        }
      } catch (e) {
        notify(t(e.message) ?? t('fileError'), true, false, 'file')
      }
      input.value = ''
    }
    node.append(b, input)
  }
  function samples(title, ids, names, selected, mutate, isList = false) {
    const head = element('div', 'rowHead', title)
    const current = names[ids.indexOf(selected)]
    if (current) head.append(element('output', '', current))
    const grid = element('div', 'sampleGrid' + (isList ? ' scroll' : ''))
    grid.dataset.mode = String(o.animate)
    if (title) parent.append(head)
    parent.append(grid)
    function drawSample(c, id) {
      const preview = { ...o, caption: '', scale: 100, dx: 0, dy: 0, raItem: 'none', laItem: 'none' }
      mutate(preview, id)
      paint(
        c,
        render(skin, model, preview, c.width, {
          phase: id === 'turn' ? 0.15 : 0.23,
          transparent: true,
          quick: true,
          thumb: true,
        }),
      )
    }
    // Personal skins need live thumbnails. Keep one extra row ready for scrolling.
    let observer
    if (isList && skin && !state.usingSample && typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting || !target.isConnected) continue
          observer.unobserve(target)
          drawSample(target, target.parentNode.dataset.choice)
        }
      }, { root: grid, rootMargin: '64px 0px' })
      state.sampleObserver = observer
    }
    for (const [i, id] of ids.entries()) {
      const tile = model === 'rig' ? id : i
      const b = button(
        '',
        () => {
          mutate(o, id)
          state.phase = 0
          for (const btn of grid.children) btn.setAttribute('aria-pressed', btn === b)
          if (title) head.querySelector('output').textContent = names[i]
          if (model === 'rig') redraw()
          else refresh()
        },
        id === selected,
      )
      let c
      if (model === 'rig' && skin && !state.poseTiles.basic()) {
        c = element('i', 'pose-loading')
        c.setAttribute('aria-hidden', 'true')
      } else if (model === 'rig' || !skin || state.usingSample)
        c = strip(
          model === 'chibi' ? (o.animate ? 'moves' : 'stills') : model,
          tile,
          model === 'rig' ? presets.length : ids.length,
        )
      else {
        c = element('canvas')
        c.width = c.height = 128
        if (observer) observer.observe(c)
        else drawSample(c, id)
      }
      b.className = 'sample'
      b.title = names[i]
      b.dataset.choice = String(id)
      b.append(c, element('span', '', names[i]))
      grid.append(b)
    }
    if (isList) {
      grid.scrollTop = offset
      const active = grid.querySelector('[aria-pressed=true]')
      if (!offset && active) {
        const diff = active.getBoundingClientRect().bottom - grid.getBoundingClientRect().bottom
        if (diff > 0) grid.scrollTop = diff + 5
      }
    }
  }
  function scale() {
    slider('scale', t('dialog-minimal-image-scale'), model === 'rig' ? 30 : 45, model === 'rig' ? 250 : 155)
  }
  function shadow() {
    slider('shadow', t('dialog-minimal-shadow-depth'), 0, 100)
  }
  function bodyShading() {
    pick(
      t('dialog-side-shadow-rendering'),
      [
        [true, t('dialog-side-enable')],
        [false, t('dialog-side-disable')],
      ],
      o.texture,
      (v) => (o.texture = v),
    )
  }
  function layers() {
    options('arms', ['auto', 'wide', 'slim'])
    options('layer', ['raised', 'flat', 'off'])
    if (!skin?.old) toggle('coat')
  }
  function stroke() {
    const area = element('div', 'rowHead', t('border'))
    color(area, t('ink'), o.ink, (v) => (o.ink = v))
    parent.append(area)
    pick(
      '',
      [0, 1, 2].map((v) => [v, v + ' px']),
      o.border,
      (v) => (o.border = v),
    )
  }
  function swatches(list, current, update, radial = false) {
    const node = field(t('dialog-minimal-preset-colors')),
      grid = element('div', 'swatches')
    node.classList.add('palette-row')
    for (const val of list) {
      const b = button(
        '',
        () => {
          update(val)
          redraw()
        },
        val.join() === current.join(),
      )
      b.style.background =
        val.length === 1
          ? val[0]
          : radial
            ? `repeating-conic-gradient(from 11.25deg, ${val[0]} 0 22.5deg, ${val[1]} 22.5deg 45deg)`
            : 'linear-gradient(to right,' + val.join(',') + ')'
      b.title = val.join(' / ')
      b.setAttribute('aria-label', b.title)
      grid.append(b)
    }
    node.append(grid)
  }
  function applyBackground(style) {
    if (o.bgStyle !== style) {
      o.savedColors ??= {}
      if (o.bgStyle !== 'pattern') o.savedColors[o.bgStyle] = o.colors
      if (style !== 'pattern') o.colors = o.savedColors[style] ?? [...backgroundColors[style][0]]
      o.bgStyle = style
    }
    o.image = null
    if (o.shape === 'clear') o.shape = model === 'sprite' ? 'circle' : 'square'
    o.bgScale = backgroundScale(o)
  }
  function patternPicker() {
    const grid = element('div', 'patterns')
    for (const kind of patterns) {
      const b = button(
        '',
        () => {
          o.pattern = kind
          redraw()
        },
        o.pattern === kind,
      )
      b.dataset.pattern = kind
      const thumb = skin ? element('canvas') : strip('patterns', patterns.indexOf(kind), patterns.length)
      if (skin) {
        thumb.width = thumb.height = 64
        thumb.getContext('2d').drawImage(patternTile(kind), 0, 0)
      }
      b.append(thumb, element('span', '', t(kind)))
      grid.append(b)
    }
    field().append(grid)
  }
  function bg() {
    const style = o.bgStyle
    options('shape', ['square', 'circle', 'clear'], t('bg')).dataset.activity = 'shape'
    if (o.shape !== 'clear') {
      const styles = ['solid', 'gradient', 'radial', 'pattern']
      const stylesField = pick(
        t('bgStyle'),
        styles.map((k) => [k, t(k)]),
        o.image ? null : style,
        applyBackground,
      )
      stylesField.classList.add('bg-styles')
      stylesField.dataset.activity = 'style'
      if (!o.image) {
        if (style === 'pattern') patternPicker()
        else {
          swatches(
            backgroundColors[style],
            o.colors,
            (value) => {
              o.colors = [...value]
            },
            style === 'radial',
          )
          const line = element('div', 'toggle', t('dialog-minimal-select-color'))
          const row = element('div', 'inline')
          o.colors.forEach((v, i) => color(row, t('color') + ' ' + (i + 1), v, (c) => (o.colors[i] = c)))
          line.append(row)
          parent.append(line)
          if (style === 'radial') {
            slider('count', t('dialog-vintage-background-stripes'), ...stripeRange, '', 2)
            slider('vignette', t('dialog-vintage-vignette-depth'), 0, 100)
          }
        }
      }
      if (o.image || style === 'gradient' || style === 'radial') {
        slider(o.image ? 'imageAngle' : 'angle', t('dialog-minimal-tilt-angle'), 0, 360, '°')
      }
      const max = backgroundLimit(o)
      o.bgScale = backgroundScale(o)
      if (max !== null) slider('bgScale', t('bgScale'), 25, max)
    }
    uploadBackground((v) => {
      o.image = v
      o.imageAngle = 0
      o.bgScale = 100
      if (o.shape === 'clear') o.shape = model === 'sprite' ? 'circle' : 'square'
    })
    if (o.image && o.shape !== 'clear')
      parent.append(
        button(t('remove'), () => {
          o.image = null
          redraw()
        }),
      )
  }
  function framing(body) {
    pick(
      t('dialog-minimal-generation-mode'),
      [
        [body, t(body === 'full' ? 'avatar-full' : 'avatar-half')],
        ['head', t('avatar-head')],
      ],
      o.type,
      (v) => (o.type = v),
    )
  }
  function rotations() {
    group('rotateParts', () => {
      const axes = [['turnHead', 1]]
      if (o.type !== 'head') axes.push(['turnLA', 3], ['turnRA', 4])
      if (model === 'minimal' && o.type === 'full') axes.push(['turnLL', 5], ['turnRL', 6])
      for (const [key, i] of axes) slider(key, t('jointNames')[i], -180, 180, '°')
    })
  }
  function tools() {
    const id = state.hand || 'la',
      key = id + 'Item'
    itemPicker(parent, state, t, id, pick, redraw)
    if (o[key] !== 'none') {
      toggle(id + 'Visible', t('itemVisible'))
      toggle(id + 'Grip', t('itemGrip'))
      slider(id + 'ItemScale', t('itemScale'), 25, 200)
      const axes = ['X', 'Y', 'Z']
      const reset = button(t('reset'), () => {
        for (const axis of axes) o[key + axis] = 0
        redraw()
      })
      reset.className = 'angle-reset'
      field(t('itemRotation')).firstChild.append(reset)
      const syncAngles = () => reset.toggleAttribute('data-changed', axes.some((axis) => o[key + axis] !== 0))
      for (const axis of axes) slider(key + axis, axis, -180, 180, '°').addEventListener('input', syncAngles)
      syncAngles()
      const clear = button(t('remove'), () => {
        o[key] = 'none'
        o[id + 'ItemScale'] = 100
        o[id + 'Grip'] = false
        o[id + 'Visible'] = true
        for (const axis of ['X', 'Y', 'Z']) o[key + axis] = 0
        redraw()
      })
      clear.className = 'drop'
      field().append(clear)
    }
  }
  if (tab === 'bg') bg()
  else if (model === 'minimal') {
    shadow()
    scale()
    pick(
      t('dialog-minimal-generation-mode'),
      [
        ['full', t('avatar-full')],
        ['big-head', t('avatar-half')],
        ['head', t('avatar-head')],
      ],
      o.type,
      (v) => {
        o.type = v
        o.scale = 100
      },
    )

    options('layer', ['raised', 'flat', 'off'])
    if (!skin?.old && o.type !== 'head') options('coatLayer', ['raised', 'flat', 'off'], t('coat'))
    rotations()
  } else if (model === 'vintage') {
    framing('full')
    slider('border', t('dialog-vintage-border-thickness'), 1, 5, ' px')
    scale()
    const line = element('div', 'toggle', t('ink'))
    color(line, t('ink'), o.color, (v) => (o.color = v))
    parent.append(line)
    rotations()
  } else if (model === 'side') {
    framing('big-head')
    facing()
    shadow()
    scale()
    bodyShading()
    if (!o.originalModel) {
      options('layer', ['raised', 'flat', 'off'])
      if (!skin?.old && o.type !== 'head') toggle('coat')
    }
    toggle('originalModel', t('originalModel'), true)
  } else if (model === 'sprite') {
    samples(t('pose'), spritePoses, t('spriteNames'), o.pose, (cfg, v) => (cfg.pose = v))
    facing()
    options('layer', ['raised', 'flat', 'off'])
    stroke()
    bodyShading()
    shadow()
    scale()
    options('arms', ['auto', 'wide', 'slim'])
    if (!skin?.old) toggle('coat')
  } else if (model === 'chibi') {
    pick(
      '',
      [
        [true, t('animation') + ' · ' + moves.length],
        [false, t('static') + ' · ' + stills.length],
      ],
      o.animate,
      (v) => {
        o.animate = v
        state.phase = 0
        state.paused = false
        state.format = v ? 'GIF' : 'PNG'
      },
    )
    const key = o.animate ? 'motion' : 'still'
    samples(
      t(o.animate ? 'motion' : 'pose'),
      o.animate ? moves : stills,
      t(o.animate ? 'moveNames' : 'stillNames'),
      o[key],
      (cfg, v) => (cfg[key] = v),
      true,
    )
    if (o.animate) slider('speed', t('speed'), 0.5, 2, '×', 0.25)
    toggle('pixelated', t('pixelated'), true)
    const line = field(t('caption')),
      input = element('input')
    input.type = 'text'
    input.placeholder = t('optional')
    input.className = 'caption-text'
    input.value = o.caption
    input.maxLength = 24
    input.oninput = () => {
      useCaptionLayout()
      o.caption = input.value.trim()
      refresh()
    }
    line.append(input)
    pick(
      t('captionPosition'),
      [
        [true, t('above')],
        [false, t('below')],
      ],
      o.captionTop,
      (top) => {
        useCaptionLayout()
        o.captionTop = top
      },
    )
    slider('captionGap', t('captionGap') || 'Gap', 0, 50, ' px')
    scale()
    stroke()
    toggle('floor')
    layers()
  } else {
    // Switching tabs is a browsing action. Only a pose tile changes the camera.
    const header = element('div', 'rowHead', t('view'))
    const names = t('viewNames')
    header.append(element('output', '', names[o.view]))
    const tabs = element('div', 'options pose-tabs')
    const pages = element('div', 'pose-pages')
    tabs.setAttribute('role', 'group')
    tabs.setAttribute('aria-label', t('view'))
    tabs.style.setProperty('--cols', viewGroups.length)
    parent.append(header, tabs, pages)
    state.poseTiles = poseTiles(pages, state, o, (id) => strip('rig', id, presets.length))
    const updateLook = (quick) => {
      refresh(quick)
      if (!quick) state.poseTiles?.draw()
    }
    const show = (index) => {
      const [lo, hi] = viewGroups[index]
      for (const b of tabs.children) b.setAttribute('aria-pressed', +b.dataset.bank === index)
      pages.replaceChildren()
      const prev = parent
      parent = pages
      try {
        const ids = Array.from({ length: hi - lo }, (_, i) => i + lo)
        samples('', ids, names.slice(lo, hi), o.view, (cfg, v) => setView(cfg, v))
        state.poseTiles.draw()
      } finally {
        parent = prev
      }
    }
    for (const [i, label] of t('viewGroups').entries()) {
      const tab = button(label, () => show(i))
      tab.dataset.bank = i
      tabs.append(tab)
    }
    show(Math.max(0, viewGroups.findIndex(([lo, hi]) => o.view >= lo && o.view < hi)))
    scale()
    layers()
    toggle('voxelLayer', t('voxelLayer'), true)
    toggle('connectedJoints')
    group('expression', () => {
      if (state.skin && state.engine) state.engine.facePicker(parent, state, t, updateLook, notify)
    })
    group('joint', () => {
      toggle('onlyHead', t('avatar-head'), true)
      const ids = o.onlyHead ? joints.slice(0, 2) : joints
      if (!ids.includes(state.part)) state.part = 'model'
      select(t('part'), ids, t('jointNames'), state.part, (v) => (state.part = v))
      if (state.part === 'model') slider('scale', t('partScale'), 30, 250)
      else slider(state.part + 'Scale', t('partScale'), 25, 200)
      const joint = o[state.part]
      for (let i = 0; i < 3; i++) slider('axis' + i, 'XYZ'[i], -180, 180, '°', 1, joint, i)
      if (joint.length > 3) slider('bend', t('bend'), 0, 155, '°', 1, joint, 3)
      slider('dx', '↔ X', -70, 70)
      slider('dy', '↕ Y', -70, 70)
    })
    group('armor', () => equipmentPicker(parent, state, t, updateLook))
    group('scene', () => {
      pick(
        t('quality'),
        ['low', 'medium', 'high'].map((key, i) => [i, t(key)]),
        o.quality,
        (v) => (o.quality = v),
      )
      toggle('shadows')
      if (!o.onlyHead) toggle('floor', t('floor'), true)
      for (const key of ['ambient', 'light', ...(o.floor && !o.onlyHead ? ['floor'] : [])]) {
        if (key !== 'floor') slider(key, t(key), 0, 130)
        const field = key + 'Color'
        const line = element('div', 'toggle', t(field))
        color(line, t(field), o[field], (v) => (o[field] = v))
        parent.append(line)
      }
      slider('sun', t('sun'), -180, 180, '°')
      slider('elevation', t('elevation'), -90, 90, '°')
    })
    if (!o.onlyHead) group('tools', tools)
    group('outlineSettings', () => {
      slider('outlineWidth', t('dialog-vintage-border-thickness'), ...outlineRange, ' px')
      const line = element('div', 'toggle', t('outlineColor'))
      color(line, t('outlineColor'), o.outlineColor, (v) => (o.outlineColor = v), 'outlineColor')
      parent.append(line)
    })
    group('params', () => poseControls(parent, state, t, redraw, notify))
  }
  const prompts = t('modelPrompt')
  editorTip(scroller, model, tab, models.filter((name) => prompts[name]), (other) => {
    const tip = button('', () => document.querySelector('[data-model="' + other + '"]').click())
    tip.className = 'model-tip'
    const scene = element('div', 'tip-figure')
    const avatar = element('canvas')
    scene.classList.add('tip-loading')
    scene.append(avatar)
    // A compact tip can be far below a long list of controls. Don't pay for a
    // second render until the selected model tip is near the visible panel.
    if (skin) {
      state.tipObserver = new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting || !avatar.isConnected) return
        observer.disconnect()
        avatar.width = avatar.height = 152
        const opts = defaults(other)
        opts.scale = 100
        if (other === 'sprite') {
          opts.pose = 'reach'
          opts.facing = 'right'
        }
        const cache = (state.tipCache ??= new Map())
        if (state.tipOwner !== skin) {
          cache.clear()
          state.tipOwner = skin
        }
        if (!cache.has(other))
          cache.set(
            other,
            render(skin, other, opts, 152, { quick: true, phase: 0.18, thumb: true, transparent: true }),
          )
        paint(avatar, cache.get(other))
        scene.classList.remove('tip-loading')
      }, { rootMargin: '120px' })
      state.tipObserver.observe(avatar)
    }
    const text = element('span', 'tip-message')
    text.append(
      element('span', '', prompts[other]),
      element('strong', '', t('tryModel').replace('{model}', t('modelNames')[other]) + ' →'),
    )
    tip.append(scene, text)
    return tip
  })
  scroller.scrollTop = scroll
}
