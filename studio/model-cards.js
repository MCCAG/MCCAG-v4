import { $, $$ } from './dom.js'
import { models } from './quick.js'
import { attachTip } from './notices.js'

const references = [
  ['https://www.bilibili.com/video/BV1rB4y1F7dW/'],
  [null],
  ['https://www.youtube.com/watch?v=2_VWUkZH06g'],
  ['https://sss.1m3.jp/', 'SkinSprite Studio'],
  ['https://dot-chibiko.chabo.tokyo/', 'Dot Chibiko'],
  ['https://mcskins.top/avatar-maker', 'MCSkins'],
]

export function modelCards(t, icon) {
  function bind(updateModel) {
    attachTip($('#credit'))
    models.forEach((model, i) => {
      const b = $('[data-model="' + model + '"]')
      const link = b.parentElement.querySelector('.inspiration')
      b.onclick = () => updateModel(model)
      if (references[i][0]) {
        link.href = references[i][0]
        link.target = '_blank'
        link.rel = 'noopener'
        link.insertAdjacentHTML('beforeend', icon('link'))
      } else link.addEventListener('click', b.onclick)
      attachTip(link)
    })
    updateModelCards()
  }
  function creditLabel(i) {
    const source = references[i][1]
    return source
      ? t('inspired') + (document.documentElement.lang.startsWith('zh') ? '：' : ' · ') + source
      : t('model-' + models[i] + '-inspiration')
  }
  function updateModelCards() {
    for (const card of $$('[data-model]')) {
      card.querySelector('b').textContent = t('modelNames')[card.dataset.model]
    }
    $$('.inspiration').forEach((link, i) => {
      const label = creditLabel(i)
      const author = references[i][1] || label.split(/[：:]/).pop().trim()
      const prefix = document.createElement('span')
      prefix.className = 'credit-prefix'
      prefix.textContent = label.slice(0, -author.length)
      link.querySelector('span').replaceChildren(prefix, author)
      link.classList.toggle('long', author.length > 14)
      link.dataset.tip = t('float-tips-' + models[i]) || label
      if (link.href) link.setAttribute('aria-label', label)
    })
  }
  let bannerTicket = 0
  let sampleDir = ''
  let bannerSkin = null
  // The browser selects a single responsive image before any JS runs. Generated skins
  // temporarily replace that layer. A late decode never wins over a newer request.
  function refresh(skin, sample, compact, banner, selected) {
    const example = !skin || skin === sample
    const dir = compact ? 'mobile' : 'pc'
    if (dir === sampleDir && bannerSkin === (example ? null : skin)) return
    sampleDir = dir
    bannerSkin = example ? null : skin
    const ticket = ++bannerTicket
    const cards = $$('[data-model]')
    function finish(card, url) {
      if (ticket !== bannerTicket) return
      card.toggleAttribute('data-custom', !example)
      card.toggleAttribute('data-no-art', !url)
      if (url) card.style.setProperty('--art', 'url("' + url + '")')
      else card.style.removeProperty('--art')
      card.removeAttribute('aria-busy')
    }
    function ready(card, img) {
      const src = img.currentSrc || img.src
      if (ticket !== bannerTicket || !img.complete) return
      if (!img.naturalWidth) return finish(card)
      const show = () => {
        if ((img.currentSrc || img.src) === src && img.complete) finish(card, img.naturalWidth ? src : '')
      }
      if (img.decode) img.decode().then(show, show)
      else show()
    }
    for (const card of cards) {
      card.setAttribute('aria-busy', 'true')
      const img = card.querySelector('img')
      img.onload = img.onerror = null
      if (example) {
        img.onload = img.onerror = () => ready(card, img)
        ready(card, img)
      }
    }
    if (example) return
    const list = [selected, ...models.filter((m) => m !== selected)]
    function next() {
      if (ticket !== bannerTicket || !list.length) return
      const model = list.shift(),
        item = $('[data-model="' + model + '"]')
      try {
        const img = new Image()
        img.onload = img.onerror = () => ready(item, img)
        img.src = banner(skin, model, compact)
      } catch {
        finish(item)
      }
      if (list.length) requestAnimationFrame(next)
    }
    requestAnimationFrame(next)
  }

  return { bind, translate: updateModelCards, refresh, creditLabel, creditURL: (i) => references[i][0] }
}
