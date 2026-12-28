import { armorSlots, completeSets, equipment, materials, outfits, tailored } from './rig-options.js'

const parts = Object.keys(armorSlots)
const rows = ['armorSet', ...parts]
function node(tag, cls, text = '') {
  const el = document.createElement(tag)
  el.className = cls
  el.textContent = text
  return el
}
function tile(part, value, label, selected) {
  const b = node('button', 'gear-tile')
  b.type = 'button'
  b.title = label
  b.setAttribute('aria-label', label)
  b.setAttribute('aria-pressed', String(selected))
  const icon = node('i', 'gear-icon')
  icon.setAttribute('aria-hidden', 'true')
  const idx = equipment.indexOf(value)
  const custom = tailored.indexOf(value)
  const count = custom < 0 ? equipment.length - tailored.length : tailored.length
  const col = custom >= 0 ? custom : idx > 0 ? idx : equipment.indexOf('iron')
  if (custom >= 0) {
    const url = new URL('Resources/Previews/editor/wardrobe.webp?v=47', document.baseURI)
    icon.style.backgroundImage = 'url("' + url.href + '")'
  }
  icon.style.backgroundSize = count * 100 + '% ' + rows.length * 100 + '%'
  icon.style.backgroundPosition =
    (col * 100) / (count - 1) + '% ' + (rows.indexOf(part) * 100) / (rows.length - 1) + '%'
  if (idx <= 0) icon.classList.add('gear-empty')
  b.append(icon)
  return b
}
// Keep the rest of the editor (including the scroll position and pose previews) mounted.
export function equipmentPicker(host, state, t, refresh) {
  const o = state.all.rig
  const slots = o.onlyHead ? ['helmet'] : rows
  const panel = node('div', 'equipment')
  host.append(panel)
  const names = t('armorNames')
  const name = (value, slot = selected()) => {
    if (value === 'mixed') return t('armorMix')
    if (slot !== 'helmet' && outfits.includes(value)) return t('outfitNames')[outfits.indexOf(value)]
    return names[equipment.indexOf(value)] || value
  }
  const current = (key) =>
    key === 'armorSet' ? (parts.every((k) => o[k] === o.helmet) ? o.helmet : 'mixed') : o[key]
  const selected = () => (slots.includes(state.armorPart) ? state.armorPart : slots[0])
  let serial = 0
  function paint(focus) {
    const slot = selected(),
      value = current(slot)
    panel.replaceChildren()
    if (slots.length > 1) {
      const bar = node('div', 'gear-tabs')
      for (const key of slots) {
        const worn = current(key)
        const b = tile(key, worn, t(key) + ' · ' + name(worn, key), slot === key)
        b.dataset.slot = key
        b.onclick = () => {
          ++serial
          panel.removeAttribute('aria-busy')
          state.armorPart = key
          paint('[data-slot="' + key + '"]')
        }
        bar.append(b)
      }
      panel.append(bar)
    }
    const line = node('div', 'gear-status')
    const status = node('span', '', t(slot) + ' · ' + name(value))
    status.setAttribute('aria-live', 'polite')
    const clear = node('button', 'gear-remove', t('remove'))
    clear.type = 'button'
    clear.disabled = value === 'none'
    clear.onclick = () => apply('none')
    line.append(status, clear)
    panel.append(line)
    async function apply(choice) {
      const id = ++serial
      const patch = Object.fromEntries((slot === 'armorSet' ? parts : [slot]).map((k) => [k, choice]))
      panel.setAttribute('aria-busy', 'true')
      const ready = await state.prepareRig({ ...o, ...patch })
      if (id !== serial || !panel.isConnected) return
      panel.removeAttribute('aria-busy')
      if (!ready) return
      Object.assign(o, patch)
      paint(choice === 'none' ? '.gear-grid button' : '[data-gear="' + choice + '"]')
      refresh()
    }
    const available = slot === 'armorSet' ? completeSets : armorSlots[slot]
    for (const classic of [true, false]) {
      const grid = node('div', 'gear-grid')
      const title = t(classic ? 'armorClassic' : 'armorCostume')
      grid.setAttribute('role', 'group')
      grid.setAttribute('aria-label', title)
      for (const item of available) {
        if (item === 'none' || classic !== (materials.includes(item) || item === 'turtle')) continue
        const label = name(item)
        const b = tile(slot, item, label, item === value)
        b.dataset.gear = item
        b.dataset.gearSlot = slot
        b.onclick = () => apply(item)
        grid.append(b)
      }
      if (grid.childElementCount) panel.append(node('div', 'gear-label', title), grid)
    }
    if (focus) panel.querySelector(focus)?.focus({ preventScroll: true })
  }
  panel.onkeydown = (event) => {
    const target = event.target
    const keys = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }
    if (!Object.hasOwn(keys, event.key) || !target.matches('.gear-tile')) return
    event.preventDefault()
    const set = [...panel.querySelectorAll(target.dataset.slot ? '.gear-tabs button' : '.gear-grid button')]
    const next = set.indexOf(target) + keys[event.key]
    set[Math.min(set.length - 1, Math.max(0, next))].focus()
  }
  paint()
}
