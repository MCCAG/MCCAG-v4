import { element as el } from './dom.js'
import { glyph, control, panel } from './gallery-ui.js'
import { community, errorText, previewLab } from './community-api.js'

import { avatar, avatarPicker } from './community-avatars.js'

function input(label, name, type, autocomplete, icon) {
  const row = el('label', 'cm-field')
  const box = el('span', 'cm-input')
  const f = el('input')
  f.name = name
  f.type = type
  f.autocomplete = autocomplete
  f.required = true
  f.setAttribute('aria-label', label)
  f.placeholder = label
  f.maxLength = type === 'email' ? 254 : 128
  f.spellcheck = false
  box.append(glyph(icon), f)
  row.append(box)
  return { row, f, box }
}
function password(c, label, name = 'password', current = false) {
  const { row, box, f } = input(
    label,
    name,
    'password',
    current ? 'current-password' : 'new-password',
    'lock',
  )
  if (!current) f.minLength = 10
  const eye = control(
    'cm-eye',
    c('showPassword'),
    'eye',
    () => {
      const visible = f.type === 'password'
      f.type = visible ? 'text' : 'password'
      eye.setAttribute('aria-pressed', String(visible))
      eye.title = c(visible ? 'hidePassword' : 'showPassword')
      eye.setAttribute('aria-label', eye.title)
    },
    true,
  )
  box.append(eye)
  return row
}
function check(label, name) {
  const row = el('label', 'cm-check')
  const f = el('input')
  f.type = 'checkbox'
  f.name = name
  row.append(f, el('span', '', label))
  return row
}
export function labLink(text, url = '/inbox/') {
  const a = el('a', 'cm-lab-link', text + ' ↗')
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  return a
}
export function rules({ c, t }) {
  const box = panel('rules', c('rules'), t)
  const body = el('div', 'cm-rules')
  const list = el('ol')
  const add = (key, values = {}, before = null) => {
    const text = c(key)?.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '')
    return text ? list.insertBefore(el('li', '', text), before) : null
  }
  add('ruleOne')
  add('ruleTwo')
  add('ruleThree')
  add('ruleFour')
  const closing = add('ruleFive')
  list.setAttribute('aria-busy', 'true')
  body.append(list, control('gal-primary', t('closePanel'), null, () => box.close()))
  box.append(body)
  box.present()
  const ctl = new AbortController()
  box.addEventListener('close', () => ctl.abort(), { once: true })
  community('rules', {}, ctl.signal).then((data) => {
    if (!box.open) return
    const line = (key, values) => add(key, values, closing)
    if (!data.register) line('ruleSignupsOff')
    if (data.post) {
      if (data.unlimited !== true) {
        line('ruleLimits', { daily: data.perDay, first: data.firstDay })
        if (data.reviewFirst !== false) line('rulePending', { limit: data.pendingMax })
      }
      if (data.reviewFirst === false) line('ruleDirect')
    } else line('ruleClosed')
    if (!data.vote) line('ruleLikesOff')
  }).catch((e) => {
    if (!box.open || ctl.signal.aborted) return
    const message = errorText(c, e)
    if (message) list.after(el('p', '', message))
  }).finally(() => list.removeAttribute('aria-busy'))
}

function codeField(c, email, purpose, hint, active, cooldown = { until: 0 }, current) {
  const otp = input(c('verification'), 'code', 'text', 'one-time-code', 'shield')
  otp.f.inputMode = 'numeric'
  otp.f.maxLength = 6
  otp.f.pattern = '[0-9]{6}'
  email.addEventListener('input', () => { otp.f.value = '' })
  const send = control('cm-get-code', c('sendCode'), null, async () => {
    if (send.disabled || (current && !current.reportValidity()) || !email.reportValidity()) return
    send.disabled = true
    hint(c('sending'))
    try {
      const sent = await community('send', {
        email: email.value, purpose, ...(current ? { current: current.value } : {}),
      })
      cooldown.until = Date.now() + 1000 * sent.wait
      if (!active()) return
      hint(c(purpose === 'changeEmail' ? 'newEmailSent' : 'sent'))
      otp.f.focus()
    } catch (err) {
      hint(errorText(c, err), true)
    } finally {
      countdown()
    }
  })
  let timeout
  function countdown() {
    if (!active()) return
    clearTimeout(timeout)
    const s = Math.max(0, Math.ceil((cooldown.until - Date.now()) / 1000))
    send.disabled = s > 0
    send.textContent = s ? s + ' s' : c('sendCode')
    if (s) timeout = setTimeout(countdown, 1000)
  }
  queueMicrotask(countdown)
  otp.box.append(send)
  return otp.row
}

