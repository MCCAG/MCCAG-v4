import { element as el } from './dom.js'
import { control, glyph } from './gallery-ui.js'

import { avatar, backgrounds, coats, heads, legacy, count, pack, parts } from './avatar.js'
export { avatar }

export function avatarPicker(c, code, preview) {
  let [head,coat,bg] = parts(code)
  const root = el('div', 'cm-avatar-picker')
  const shuffle = control('cm-roll', c('shuffleAvatar'), 'refresh', () => {
    const next = legacy + Math.floor(Math.random() * count)
    const choice = next === code ? legacy + (next - legacy + 1) % count : next
    const selection = parts(choice)
    head = selection[0]
    coat = selection[1]
    bg = selection[2]
    update()
  })
  function group(id, label, names, set) {
    const section = el('fieldset', 'cm-pick-' + id)
    const legend = el('legend')
    const caption = el('span', '', label)
    const current = el('small')
    legend.append(caption, current)
    if (id === 'head') legend.append(shuffle)
    const grid = el('div', 'cm-pick-grid')
    const buttons = names.map((name, i) => {
      const button = control('', name, null, () => { set(i); update() }, true)
      grid.append(button)
      return button
    })
    section.append(legend, grid)
    root.append(section)
    return (selected, draw) => {
      current.textContent = names[selected]
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === selected))
        button.replaceChildren(draw(i, i === selected))
      })
    }
  }
  const showHeads = group('head', c('animal'), c('animals'), n => { head = n })
  const showCoats = group('coat', c('coat'), c('coats'), n => { coat = n })
  const showColors = group('bg', c('backColor'), c('avatarColors'), n => { bg = n })
  function swatch(color, active, ink) {
    const chip = el('span')
    chip.style.background = color
    if (active) {
      chip.style.color = ink
      chip.append(glyph('check'))
    }
    return chip
  }
  function draw() {
    showHeads(head, i => avatar(pack(i, coat, bg)))
    showCoats(coat, (i, on) => swatch(coats[i][0], on, coats[i][3]))
    showColors(bg, (i, on) => swatch(backgrounds[i], on, '#fff'))
  }
  function update() {
    code = pack(head, coat, bg)
    preview.replaceChildren(avatar(code))
    draw()
  }
  draw()
  return { root, value: () => code }
}
