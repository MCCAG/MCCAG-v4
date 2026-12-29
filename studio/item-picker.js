import { element, button } from './dom.js'
import { firstItem, lastItem, pageSize } from './quick.js'

function staticItem(id) {
  const node = element('i', 'static-item')
  const index = id - firstItem
  node.style.backgroundPosition = (index % 26) * 4 + '% ' + Math.floor(index / 26) * 4 + '%'
  return node
}

export function itemPicker(parent, state, t, id, pick, redraw) {
  const key = id + 'Item',
    o = state.all.rig,
    { skin, itemsReady, engine } = state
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
  chooser.querySelectorAll('button').forEach((b, i) => {
    const hand = hands[i],
      item = o[hand + 'Item']
    if ((!skin || !itemsReady) && Number.isInteger(item)) {
      b.prepend(staticItem(item))
      b.title = '#' + item
      return
    }
    const img = item === 'custom' ? o[hand + 'File'] : engine?.itemTile(item)
    if (!img) return
    const icon = element('canvas')
    icon.width = icon.height = 32
    icon.getContext('2d').drawImage(img, 0, 0, 32, 32)
    b.prepend(icon)
    if (typeof item === 'number') b.title = '#' + item
  })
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
    grid.replaceChildren()
    for (let i = start; i < start + pageSize && i <= lastItem; i++) {
      const tile = skin && itemsReady && engine.itemTile(i)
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
      const icon = tile ? element('canvas') : staticItem(i)
      if (tile) {
        icon.width = icon.height = 32
        icon.getContext('2d').drawImage(tile, 0, 0)
      }
      b.append(icon)
      grid.append(b)
    }
    pages.replaceChildren(
      ...Array.from({ length: total }, (_, i) => button(i + 1, () => drawPage(i), page === i)),
    )
  }
  drawPage(page)
  parent.append(bar, grid, pages)
}