export function signIn({ c, t }, host, finish, back) {
  const wrap = el('div', 'cm-login')
  const backBtn = control('cm-back', c('back'), 'left', back)
  host.replaceChildren(backBtn, wrap)
  let address = '',
    mode = 'login',
    serial = 0
  const cooldown = { until: 0 }
  const logo = el('div', 'cm-emblem')
  const img = el('img')
  img.src = document.querySelector('.brand img')?.src || 'Resources/Logo.png'
  img.alt = ''
  logo.append(glyph('spark'), img, glyph('spark'))
  function show(which, info = '') {
    const id = ++serial
    mode = which
    const login = mode === 'login',
      register = mode === 'register'
    const nav = el('div', 'cm-toggle')
    for (const action of ['login', 'register']) {
      const b = control('', c(action), null, () => {
        if (action !== mode) show(action)
      })
      b.setAttribute('aria-pressed', String(action === mode))
      nav.append(b)
    }
    const form = el('form', 'cm-form')
    form.method = 'post'
    const mail = input(c('email'), 'email', 'email', 'username', 'mail')
    mail.f.value = address
    mail.f.oninput = () => {
      address = mail.f.value
    }
    const warning = el('div', 'cm-form-hint')
    warning.setAttribute('role', 'status')
    function hint(msg, bad = false) {
      warning.textContent = msg
      warning.classList.toggle('cm-bad', bad)
    }
    hint(info)
    form.append(mail.row)
    if (!login) form.append(codeField(c, mail.f, which, hint, () => serial === id && form.isConnected, cooldown))
    form.append(password(c, c(login ? 'password' : 'passwordHint'), 'password', login))
    const line = el('div', 'cm-line')
    if (login) {
      line.classList.add('cm-recovery')
      line.append(control('', c('forgot'), null, () => show('reset')))
    } else if (register) {
      const agree = check(c('consent'), 'agree')
      agree.querySelector('input').required = true
      line.append(
        agree,
        control('', c('rules'), null, () => rules({ c, t })),
      )
    } else line.append(control('', c('returnLogin'), 'left', () => show('login')))
    const submit = control(
      'gal-primary cm-submit',
      c(login ? 'login' : register ? 'create' : 'reset'),
      null,
      null,
    )
    submit.type = 'submit'
    form.append(line, warning, submit)
    if (previewLab) form.append(labLink(c('demoInbox')))
    form.onsubmit = async (e) => {
      e.preventDefault()
      if (submit.disabled) return
      submit.disabled = true
      const body = Object.fromEntries(new FormData(form))
      body.agree = !!body.agree
      if (register || login) body.uiLanguage = document.documentElement.lang
      hint('')
      try {
        const result = await community(which, body)
        if (id !== serial || !form.isConnected) return
        if (which === 'reset') show('login', c('resetDone'))
        else await finish(result.me, result.restored)
      } catch (e) {
        hint(errorText(c, e), true)
      } finally {
        submit.disabled = false
      }
    }
    wrap.replaceChildren(logo, el('h3', '', mode === 'reset' ? c('reset') : 'MCCAG'))
    if (mode !== 'reset') wrap.append(nav)
    wrap.append(form)
    if (id !== 1) mail.f.focus({ preventScroll: true })
  }
  show('login')
}

function namePicker({ c, t, menu, syncMenu }, me, save, note, failed) {
  const row = el('div', 'cm-name-row')
  const header = el('div', 'cm-name-heading')
  const label = el('div')
  const preview = el('strong', '', me.nickname)
  label.append(el('small', '', c('nickname')), preview)
  const language = el('select')
  language.setAttribute('aria-label', c('nameLanguage'))
  for (const [key, name] of Object.entries({ zh:'简体中文', en:'English', jp:'日本語', ko:'한국어', fr:'Français', de:'Deutsch' }))
    language.add(new Option(name, key))
  language.value = me.nameLanguage || 'zh'
  if (!language.value) language.value = 'en'
  const roll = control('cm-roll', t('galleryShuffle'), 'refresh', () => offer(true))
  const choices = el('div', 'cm-name-choices')
  const hint = el('small', 'cm-name-hint', c('nameHint'))
  const buttons = []
  let current = me.nickname, choice = ''
  function select(name) {
    choice = name
    preview.textContent = choice || current
    hint.hidden = !choice || !hint.textContent
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.textContent === choice))
  }
  function clear() {
    buttons.length = 0
    choices.replaceChildren()
    select('')
  }
  function busy(value) {
    language.disabled = roll.disabled = save.disabled = value
    for (const b of buttons) b.disabled = value
    if (language.isConnected) syncMenu(language)
  }
  async function offer(pickFirst) {
    if (roll.disabled) return
    clear()
    busy(true)
    note.textContent = ''
    try {
      const result = await community('randomName', { nameLanguage: language.value })
      if (!row.isConnected) return
      const names = result.choices || [result.choice]
      for (const name of names) {
        const button = control('cm-name-option', name, null, () => select(name === choice ? '' : name))
        button.lang = language.value === 'jp' ? 'ja' : language.value
        choices.append(button)
        buttons.push(button)
      }
      select(pickFirst ? names[0] : '')
    } catch (e) {
      await failed(e)
    } finally {
      busy(false)
    }
  }
  header.append(label)
  header.append(language, roll)
  menu(language)
  language.onchange = () => offer(false)
  hint.hidden = true
  row.append(header, choices, hint)
  return {
    row, busy, choice: () => choice,
    saved(member) {
      current = member.nickname
      language.value = member.nameLanguage || 'zh'
      clear()
    },
  }
}

