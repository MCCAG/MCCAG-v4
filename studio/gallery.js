import { element as el } from './dom.js'
import { control, panel, glyph } from './gallery-ui.js'
import { artwork } from './gallery-art.js'
import { community, errorText, previewLab, reasonText } from './community-api.js'
import { retryable } from './requests.js'
import { signIn, settings, labLink } from './community-account.js'
import { submitCode, reportPost, withdrawPost } from './community-post.js'

import { avatar } from './community-avatars.js'
import { workViews } from './gallery-works.js'
import { boards, isBoard, isOneScreen } from './gallery-boards.js'

let draw = Math.floor(Math.random() * 100)
// All account requests stay behind the user's first visit to the gallery.
export function browse(context, code = '', destination = '') {
  const mine = destination === 'mine' || destination === true
  if (document.querySelector('#gallery-dialog[open]')) return
  const { t, state, offline, apply, activity = () => {} } = context
  const c = (key) => t('cm' + key)
  // Ignore expected validation and permissions responses. Rig asset errors are reported by the editor.
  function fault(key, error) {
    const status = error?.status
    if (!error?.reported && (!status || status === 408 || status >= 500)) context.fault?.(key)
  }
  // Logged-in work actions are already recorded by the community API.
  const ctx = { ...context, c, activity, fault, guestActivity: key => { if (!me) activity(key) } }
  const art = artwork(ctx)
  const actions = el('div', 'cm-actions')
  const box = panel('dialog', t('galleryTitle'), t, actions)
  const head = box.querySelector('.gal-heading h2')
  const board = boards(ctx, {
    visit(key, refresh = false, focus = '') {
      const action = refresh ? (isOneScreen(key) ? 'shuffle' : 'refresh') : key
      // A linked board already has its own entry action.
      load(key, 1, { refresh, focus, record: box.dataset.screen ? action : '' })
    },
    goBack,
    changeOrder(order) {
      authorSort = order
      load('author', 1, { record: 'sort' })
    },
  })
  const works = workViews(ctx, {
    showSkin, showAuthor, enlarge, react, applyButton, skinFor: art.skinFor, labels: board.labels,
    withdraw: item => withdrawPost(ctx, item, () => load('mine', page)),
  })
  const trail = []
  const scroll = el('div', 'gal-scroll')
  const grid = el('div', 'gal-grid')
  const footer = el('div', 'gal-footer')
  const navigation = el('div', 'gal-pages')
  const account = el('div', 'cm-view')
  const menu = el('div', 'cm-menu')
  const upload = control('gal-primary gal-publish', t('galleryPublish'), 'plus', () => {
    activity('post')
    postCode('')
  })
  upload.setAttribute('aria-haspopup', 'dialog')
  const user = el('div', 'cm-user')
  user.id = 'gallery-user'
  const home = control('cm-home', c('home'), null, () => showAuthor(), true)
  home.hidden = true
  const profile = control('cm-account', c('guest'), 'user', () => {
    if (!me) auth()
    else toggleMenu(menu.hidden)
  })
  user.append(home, profile)
  let me = null,
    view = 'mix',
    page = 1,
    author = null,
    authorSort = 'latest',
    skin = null,
    version = 0,
    items = [],
    stop,
    zoom,
    job
  const screen = (mode) => {
    const form = mode !== 'list'
    box.dataset.screen = mode
    board.bar.hidden = scroll.hidden = footer.hidden = form
    actions.hidden = form
    account.hidden = !form
    if (!form) account.replaceChildren()
    toggleMenu(false)
    head.lastChild.textContent = mode === 'settings' ? c('settings') : t('galleryTitle')
  }
  const handle = (err, target = box) => {
    if (!target?.open) return
    if (err.status === 401) {
      update(null)
      if (target !== box) target.close()
      auth()
    }
    if (err.message === 'banned') update(null)
    target.message(errorText(c, err), true)
  }
  function toggleMenu(open) {
    menu.hidden = !open
    profile.setAttribute('aria-expanded', String(open))
  }
  // The normal list response carries only a boolean. Fetch private decisions only for their recipient.
  let reading = false
  async function alerts(number) {
    if (reading || offline) return
    reading = true
    try {
      const { items } = await community('notices')
      if (!box.open || me?.number !== number || !items.length) return
      const notice = panel('choice', c('notifications'), t)
      const body = el('div', 'cm-form cm-sensitive cm-alerts')
      const show = rows => {
        body.replaceChildren()
        for (const item of rows) {
          const row = el('section', 'cm-replacements')
          row.append(el('strong', '', c(item.kind) + ' · ' + item.token),
            el('small', '', new Date(item.created * 1000).toLocaleString()),
            el('p', '', reasonText(c, item)))
          body.append(row)
        }
        const ok = control('gal-primary', c('read'), null, async () => {
          ok.disabled = true
          try {
            const result = await community('notices',{ read:rows.at(-1).id })
            if (!notice.open) return
            if (!result.items.length) notice.close()
            else show(result.items)
          } catch (e) {
            notice.message(errorText(c,e), true)
            ok.disabled = false
          }
        })
        body.append(ok)
        body.scrollTop = 0
      }
      show(items)
      notice.append(body)
      notice.present()
      await new Promise(resolve => notice.addEventListener('close', resolve, {once:true}))
    } catch (e) {
      handle(e)
    } finally { reading = false }
  }
  let labelsFor = document.documentElement.lang
  async function session(info) {
    if (!offline) await context.session(info)
    if (labelsFor !== document.documentElement.lang) {
      labelsFor = document.documentElement.lang
      upload.querySelector('span').textContent = t('galleryPublish')
      const close = box.querySelector('.gal-close')
      close.title = t('closePanel')
      close.setAttribute('aria-label', close.title)
      home.title = c('home')
      home.setAttribute('aria-label', home.title)
      for (const b of menu.children) b.querySelector('span').textContent = c(b.dataset.action)
      board.translate()
      if (box.dataset.screen === 'list') {
        head.lastChild.textContent = t('galleryTitle')
        board.begin(view, author, authorSort)
      }
    }
  }
  function update(info) {
    if (!info && me) context.session(null)
    me = info
    if (info?.alerts) alerts(info.number)
    profile.replaceChildren()
    home.hidden = !me
    if (me) {
      home.replaceChildren(avatar(me.avatar))
      profile.append(el('span', '', me.nickname), glyph('down'))
    } else {
      home.replaceChildren()
      profile.append(glyph('user'), el('span', '', c('guest')))
    }
    profile.setAttribute('aria-label', me ? c('account') + ' ' + me.nickname : c('guest'))
    profile.title = me ? c('account') : c('login')
  }
  function freeze() {
    stop?.()
    job?.abort()
    version++
  }
  function auth(after, dialog = box, host = account) {
    if (offline) return box.message(c('localOnly'), true)
    zoom?.close()
    if (dialog === box) {
      freeze()
      screen('auth')
    } else dialog.dataset.screen = 'auth'
    signIn(
      ctx,
      host,
      async (info, restored) => {
        await session(info)
        if (!box.open || !dialog.open) return
        update(info)
        if (restored) dialog.message(c('restored'))
        if (after) after()
        else load(view, page, { keep: true })
      },
      () => dialog === box ? load(view, page, { keep: true }) : dialog.close(),
    )
  }
  let publisher
  function postCode(value) {
    toggleMenu(false)
    // The share entry already owns a dialog. From a list, keep the board and
    // its loaded canvases mounted behind a second, independent modal.
    if (publisher?.open) return
    const overlay = box.dataset.screen === 'list'
    const dialog = overlay ? panel('post', t('galleryTitle'), t) : box
    const host = overlay ? el('div', 'cm-view') : account
    if (overlay) {
      const owner = me?.number, listVersion = version
      publisher = dialog
      dialog.append(host)
      dialog.addEventListener('close', () => {
        if (publisher === dialog) publisher = null
        if (!box.open) return
        // Never show the previous account's private list after a failed or changed login.
        if (owner && me?.number !== owner && version === listVersion) load('mix')
        else resize()
      }, { once: true })
      dialog.present()
    }
    function compose(code) {
      if (!me && !offline) return auth(() => compose(code), dialog, host)
      if (overlay) dialog.dataset.screen = 'post'
      else {
        freeze()
        screen('post')
      }
      submitCode(
        { ...ctx, officialOnly: me?.officialOnly, reviewFirst: me?.reviewFirst },
        host,
        code,
        () => overlay ? dialog.close() : load(view, page, { keep: true }),
        () => {
          if (overlay) dialog.close()
          load('mine', 1, { record: 'mine' })
        },
        (current) => {
          update(null)
          compose(current || code)
        },
      )
    }
    compose(value)
  }
  function goSettings() {
    freeze()
    screen('settings')
    activity('settings')
    const host = el('div', 'cm-settings')
    account.replaceChildren(
      control('cm-back', c('back'), 'left', () => load('mix')),
      host,
    )
    settings(ctx, host, me, update, left, () => showAuthor())
  }
  function left(message) {
    update(null)
    load('mix')
    box.message(message)
  }
  async function logout() {
    try {
      await community('logout')
      left(c('loggedOut'))
    } catch (err) {
      handle(err)
    }
  }
  scroll.append(board.rules,grid)
  if (previewLab) footer.append(labLink(c('lab'), '/preview/'))
  footer.append(navigation)
  menu.hidden = account.hidden = true
  for (const [key, icon, fn] of [
    ['home', 'user', () => showAuthor()],
    ['mine', 'grid', () => load('mine', 1, { record: 'mine' })],
    ['favorites', 'bookmark', () => load('favorites', 1, { record: 'favorites' })],
    ['settings', 'gear', goSettings],
    ['logout', 'exit', logout],
  ]) {
    const b = control('', c(key), icon, fn)
    b.dataset.action = key
    menu.append(b)
  }
  actions.append(upload, user, menu)
  box.addEventListener('click', (e) => {
    if (!actions.contains(e.target)) toggleMenu(false)
  })
  box.addEventListener('cancel', (e) => {
    if (!menu.hidden) {
      e.preventDefault()
      toggleMenu(false)
      profile.focus()
    } else if (box.dataset.screen !== 'list') {
      e.preventDefault()
      load(view, page, { keep: true })
    }
  })
  let frame
  function layout() {
    if (!frame) frame = board.measure(box, upload)
    const note = board.hasNote() ? grid.offsetTop : 0
    box.style.setProperty('--gallery-note', note + 'px')
    const style = getComputedStyle(grid)
    const cols = Number(style.getPropertyValue('--board-cols')) || 2
    const rows = Number(style.getPropertyValue('--board-rows'))
    if (!isBoard(view)) return rows ? rows * cols : 15
    if (!isOneScreen(view)) return 20
    // If a note is taller than the space below the window, distribute
    // the remaining shortfall across rows without changing the columns.
    const gap = parseFloat(style.rowGap) || 0
    const room = scroll.clientHeight - note - 1 - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
    const extra = parseFloat(style.getPropertyValue('--card-extra'))
    const width = (room + gap) / frame.rows - gap - extra
    grid.style.setProperty('--fit-trim', Math.max(0, frame.width - width) + 'px')
    return frame.rows * cols
  }
  let capacity = 15, resizeFrame
  function resize() {
    if (resizeFrame) return
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0
      if (!box.open || box.dataset.screen === 'post') return
      if (!frame) frame = board.measure(box, upload)
      if (publisher?.open || box.dataset.screen !== 'list') return
      const size = layout()
      if (size !== capacity) {
        const next = Math.floor((page - 1) * capacity / size) + 1
        load(view, next, { keep: true })
      }
    })
  }
  const observer = globalThis.ResizeObserver && new ResizeObserver(resize)
  observer?.observe(scroll)
  observer?.observe(board.rules)
  function viewportChanged() {
    frame = null
    resize()
  }
  window.addEventListener('resize', viewportChanged)
  box.addEventListener('close', () => {
    context.closeMenu()
    observer?.disconnect()
    window.removeEventListener('resize', viewportChanged)
    cancelAnimationFrame(resizeFrame)
    version++
    job?.abort()
    stop?.()
    zoom?.close()
    publisher?.close()
  })
  box.append(board.bar, scroll, footer, account)
  box.present()
  if (mine) frame = board.measure(box, upload)
  if (code) activity('sharePost')
  else if (mine) activity('directMine')
  else if (destination === 'featured') activity('directFeatured')
  else if (destination === 'history') activity('directHistory')
  else activity('open')
  if (code && offline) {
    postCode(code)
  } else if (code || mine) {
    if (code) box.dataset.post = ''
    screen('wait')
    account.setAttribute('aria-busy', 'true')
    community('session')
      .then(async (result) => {
        if (!box.open || box.dataset.screen !== 'wait') return
        await session(result.me)
        if (!box.open || box.dataset.screen !== 'wait') return
        account.removeAttribute('aria-busy')
        update(result.me)
        if(mine){if(me)load('mine');else auth(()=>load('mine'))}
        else postCode(code)
      })
      .catch((e) => {
        if (!box.open) return
        fault('galleryLoad', e)
        account.removeAttribute('aria-busy')
        load('mix')
        handle(e)
      })
  } else if (destination === 'featured' || destination === 'history') {
    const url = new URLSearchParams(location.search)
    const period = url.get('period') || ''
    const focus = url.get('work') || ''
    board.go(destination, /^\d{4}-\d{2}$/.test(period) ? period : '', /^[2-9A-HJ-NP-Z]{8}$/.test(focus) ? focus : '')
  } else load('mix')

  function react(item, kind, parent) {
    const like = kind === 'like'
    const b = control(
      like ? 'gal-like' : 'cm-bookmark',
      '',
      like ? 'heart' : 'bookmark',
      async () => {
        if (!me) return auth()
        if (item.pending) return
        if (like && !item.liked && item.own && !item.allowSelf) return (parent || zoom).message(c('selfLike'), true)
        item.pending = true
        try {
          const data = await community(kind, { token: item.token, [like ? 'liked' : 'saved']: !(like ? item.liked : item.saved) })
          if (view === 'author' && items.includes(item)) {
            const change = like ? data.likes - item.likes : data.saves - item.saves
            board.adjust(like ? 'likes' : 'saves', change)
          }
          Object.assign(item, data)
          if (view === 'favorites' && !like && !item.saved) {
            zoom?.close()
            await load('favorites', page)
          }
          for (const root of [box, zoom])
            for (const bt of root?.querySelectorAll('[data-reaction]') || [])
              if (bt.dataset.token === item.token) bt.refresh?.(item)
        } catch (e) {
          fault('galleryWork', e)
          handle(e, parent || zoom)
        } finally {
          item.pending = false
        }
      },
      !like,
    )
    if (!like) b.append(el('span'))
    b.dataset.token = item.token
    b.dataset.reaction = kind
    b.refresh = (row) => {
      const active = like ? row.liked : row.saved
      const label = like ? (active ? c('unlike') : t('galleryLike')) : c(active ? 'unstar' : 'star')
      b.setAttribute('aria-pressed', String(!!active))
      b.title = like && !active && row.own && !row.allowSelf ? c('selfLike') || label : label
      const count = (like ? row.likes : row.saves) ?? 0
      b.setAttribute('aria-label', b.title + (count != null ? ' · ' + count : ''))
      if (count != null) b.querySelector('span').textContent = count < 1000 ? count : Math.floor(count / 1000) + 'k'
    }
    b.refresh(item)
    return b
  }
  function applyButton(item, parent) {
    const use = control('gal-apply', t('galleryApply'), null, async () => {
      if (item.applying) return
      item.applying = use.disabled = true
      try {
        if (item.decoded.model === 'rig' && !(await state.prepareRig(item.decoded.options)))
          return parent.message(t('galleryFailed'), true)
        const profile = offline ? null : await community('workAccess', {
          token: item.token, intent: 'apply',
          current: state.personalSkin && state.identity?.method === 'mojang' ? state.identity.uuid : undefined,
        })
        const skin = state.personalSkin ? state.skin : await art.skinFor(item.decoded.identity, item.texture)
        if (!skin && !offline) throw Error('skin')
        if (!parent.open) return
        await apply(
          { ...item.decoded, identity: offline ? null : { method: 'mojang', name: profile.player, uuid: profile.uuid, host: '' } },
          skin,
        )
        ctx.guestActivity('apply')
        zoom?.close()
        box.close()
        if (matchMedia('(max-width:980px)').matches)
          document.querySelector('#active-content .stage')?.scrollIntoView({ block: 'center' })
      } catch (e) {
        fault('galleryWork', e)
        parent.message(e.status ? errorText(c,e) : t('galleryFailed'), true)
      } finally {
        item.applying = use.disabled = false
      }
    })
    use.disabled = !item.decoded
    return use
  }

  // Remember just the visible page, never a stack of canvases or private account responses.
  function remember() {
    if (trail.length >= 12) trail.shift()
    trail.push({
      mode: view, page, author, authorSort, skin, top: scroll.scrollTop,
      tokens: isOneScreen(view) ? items.map(row => row.token) : [],
    })
  }
  function showAuthor(item) {
    zoom?.close()
    if (view === 'author' && item) {
      scroll.scrollTop = 0
      return
    }
    if (view !== 'author') remember()
    authorSort = 'latest'
    author = !item || item.own ? 'me' : item.token
    load('author', 1, { record: 'author' })
  }
  function showSkin(item) {
    zoom?.close()
    if (view !== 'skin') remember()
    skin = item.token
    load('skin', 1, { record: 'skin' })
  }
  function goBack() {
    const last = trail.pop()
    if (!last) return load('mix')
    author = last.author
    authorSort = last.authorSort
    skin = last.skin
    load(last.mode, last.page, { keep: true, restore: last })
  }
  function enlarge(item, fromShare = false) {
    if (zoom?.open) return
    const report = item.author && !item.own && item.state === 'approved' ?
      control('cm-report-link', c('reportAction'), null, () => {
        if (!me) return auth()
        reportPost(ctx, item, zoom)
      }) : null
    zoom = panel('zoom', t('modelNames')[item.decoded.model], t, report)
    const host = el('div', 'gal-art gal-large')
    zoom.append(host, works.details(item, zoom))
    zoom.present()
    if (!fromShare) activity('zoom')
    async function preview() {
      host.replaceChildren()
      host.setAttribute('aria-busy', 'true')
      try {
        await art.paint(host, item.decoded, true)
      } catch (e) {
        const detail = host.closest('dialog[open]')
        if (!detail) return
        fault('galleryArt', e)
        host.removeAttribute('aria-busy')
        if (['rateError', 'skinBlocked', 'offlineError'].includes(e.skinError))
          detail.message(t(e.skinError), true)
        host.append(control('gal-apply', t('retryLoading'), 'refresh', preview))
      }
    }
    preview()
  }
  function pager(pages) {
    navigation.replaceChildren()
    if (isBoard(view) || pages <= 1) return
    const prev = control('', t('galleryPrev'), 'left', () => load(view, page - 1, { record: 'page' }), true)
    const next = control('', t('galleryNext'), 'right', () => load(view, page + 1, { record: 'page' }), true)
    prev.disabled = page === 1
    next.disabled = page === pages
    navigation.append(prev, el('span', '', page + ' / ' + pages), next)
  }
  async function load(mode, number = 1, { keep = false, refresh = false, focus = '', restore, record } = {}) {
    if (mode !== 'author' && mode !== 'skin') trail.length = 0
    const previousTop = restore?.top ?? (keep ? scroll.scrollTop : 0)
    const seq = ++version
    stop?.()
    job?.abort()
    job = new AbortController()
    const avoid = restore?.tokens ?? (view === mode && isOneScreen(mode) ? items.map(row => row.token) : [])
    if (mode !== view) items = []
    view = mode
    page = number
    screen('list')
    board.begin(mode, author, authorSort)
    navigation.replaceChildren()
    scroll.scrollTop = 0
    grid.replaceChildren()
    grid.dataset.mode = mode
    const fit = isOneScreen(mode)
    scroll.classList.toggle('is-fit', fit)
    grid.classList.toggle('is-fit', fit)
    grid.classList.toggle('is-board', isBoard(mode))
    capacity = layout()
    grid.setAttribute('aria-busy', 'true')
    try {
      const params = { view: mode, page: number, size: capacity }
      if (mode === 'skin') params.skin = skin
      if (mode === 'author') Object.assign(params, { author, sort: authorSort })
      if (isBoard(mode)) Object.assign(params, {
        language: document.documentElement.lang === 'ja' ? 'jp' : document.documentElement.lang,
        period: board.month(), turn: draw, refresh, focus, avoid, keep: keep && avoid.length > 0,
      })
      const data = offline
        ? await offline.gallery.request('gallery', params)
        : await community('list', params, job.signal)
      if (seq !== version || !box.open) return
      await session(data.me || null)
      if (seq !== version || !box.open) return
      update(data.me || null)
      board.update(data)
      // The history picker can keep the same height when the server
      // adds or clears its note, so a ResizeObserver alone can miss it.
      if (isBoard(mode)) resize()
      if(mode==='mix'&&!params.keep)draw=(draw+capacity)%100
      items = data.items
      page = data.page
      for (const item of items) {
        item.allowSelf = !!data.allowSelf
        if (offline) item.state = item.status || 'approved'
      }
      const nodes = new Map()
      if (items.length) {
        grid.replaceChildren(...items.map(item => works.card(item, nodes, mode, box)))
        if (previousTop) scroll.scrollTop = previousTop
        if (focus && mode === 'history') {
          const index = items.findIndex(item => item.token === focus)
          grid.children[index]?.scrollIntoView({ block: 'nearest' })
        }
        stop = art.queue(scroll, nodes)
      } else {
        const label = mode === 'skin' ? 'noSkinWorks' : isBoard(mode) ? 'noBoard' : 'empty'
        const message = c(label)
        if (message) grid.append(el('p', 'gal-empty', message))
      }
      pager(data.pages)
      // Layout changes, restoring the previous list and reaction updates are not navigation.
      if (record) activity(record)
    } catch (e) {
      if (seq !== version || !box.open) return
      if (e.status === 401) {
        update(null)
        view = 'mix'
        return auth()
      }
      if (e.message === 'banned') update(null)
      fault('galleryLoad', e)
      const msg = el('div', 'gal-empty', errorText(c, e))
      if (retryable(e)) msg.append(control('gal-apply', t('galleryRetry'), 'refresh', () => {
        activity('reload')
        load(mode, number)
      }))
      grid.replaceChildren(msg)
    } finally {
      if (seq === version) {
        board.finish()
        grid.removeAttribute('aria-busy')
      }
    }
  }
}
