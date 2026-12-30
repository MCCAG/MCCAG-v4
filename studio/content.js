const id = (k) => document.getElementById(k)
// Only translate shipped copy. A custom paragraph, link label or role stays with its author.
const introductions = new Set([
  '用 Minecraft 皮肤制作像素头像、Q 版动图或 3D 形象。输入正版 ID、连接皮肤站或上传 PNG，选好模型，再搭配服饰、表情、姿势和背景。\n\n作品可以保存到设备，也能用分享码继续编辑。用正版 ID 制作的作品还可以投稿到灵感社区。',
  'MCCAG 是为 Minecraft 玩家制作的头像生成器。输入正版 ID、使用皮肤站或上传 PNG，就能把同一张皮肤做成像素头像、Q版动图或 3D 形象。\n\n第四代提供六种模型。调好姿势、光照和背景后，可以保存图片，也可以把分享码发给朋友，让对方接着编辑。',
])
const projectLabels = ['MCCAG 项目主页', '第四代前端', '第四代渲染 API', '第三代前端', '第三代渲染 API', '初代项目']
const roles = ['发起人，第一、二、三、四代开发', '第三代共同开发', '第二、三代共同开发']

export function localContent(input, words) {
  const data = { ...input }
  const cn = document.documentElement.lang.startsWith('zh')
  const { team, group, qq, email } = data.siteinfo || {}
  if (!cn) data.announcement = null
  if (!team || !words) return data
  const page = words.aboutPage || {}
  for (const [key, title] of Object.entries({ updates: '更新信息', privacy: '隐私政策', terms: '服务条款' })) {
    if (data[key]?.title === title && page[key]) data[key] = { ...data[key], title: page[key] }
  }
  const contact = {
    contact: true,
    heading: page.contact || (cn ? '联系方式' : words.feedback),
    links: cn
      ? [
          { type: 'group', title: 'QQ 群', note: '交流、建议与 Bug 反馈', ...group },
          { type: 'qq', title: '商务 QQ', note: '广告投放与合作', ...qq },
          { type: 'mail', title: page.mailTitle || '工单邮箱', note: page.mailNote || '隐私删除、申诉与 Bug 反馈', ...email },
        ]
      : [{ type: 'mail', title: page.mailTitle || words.feedback, note: page.mailNote || '', ...email }],
  }
  const makers = {
    team: true,
    heading: page.team || '制作团队',
    links: team.map((person) => ({
      label: person.name + (person.role ? ' · ' + (page.roles?.[roles.indexOf(person.role)] || person.role) : ''),
      url: person.url,
    })),
  }
  const about = { ...data.about }
  if (about.title === '关于 MCCAG' && page.title) about.title = page.title
  const sections = (about.sections || []).map((item) => {
    const section = { ...item }
    if (introductions.has(section.text) && page.intro) section.text = page.intro
    if (section.heading === 'GitHub' && Array.isArray(section.links)) {
      section.links = section.links.map((link) => ({
        ...link, label: page.links?.[projectLabels.indexOf(link.label)] || link.label,
      }))
    }
    return section
  })
  if (cn) sections.push(makers, contact)
  else {
    sections.splice(1, 0, contact)
    sections.push(makers)
  }
  data.about = { ...about, sections }
  return data
}
export function refreshFooter(data, words, safe) {
  if (!words) return
  const cn = document.documentElement.lang.startsWith('zh')
  const team = id('makers'),
    friends = id('friends')
  const render = (host, list) => {
    host.replaceChildren()
    for (const row of list) {
      const url = safe(row.url)
      if (!url) continue
      const a = document.createElement('a')
      a.className = 'footer-link'
      a.rel = 'noopener noreferrer'
      a.target = '_blank'
      a.href = url
      a.textContent = row.name
      if (row.id) a.dataset.friend = row.id
      host.append(a)
    }
  }
  if (data.siteinfo) {
    render(team, data.siteinfo.team)
    const contact = cn ? data.siteinfo.group : data.siteinfo.email
    const entry = id('studio-contact')
    const url = safe(contact?.url, !cn)
    if (entry) {
      entry.hidden = !url || !contact?.name
      if (entry.hidden) entry.removeAttribute('href')
      else {
        entry.href = url
        entry.dataset.contact = cn ? 'group' : 'mail'
        const label = cn ? '交流群' : words.feedback || words['qq-group']
        entry.title = label + ' ' + contact.name
        entry.querySelector('span').textContent = entry.title
      }
      refreshInvite()
    }
  }
  if (data.friends) {
    render(
      friends,
      data.friends.items.map((f) => ({
        ...f,
        name: cn ? f.name : f.nameEn?.trim() || f.name,
      })),
    )
    id('friends-label').hidden = !friends.childElementCount
  }
}