export function settings(ctx, host, me, update, exit, showHome) {
  const { c, t } = ctx
  const form = el('form', 'cm-profile cm-form')
  form.method = 'post'
  const head = el('div', 'cm-profile-head')
  const details = el('div')
  const title=el('h3','cm-account-title')
  title.append(el('span','',me.nickname),el('small','',c('uid').replace('{n}', me.number)))
  const emailText = el('p', 'cm-email-value', me.email)
  details.append(title, emailText)
  const home = control('cm-profile-link', c('home'), null, showHome, true)
  home.append(avatar(me.avatar))
  head.append(home, details)
  const picker = avatarPicker(c, me.avatar, home)
  const note = el('p', 'cm-form-hint')
  note.setAttribute('role', 'status')
  const review=check(c('reviewMail'),'notices')
  const notify=review.querySelector('input')
  notify.checked=!!me.notices
  const change = control('gal-primary', c('saveProfile'), null, null)
  change.type = 'submit'
  let names
  function showName(member) {
    title.firstChild.textContent = member.nickname
    if (member.nicknameLocked) {
      names?.row.remove()
      names = null
    } else if (!names) {
      names = namePicker(ctx, member, change, note, failed)
      head.after(names.row)
    } else names.saved(member)
  }
  async function failed(error) {
    if (error.message !== 'stale') {
      note.textContent = errorText(c, error)
      return
    }
    // A name can become locked while a previous choice is still on screen.
    note.textContent = c('failed')
    const session = await community('session').catch(() => null)
    if (!form.isConnected || session?.me?.number !== me.number) return
    update(session.me)
    showName(session.me)
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (change.disabled) return
    change.disabled = true
    names?.busy(true)
    try {
      const data = { avatar: picker.value(), notices: notify.checked }
      if (names) data.choice = names.choice()
      const result = await community('avatar', data)
      update(result.me)
      showName(result.me)
      note.textContent = c('saved')
    } catch (e) {
      await failed(e)
    } finally {
      change.disabled = false
      names?.busy(false)
    }
  }
  function sensitive(action) {
    const box = panel('security', c(action), t)
    const form = el('form', 'cm-form cm-sensitive')
    form.method = 'post'
    const bad = el('p', 'cm-form-hint cm-bad')
    bad.setAttribute('role', 'alert')
    const current = password(c, c('currentPass'), 'current', true)
    form.append(el('p', '', c(action + 'Note')), current)
    function hint(message, error = false) {
      bad.classList.toggle('cm-bad', error)
      bad.textContent = message
    }
    if (action === 'change') form.append(password(c, c('passwordHint')))
    if (action === 'changeEmail') {
      const mail = input(c('newEmail'), 'email', 'email', 'email', 'mail')
      form.append(mail.row, codeField(c, mail.f, action, hint, () => box.open, {}, current.querySelector('input')))
    }
    const send = control(action === 'deleteMe' ? 'cm-danger' : 'gal-primary', c(action), null, null)
    send.type = 'submit'
    form.append(bad, send)
    if (previewLab && action === 'changeEmail') form.append(labLink(c('demoInbox')))
    form.onsubmit = async (e) => {
      e.preventDefault()
      if (send.disabled) return
      send.disabled = true
      try {
        const result = await community(action, Object.fromEntries(new FormData(form)))
        box.close()
        if (action === 'changeEmail') {
          update(result.me)
          if (!names || result.me.nicknameLocked || result.me.nickname !== title.firstChild.textContent)
            showName(result.me)
          emailText.textContent = result.me.email
          note.textContent = c('changeEmailDone')
          host.closest('dialog')?.message(c('changeEmailDone'))
        } else exit(c(action + 'Done'))
      } catch (err) {
        hint(errorText(c, err), true)
      } finally {
        send.disabled = false
      }
    }
    box.append(form)
    box.present()
  }
  form.append(
    head,
    picker.root,
    review,
    change,
    note,
    control('cm-outline', c('changeEmail'), 'mail', () => sensitive('changeEmail')),
    control('cm-outline', c('change'), 'lock', () => sensitive('change')),
    control('cm-outline', c('rules'), 'shield', () => rules({ c, t })),
    control('cm-remove', c('deleteMe'), null, () => sensitive('deleteMe')),
  )
  showName(me)
  host.replaceChildren(form)
}
