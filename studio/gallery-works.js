import { element as el } from './dom.js'
import { control, copyText } from './gallery-ui.js'
import { shareInstructions } from './short.js'
import { community, errorText } from './community-api.js'
import { avatar } from './community-avatars.js'

// A player identifies the skin source. A short code identifies a specific published work.
export function workViews({ t, c, state, offline, guestActivity, fault }, { showSkin, showAuthor, enlarge, react, applyButton, skinFor, labels, withdraw }) {
  function trackShare(item, button) {
    if (!offline && item.state === 'approved')
      community('shareClick', { token: item.token, button })
        .then(() => guestActivity('share'))
        .catch(e => fault('galleryWork', e))
  }

  async function share(item, button, panel, steps) {
    if (button.disabled) return
    button.disabled = true
    try {
      if (!offline) {
        if (steps) await community('shareClick', { token:item.token, button:'steps' })
        else await community('workAccess', { token:item.token, intent:'copy' })
        guestActivity(steps ? 'steps' : 'copy')
      }
      if (panel.open) await copyText(button, steps ? shareInstructions(t, item.token) : item.token, panel, t, steps)
    } catch (error) {
      fault('galleryWork', error)
      panel.message(errorText(c,error), true)
    } finally {
      button.disabled = false
    }
  }

  function downloadButton(item, panel) {
    const button = control('cm-skin-download', c('downloadSkin'), 'download', async () => {
      if (button.disabled) return
      button.disabled = true
      try {
        await community('workAccess', { token:item.token, intent:'download' })
        const skin = await skinFor(item.decoded.identity, item.texture)
        const png = state.engine.originalSkin(skin)
        if (!png) throw Error('skin')
        if (panel.open) {
          state.engine.saveFile(png, item.player + '.png')
          guestActivity('download')
        }
      } catch (e) {
        fault('galleryWork', e)
        if (panel.open) panel.message(e.status ? errorText(c,e) : c('skinUnavailable'), true)
      } finally {
        button.disabled = false
      }
    })
    return button
  }

  function playerLink(item, full = false) {
    const label = full ? c('skinCaption').replace('{id}', item.player) : item.player
    const button = control('cm-player', label, null, () => showSkin(item))
    button.title = c('skin') + ' · ' + item.player
    button.setAttribute('aria-label', c('skinId') + ' · ' + item.player + ' · ' + c('skin'))
    if (!full) button.prepend(el('small', '', 'ID'))
    return button
  }

  function creatorLink(item, full = false) {
    const label = c('creatorHome') + ' · ' + item.author
    const button = control('cm-author-link', label, null, () => showAuthor(item), true)
    button.append(full ? avatar(item.avatar) : el('small', '', c('nickTag')), el('span', '', item.author))
    return button
  }

  function reactions(item, bar, panel) {
    if (item.state === 'approved') bar.append(react(item, 'like', panel), react(item, 'favorite', panel))
  }

  function card(item, nodes, mode, panel) {
    const tile = el('article', 'gal-card')
    tile.dataset.token = item.token
    const picture = el('div', 'gal-picture')
    const host = el('button', 'gal-art')
    host.type = 'button'
    host.setAttribute('aria-busy', 'true')
    picture.append(host)
    if (item.state !== 'approved') picture.append(el('span', 'cm-status', c(item.state)))
    try {
      item.decoded = state.engine.readCode(item.payload)
      item.decoded.texture = item.texture
      nodes.set(host, item.decoded)
      host.setAttribute('aria-label', t('expand') + ' · ' + t('modelNames')[item.decoded.model] + ' · ' + (item.player || item.token))
      host.setAttribute('aria-haspopup', 'dialog')
      if (item.decoded.format !== 'PNG') picture.append(el('span', 'gal-type', item.decoded.format))
      labels(item, picture)
      host.onclick = () => enlarge(item)
    } catch {
      fault('galleryArt')
      host.removeAttribute('aria-busy')
      host.textContent = t('galleryUnavailable')
      host.disabled = true
    }
    const by = el('div', 'cm-by')
    if (item.player) by.append(playerLink(item))
    else by.append(el('span', '', item.decoded ? t('modelNames')[item.decoded.model] : item.token))
    by.append(applyButton(item, panel))
    const bar = el('div', 'gal-bar')
    if (item.author) bar.append(creatorLink(item))
    reactions(item, bar, panel)
    if (item.decoded && item.state === 'approved') {
      const share = control('cm-share-open', c('share'), 'share', () => {
        enlarge(item, true)
        trackShare(item, 'card')
      }, true)
      share.setAttribute('aria-haspopup', 'dialog')
      bar.append(share)
    }
    tile.append(picture, by, bar)
    if (mode === 'mine') {
      const line = el('div', 'cm-mine-row')
      // The direct-publish receipt can be muted. Keep the work's actual status visible.
      line.append(el('span', '', t('cm' + item.state, { original: true })))
      if (item.state === 'approved' || item.state === 'pending')
        line.append(control('', c('withdraw'), null, () => withdraw(item)))
      tile.append(line)
      if (item.reason) tile.append(el('p', 'cm-reason', item.note || c('reason' + item.reason) || c('reasonother')))
    }
    return tile
  }

  function details(item, panel) {
    const section = el('div', 'cm-work-details')
    const meta = el('div', 'cm-work-meta')
    if (item.player) meta.append(playerLink(item, true))
    reactions(item, meta, panel)
    const group = el('div', 'cm-work-credits')
    if (item.author) {
      const author = el('div', 'cm-zoom-info')
      const visit = control('cm-visit-author', c('visitAuthor'), null, () => showAuthor(item))
      author.append(creatorLink(item, true), visit)
      group.append(author)
    }
    const line = el('div', 'gal-code')
    const copy = control('gal-copy', t('copyParams'), 'copy', () => share(item, copy, panel, false), true)
    line.append(el('span', '', c('workCode')), el('code', '', item.token), copy)
    const actions = el('div', 'cm-work-actions')
    if (!offline && item.texture && item.player) actions.append(downloadButton(item, panel))
    if (item.state === 'approved') {
      const steps = control('cm-share-steps', c('share'), 'share', () => share(item, steps, panel, true))
      actions.append(steps)
    }
    actions.append(applyButton(item, panel))
    group.append(line)
    if (meta.childElementCount) section.append(meta)
    section.append(group, actions)
    return section
  }
  return {card, details}
}
