// Included only by build-offline. Local fixtures and votes never leave this file.
import { makeCode, readCode } from '../studio/share.js'
import { defaults, setView } from '../studio/quick.js'

const key = 'mccag:offline-gallery:410'
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
function examples(site) {
  const rows = site.recommendations.map(({ code }) => code)
  for (const [i, model] of ['chibi', 'minimal', 'sprite', 'side', 'vintage', 'rig'].entries()) {
    const options = defaults(model)
    options.bgStyle = 'solid'
    options.colors = [['#b7e5ff', '#ffcfda', '#c9eee4', '#cec8fe', '#ffe3af', '#a8cdf5'][i]]
    if (model === 'rig') setView(options, 17)
    rows.push(makeCode({ model, options, format: model === 'chibi' ? 'GIF' : 'PNG', size: 512 }))
  }
  const ages = [5, 32, 9, 56, 2, 41, 14, 8, 41, 1, 66, 27, 3, 2, 4, 1, 33, 29]
  const likes = [138, 186, 45, 56, 4, 88, 39, 92, 163, 2, 38, 114, 72, 13, 28, 3, 86, 51]
  return rows.map((payload, i) => ({
    token: [
      'K8R5AH7P',
      'Z2NY45VK',
      'AN98R2MW',
      'R8E2UJX5',
      'QTRH48WF',
      'SP9FUT8R',
      'LKN7RW5D',
      '6VZN45UG',
      'V6C78WRF',
      'DCPZ7X5Y',
      'E4K7UH6Q',
      'PC8WY7RM',
      'HJ84FN6E',
      'MP94WG83',
      'S8AZLK3H',
      '2AKP67XE',
      'WY9JA53F',
      'BF4C2K9T',
    ][i],
    payload,
    likes: likes[i],
    liked: false,
    age: ages[i],
    status: 'approved',
  }))
}
function randomOrder(rows) {
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[rows[i], rows[j]] = [rows[j], rows[i]]
  }
  return rows
}
function choose(rows, { turn, avoid, size = 6 }) {
  const fresh = [...rows].sort((a, b) => a.age - b.age)
  const popular = [...rows].sort((a, b) => b.likes - a.likes)
  const pools = [
    popular.filter((r) => r.age <= 30 && r.likes > 0).slice(0, 30),
    popular.filter((r) => r.age > 30 && r.likes > 0).slice(0, 30),
    fresh.slice(0, Math.min(18, Math.ceil(rows.length / 2))),
  ]
  const chosen = new Set()
  const extra = [0, 2, 0, 1, 2][turn % 5]
  function pick(pool, count, skip) {
    for (const row of randomOrder(pool)) {
      if (chosen.size === size || count === 0) break
      if (chosen.has(row) || (skip && avoid.includes(row.token))) continue
      chosen.add(row)
      count--
    }
  }
  pools.forEach((pool, i) => pick(pool, [2, 1, 2][i] + Number(extra === i), true))
  pick([...rows], size, true)
  pick([...rows], size, false)
  return randomOrder([...chosen])
}
function localGallery(site) {
  let data
  function load() {
    if (data) return data
    try {
      data = JSON.parse(localStorage.getItem(key))
    } catch {}
    if (!Array.isArray(data)) data = []
    return data
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(data))
    } catch {}
  }
  let seed
  function all() {
    const local = load()
    const overrides = new Set(local.map((row) => row.token))
    return [...local, ...(seed ||= examples(site)).filter((row) => !overrides.has(row.token))]
  }
  function resolve(token) {
    return all().find((row) => row.token === token)?.payload
  }
  function issue(payloads) {
    const codes = payloads.map((payload) => {
      const existing = all().find((row) => row.payload === payload)
      if (existing) return existing.token
      let token
      do {
        token = Array.from(crypto.getRandomValues(new Uint8Array(8)), (v) => alphabet[v % 32]).join('')
      } while (resolve(token))
      load().unshift({ token, payload, status: 'private', likes: 0, liked: false, age: 0 })
      return token
    })
    let privateCount = 0
    data = load().filter(
      (row) => row.status !== 'private' || ++privateCount <= 64 || codes.includes(row.token),
    )
    save()
    return codes
  }
  async function request(action, input) {
    const { view, token } = input
    const items = all()
    const item = items.find((row) => row.token === token)
    if (action === 'rules') return { register:true, post:true, vote:true, perDay:5, firstDay:2, pendingMax:10 }
    if (action === 'gallery') {
      const size = input.size || 6
      const shown = items.filter((r) => view === 'mine' ? r.own && r.status !== 'private' :
        r.status === (view === 'pending' ? 'pending' : 'approved'))
      const popular = ['hot','month','week','history'].includes(view)
      shown.sort((a, b) => popular ? b.likes - a.likes || a.age - b.age : a.age - b.age)
      // Include a one-work chart so the mobile preview exercises sparse lists.
      if (view === 'month') shown.splice(1)
      const pages = Math.max(1, Math.ceil(shown.length / size))
      const page = Math.min(input.page, pages)
      const results = view === 'mix' ? choose(shown, input) : shown.slice((page - 1) * size, page * size)
      const author = { nickname:'MCCAG', number:'10000001', avatar:0, posts:shown.length,
        likes:shown.reduce((n, r) => n + r.likes, 0), saves:0 }
      return {
        items:results.map((r, i) => ({ ...r, author:author.nickname, player:'NKeishi',
          official:!r.own, rank:popular ? i + 1 : undefined })),
        page, pages, months:['2026-12'], period:'2026-12',
        author:view === 'author' ? author : undefined,
        skin:view === 'skin' ? { player:'NKeishi', posts:shown.length } : undefined,
      }
    }
    if (!item) throw Error('missing')
    if (action === 'inspect') {
      return { token, texture:'sample', player:'NKeishi', number:'10000001', reviewFirst:true }
    }
    if (action === 'withdraw' && item.own) {
      item.status = 'withdrawn'
      save()
      return { ok:true }
    }
    if (action === 'gallerySubmit' || action === 'submit') {
      readCode(item.payload)
      if (item.status !== 'private')
        return { status: item.status === 'rejected' ? 'unavailable' : item.status }
      item.own = true
      item.status = 'pending'
      save()
      return { status: 'submitted' }
    }
    if (action === 'review' && item.status === 'pending') {
      item.status = input.decision === 'approve' ? 'approved' : 'rejected'
      data = [item, ...load().filter((row) => row !== item)]
      save()
      return { ok: true }
    }
    if (action === 'galleryLike' && item.status === 'approved') {
      if (!item.liked) {
        item.liked = true
        item.likes++
        if (!load().includes(item)) load().push(item)
        save()
      }
      return { likes: item.likes, liked: true }
    }
    throw Error('unavailable')
  }
  return { issue, resolve, request }
}
const preview = globalThis.MCCAG_OFFLINE
// Only this file has a mock review queue. Never tell a tester that a demo code works online.
const guidance = {
  zh: '本地短码只在当前浏览器的这份预览中有效。投稿、审核和点赞都不会传到线上。|离线示例 · 模拟审核|待审核 · 离线模拟|通过|拒绝|已通过，请在「最新发布」查看|已拒绝，不会公开展示|暂无待审核的分享码|离线分享码：{code}\n在本文件中点击「分享参数」→「粘贴参数」即可加载。|离线分享码已复制|离线模拟投稿。审核通过后会展示在这份预览中。上传的皮肤图片不会随码保存。',
  en: 'These codes, posts and likes stay in this browser and preview only.|Offline · Review|Review queue|Accept|Reject|Accepted. See Latest.|Rejected. Not public.|No codes to review|Offline code: {code}|Local code copied|Offline demo. Approval displays your design in this file only. Uploaded skins are not included.',
  de: 'Codes, Beiträge und Likes bleiben lokal in dieser Vorschau.|Offline · Prüfen|Prüfliste|OK|Nein|Freigegeben. Siehe „Neu“.|Abgelehnt|Nichts zu prüfen|Offline-Code: {code}|Lokaler Code kopiert|Offline-Demo. Nach Freigabe nur hier sichtbar. Eigene Skin-Dateien sind nicht enthalten.',
  fr: 'Les codes, publications et mentions J’aime restent dans cet aperçu local.|Hors ligne · Valider|À vérifier|Publier|Refuser|Publié dans « Récents ».|Refusé|Aucun code à vérifier|Code hors ligne : {code}|Code local copié|Démo hors ligne. Une fois validée, votre création s’affichera ici uniquement, sans les skins importés.',
  jp: 'コード、投稿、いいねはこのブラウザーのプレビュー内でのみ有効です。|オフライン · 審査|審査待ち|承認|却下|承認しました。「新着」で確認できます。|却下しました。|審査待ちの投稿はありません|オフラインコード：{code}|コードをコピーしました|オフラインデモです。承認後はここにのみ表示されます。画像は共有されません。',
  ko: '코드, 게시물, 좋아요는 이 브라우저의 미리보기에만 저장돼요.|오프라인 · 검토|검토 대기|승인|거절|승인됐어요. 최신순에서 확인하세요.|거절됐어요.|검토할 코드가 없어요.|오프라인 코드: {code}|코드를 복사했어요.|오프라인 데모예요. 승인되면 여기에만 표시돼요. 업로드한 이미지는 공유되지 않아요.',
}
for (const [lang, words] of Object.entries(preview.languages)) {
  const labels = (guidance[lang] || guidance.en).split('|')
  const keys = [
    'shareNote',
    'demoReview',
    'demoTitle',
    'demoApprove',
    'demoReject',
    'demoApproved',
    'demoRejected',
    'demoEmpty',
    'shareSteps',
    'copied',
    'galleryNotice',
  ]
  keys.forEach((key, i) => {
    words[key] = labels[i]
  })
}
preview.gallery = localGallery(preview.content.siteinfo)
