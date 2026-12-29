import { $, storage } from './dom.js'
import { closeMenu } from './menus.js'

export function announcements() {
  const dialog = $('#alert-dialog'),
    bell = $('#announce'),
    optOut = $('#dont-show-again')
  let current, lastShown

  function show() {
    if (!current || dialog.open) return
    closeMenu()
    optOut.checked = storage('announcement') === current.stamp
    dialog.showModal()
  }

  bell.onclick = show
  dialog.oncancel = (event) => event.preventDefault()
  dialog.querySelector('form').onsubmit = () => {
    if (!current) return
    if (optOut.checked) storage('announcement', current.stamp)
    else if (storage('announcement') === current.stamp) storage('announcement', null)
    bell.classList.remove('unread')
  }

  return (next, stamp) => {
    bell.hidden = !next?.title || !next.content || next.enabled === false
    if (bell.hidden) {
      current = null
      if (dialog.open) dialog.close()
      return
    }
    if (current && current.stamp === stamp) return
    current = { stamp }
    $('#announcement-title').textContent = next.title
    $('#message').textContent = String(next.content).replace(/<\/?br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
    const hidden = storage('announcement')
    // Earlier versions persisted the announcement date instead of its revision.
    if (hidden && hidden === next.date) storage('announcement', stamp)
    const unread = !hidden || (hidden !== next.date && hidden !== stamp)
    bell.classList.toggle('unread', unread)
    if (dialog.open) optOut.checked = !unread
    else if (unread && lastShown !== stamp && !$('dialog[open]')) {
      lastShown = stamp
      show()
    }
  }
}
