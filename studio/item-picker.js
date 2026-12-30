import { element, button } from './dom.js'
import { firstItem, lastItem, pageSize } from './quick.js'

function icon(image) {
  const node = element('canvas')
  node.width = node.height = 32
  const scale = 32 / Math.max(image.width, image.height)
  const w = image.width * scale, h = image.height * scale
  node.getContext('2d').drawImage(image, (32 - w) / 2, (32 - h) / 2, w, h)
  node.setAttribute('aria-hidden', 'true')
  return node
}

export function itemPicker(parent, state, t, id, pick, redraw) {
  const key = id + 'Item',
    o = state.all.rig,
    { engine } = state
  const hands = ['la', 'ra']
  const chooser = pick(
    '',
    hands.map((hand, i) => [hand, t('hands')[i]]),
    id,
    (v) => {
      state.hand = v
      state.itemPage = null
    },
  )
  chooser.classList.add('hand-select')
  function drawHands() {
    chooser.querySelectorAll('button').forEach((b, i) => {
      const hand = hands[i], item = o[hand + 'Item']
      const img = item === 'custom' ? o[hand + 'File'] : engine?.itemTile(item)
      if (img && !b.querySelector('canvas')) b.prepend(icon(img))
      if (Number.isInteger(item)) b.title = '#' + item
    })
  }
  const total = Math.ceil((lastItem - firstItem + 1) / pageSize)
  let page = state.itemPage ?? (Number.isInteger(o[key]) ? Math.floor((o[key] - firstItem) / pageSize) : 0)
  const bar = element('div', 'item-nav'),
    grid = element('div', 'item-grid')
  const pages = element('div', 'item-pages')
  function drawPage(next) {
    page = state.itemPage = (next + total) % total
    const start = firstItem + page * pageSize
    const prev = button('‹', () => drawPage(page - 1)),
      forward = button('›', () => drawPage(page + 1))
    prev.setAttribute('aria-label', t('prevPage'))
    forward.setAttribute('aria-label', t('nextPage'))
    bar.replaceChildren(
      prev,
      element(
        'span',
        '',
        page + 1 + ' / ' + total + ' · ' + start + ' – ' + Math.min(start + pageSize - 1, lastItem),
      ),
      forward,
    )
    pages.replaceChildren(
      ...Array.from({ length: total }, (_, i) => button(i + 1, () => drawPage(i), page === i)),
    )
    if (!state.itemsReady) return
    grid.replaceChildren()
    for (let i = start; i < start + pageSize && i <= lastItem; i++) {
      const b = button(
        '',
        () => {
          o[key] = i
          delete o[id + 'File']
          o[id + 'Visible'] = true
          redraw()
        },
        o[key] === i,
      )
      b.title = '#' + i
      b.dataset.activity = id + 'Item' + i
      b.setAttribute('aria-label', b.title)
      b.append(icon(engine.itemTile(i)))
      grid.append(b)
    }
  }
  async function load() {
    grid.setAttribute('aria-busy', 'true')
    grid.replaceChildren(element('i', 'pose-loading'))
    if (!engine) return // Opening during startup will rebuild the picker with the live engine.
    const ready = await state.loadItems()
    if (!grid.isConnected || state.all.rig !== o) return
    grid.removeAttribute('aria-busy')
    if (!ready) {
      grid.replaceChildren(button(t('retryLoading'), load))
      return
    }
    // The visitor may have paged while the single atlas request was in flight.
    drawHands()
    drawPage(page)
  }
  parent.append(bar, grid, pages)
  drawHands()
  drawPage(page)
  if (!state.itemsReady) load()
}