export function safeLink(value, mail = false) {
  try {
    const u = new URL(value)
    return ['https:', 'http:'].includes(u.protocol) || (mail && u.protocol === 'mailto:') ? u.href : null
  } catch {
    return null
  }
}

// Choose the copy once per editor view. Never rotate a link under the user's pointer.
const invitation = [
  '晒晒你的新头像', '一起聊聊皮肤搭配', '分享你的创作技巧', '遇到问题或有新点子？',
  '和大家交换分享码', '来看看大家的作品',
]
const recentTips = []
function pickTip(pool) {
  const fresh = pool.filter((name) => !recentTips.includes(name))
  const options = fresh.length ? fresh : pool
  return options[Math.floor(Math.random() * options.length)]
}
let suggestion, refreshTip
function refreshInvite() {
  refreshTip?.()
}

// A pixel chat pair shares the model tips' layout, without rendering another skin.
function chatFigure() {
  const scene = document.createElement('span')
  scene.className = 'tip-figure'
  scene.setAttribute('aria-hidden', 'true')
  scene.innerHTML = `<svg viewBox="0 0 32 32" shape-rendering="crispEdges">
    <path fill="#269daf" d="M6 12h20v2h2v10h-2v2h-2v3h-2v-1h-2v-2H6z"/>
    <path fill="#55d4cc" d="M8 11h17v2h2v10h-2v2h-2v2h-2v-2h-2v-2H8z"/>
    <path fill="#fff" d="M14 18h2v2h-2zm4 0h2v2h-2zm4 0h2v2h-2z"/>
    <path fill="#3367c1" d="M5 6h14v2h2v10h-2v2h-7v2h-2v2H7v-4H5v-2H3V8h2z"/>
    <path fill="#649fff" d="M5 5h14v2h1v10h-2v1h-7v2H9v1H8v-3H5v-2H4V7h1z"/>
    <path fill="#91caff" d="M5 5h14v1H6v2H4V7h1z"/>
    <path fill="#fff" d="M8 9h1V8h2v1h2V8h2v1h1v3h-1v1h-1v1h-1v1h-2v-1h-1v-1H9v-1H8z"/>
  </svg>`
  return scene
}

function groupCard(source, copy) {
  const link = document.createElement('a')
  link.className = 'model-tip studio-invite'
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.dataset.contact = 'group'
  link.href = source.href
  link.title = source.title
  const message = document.createElement('span')
  message.className = 'tip-message'
  const text = document.createElement('span')
  text.textContent = copy
  const action = document.createElement('strong')
  action.textContent = '加入交流群 ↗'
  message.append(text, action)
  link.append(chatFigure(), message)
  return link
}

// Reuse the draw across control repaints and lazy site-config updates. Without
// a valid, localized group link, the five other models share all of the slots.
const groupWeight = 0.7
export function editorTip(scroller, model, tab, choices, modelCard) {
  const key = model + ':' + tab
  if (suggestion?.key !== key) {
    // Only count the tip actually shown in the previous view. Changes to
    // controls and asynchronous contact updates are not new draws.
    if (suggestion?.shown) {
      recentTips.unshift(suggestion.shown)
      if (recentTips.length > 2) recentTips.pop()
    }
    const pool = choices.filter((name) => name !== model)
    suggestion = {
      key,
      invite: Math.random() < groupWeight,
      other: pickTip(pool),
      copy: pickTip(invitation),
    }
  }
  const slot = document.createElement('div')
  slot.className = 'model-tip-space'
  scroller.append(slot)
  refreshTip = () => {
    if (!slot.isConnected) return
    const source = id('studio-contact')
    const group = suggestion.invite && source && !source.hidden && source.dataset.contact === 'group'
    const kind = group ? 'group' : suggestion.other
    suggestion.shown = group ? suggestion.copy : kind
    if (!kind) {
      slot.hidden = true
      return
    }
    slot.hidden = false
    if (slot.dataset.kind !== kind) {
      slot.dataset.kind = kind
      slot.replaceChildren(group ? groupCard(source, suggestion.copy) : modelCard(kind))
    } else if (group) {
      slot.firstChild.href = source.href
      slot.firstChild.title = source.title
    }
  }
  refreshInvite()
}
