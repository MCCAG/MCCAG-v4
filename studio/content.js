const id = (k) => document.getElementById(k)
export function localContent(input, words) {
  const data = { ...input }
  const cn = document.documentElement.lang.startsWith('zh')
  const { team, group, qq, email } = data.siteinfo || {}
  if (!cn) data.announcement = null
  if (!team || !words) return data
  const contact = {
    contact: true,
    heading: cn ? '联系方式' : words.contact,
    links: cn
      ? [
          { type: 'group', title: 'QQ 群', note: '交流、建议与 Bug 反馈', ...group },
          { type: 'qq', title: '商务 QQ', note: '广告投放与合作', ...qq },
          { type: 'mail', title: '工单邮箱', note: '隐私删除、模型申诉与 Bug 反馈', ...email },
        ]
      : [{ type: 'mail', title: words.contact, note: words.mailContact, ...email }],
  }
  const makers = {
    heading: '制作团队',
    links: team.map((person) => ({
      label: person.name + (person.role ? ' · ' + person.role : ''),
      url: person.url,
    })),
  }
  const intro = data.about?.sections || []
  data.about = { ...data.about, sections: [...intro, makers, contact] }
  if (!cn) {
    for (const key of ['privacy', 'terms', 'updates'])
      data[key] = {
        title: words[key],
        sections: [
          {
            heading: key === 'updates' ? 'V4.4' : words[key],
            text: words[key + 'Text'],
            links: [],
          },
        ],
      }
  }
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
    const c = cn ? data.siteinfo.group : data.siteinfo.email,
      button = document.querySelector('.community')
    button.href = safe(c.url, true) || '#'
    button.textContent = (cn ? words['qq-group'] + '：' : words.feedback + ' · ') + c.name
    button.hidden = false
  }
  if (data.friends) {
    render(
      friends,
      data.friends.items.map((f) => ({
        ...f,
        name: cn
          ? f.name
          : { 苦力怕论坛: words['friendly-link-1'], MC导航网: words['friendly-link-2'] }[f.name] || f.name,
      })),
    )
    id('friends-label').hidden = !friends.childElementCount
  }
}
