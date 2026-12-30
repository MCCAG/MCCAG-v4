import { $, $$ } from './dom.js'

export function notices(t, site) {
  let progressNotice
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  function dismissNotice(node) {
    if (!node?.isConnected || node.dataset.closing) return
    node.dataset.closing = '1'
    if (reduced() || !node.animate) return node.remove()
    node
      .animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], {
        duration: 150,
        fill: 'forwards',
      })
      .finished.finally(() => node.remove())
  }
  function finishProgress() {
    dismissNotice(progressNotice)
    progressNotice = null
  }
  function placeNotices() {
    const host = $('.notification-list')
    if (host?.childElementCount) {
      const bottom = $('.header-bar')?.getBoundingClientRect().bottom || 0
      host.style.setProperty('--notice-top', Math.max(0, Math.ceil(bottom)) + 12 + 'px')
    }
  }
  window.addEventListener('resize', placeNotices)
  window.addEventListener('scroll', placeNotices, { passive: true })
  function notify(message, error = false, sticky = false, fault = '') {
    // Text may be customized, shared by multiple errors, or muted.
    if (fault) site.fault(fault)
    message ??= t('failed') ?? '加载失败'
    if (!message) return
    const host = $('.notification-list')
    const node = (sticky && progressNotice) || document.createElement('li')
    const content = node.firstElementChild || document.createElement('p')
    content.textContent = message
    node.className = error ? 'error' : 'success'
    if (node.isConnected) return node
    for (const old of [...host.children])
      if (old !== progressNotice && old.textContent === content.textContent) old.remove()
    node.append(content)
    host.append(node)
    placeNotices()
    while (host.childElementCount > 3)
      ([...host.children].find((n) => n !== progressNotice) || host.firstElementChild).remove()
    if (!reduced() && node.animate)
      node.animate(
        [
          { transform: 'translateY(-8px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 220, easing: 'ease-out' },
      )
    if (sticky) progressNotice = node
    else setTimeout(() => dismissNotice(node), error ? 4900 : 2700)
    return node
  }

  function clearTransient() {
    for (const n of $$('.notification-list li')) if (n !== progressNotice) n.remove()
  }
  return { notify, finishProgress, clearTransient }
}

export function attachTip(link) {
  const tip = $('#tips')
  const hide = () => (tip.hidden = true)
  function show(x, y) {
    if (!link.dataset.tip) return
    tip.textContent = link.dataset.tip
    tip.hidden = false
    tip.style.left =
      Math.max(6, Math.min(x + 10, document.documentElement.clientWidth - tip.offsetWidth - 8)) + 'px'
    tip.style.top = Math.max(6, Math.min(y + 10, window.innerHeight - tip.offsetHeight - 8)) + 'px'
  }
  function follow(e) {
    if (e.pointerType === 'touch') {
      const bounds = link.getBoundingClientRect()
      show(bounds.left, bounds.top - 56)
    } else show(e.clientX, e.clientY)
  }
  link.onpointerenter = link.onpointermove = link.onpointerdown = follow
  link.onfocus = () => {
    if (!link.matches(':focus-visible')) return
    const bounds = link.getBoundingClientRect()
    show(bounds.left, bounds.bottom)
  }
  link.onblur = link.onpointercancel = link.onpointerleave = link.onclick = hide
}
