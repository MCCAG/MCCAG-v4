import { element as el } from './dom.js'
import { control } from './gallery-ui.js'
import { avatar } from './community-avatars.js'

// Public data only. The account menu and settings use the separate session response.
export function creatorPanel(c, changeOrder) {
  const root = el('section', 'cm-creator')
  root.setAttribute('aria-label', c('author'))
  const identity = el('div', 'cm-credit')
  const totals = el('dl', 'cm-totals')
  const metrics = {}
  for (const [key, label] of [['posts', 'works'], ['likes', 'likes'], ['saves', 'saves']]) {
    const pair = el('div')
    metrics[key] = el('dd')
    pair.append(el('dt', '', c(label)), metrics[key])
    totals.append(pair)
  }
  const orders = el('div', 'cm-sort')
  orders.setAttribute('role', 'group')
  orders.setAttribute('aria-label', c('sort'))
  const options = [
    ['latest', 'sortNew', 'clock'],
    ['likes', 'sortLikes', 'heart'],
    ['favorites', 'sortSaves', 'bookmark'],
  ]
  for (const [value, label, icon] of options) {
    const button = control('', c(label), icon, () => {
      if (button.getAttribute('aria-pressed') !== 'true') changeOrder(value)
    })
    button.dataset.sort = value
    orders.append(button)
  }
  root.append(identity, totals, orders)
  let current
  function begin(ref, order) {
    root.hidden = !ref
    if (ref !== current) {
      current = ref
      identity.replaceChildren()
      for (const field of Object.values(metrics)) field.textContent = '–'
    }
    for (const button of orders.children)
      button.setAttribute('aria-pressed', String(button.dataset.sort === order))
  }
  function render(data) {
    const text = el('div')
    text.append(el('strong', '', data.nickname), el('span', '', c('uid').replace('{n}', data.number)))
    identity.replaceChildren(avatar(data.avatar), text)
    for (const [key, field] of Object.entries(metrics)) field.textContent = data[key]
  }
  function adjust(key, change) {
    const field = metrics[key]
    field.textContent = Math.max(0, Number(field.textContent) + change)
  }
  function translate() {
    root.setAttribute('aria-label', c('author'))
    orders.setAttribute('aria-label', c('sort'))
    for (const [key, label] of [['posts', 'works'], ['likes', 'likes'], ['saves', 'saves']])
      metrics[key].previousElementSibling.textContent = c(label)
    options.forEach(([,label],i) => { orders.children[i].querySelector('span').textContent = c(label) })
  }
  return { root, begin, render, adjust, translate }
}
