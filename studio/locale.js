import { equipment, outfits, lastView, viewGroups, expressions, faceGroups } from './rig-options.js'
import { defaults as languageDefaults } from './catalog.js'
import { models } from './quick.js'
import { serviceRoot } from './environment.js'
import { $, storage } from './dom.js'
import { syncMenu } from './menus.js'
import { readJSON } from './requests.js'

// Ignore incomplete writes, so a bad local entry cannot break the model list or sharing.
function usableWords(data) {
  return typeof data?.shareSteps === 'string' &&
    models.every((key) => typeof data.modelNames?.[key] === 'string')
}

export function languageAt(country, list) {
  if (!country || country === 'ZZ') return 'en'
  const known = {
    CN: 'zh',
    HK: 'zh',
    MO: 'zh',
    TW: 'zh',
    JP: 'jp',
    KR: 'ko',
    KP: 'ko',
    FR: 'fr',
    MC: 'fr',
    DE: 'de',
    AT: 'de',
    LI: 'de',
  }
  let primary = known[country]
  try {
    primary ||= new Intl.Locale('und-' + country).maximize().language
  } catch {}
  return (
    [primary + '-' + country.toLowerCase(), primary, primary === 'ja' ? 'jp' : 'en', 'en'].find(
      (k) => list[k],
    ) || 'en'
  )
}

// Guest choices stay local. Account preferences come from the authenticated opening response,
// not from the public site cache or the UI's country hint.
export function languageController({ site, offline, apply, clearTransient }) {
  const onPage = document.documentElement.dataset.locale
  const locales = JSON.parse($('#locales')?.textContent || '{}')
  const preference = (onPage && onPage !== 'auto' && onPage) || storage('language')
  const browser = (navigator.language || 'en').toLowerCase().split('-')[0]
  const hint = browser === 'ja' ? 'jp' : browser
  const preferred = preference || storage('mccag:auto-language') || hint
  const supported = [...$('#language').options].map((o) => o.value)
  let manualChoice,
    languageSerial = 0
  let languageToken = '',
    selectedLang = ''
  async function language(lang) {
    const catalog = site.catalog()
    if (catalog && !catalog[lang]) lang = lang.startsWith('zh') ? 'zh' : 'en'
    const version = catalog?.[lang]?.version || languageDefaults[lang]
    const stamp = lang + '@' + version
    const seq = ++languageSerial
    if (stamp === languageToken) return
    const key = 'mccag:i18n:44:' + lang
    let data = offline?.languages?.[lang]
    let local
    try {
      local = JSON.parse(storage(key))
    } catch {}
    if (!data && local?.version === version && usableWords(local?.data)) data = local.data
    if (!data) {
      const built = languageDefaults[lang] === version
      const url = built
        ? 'Resources/Data/Languages/' + lang + '.json?v=' + version
        : serviceRoot + '?api=language&lang=' + encodeURIComponent(lang) + '&v=' + version
      try {
        data = await readJSON(url, { cache: 'force-cache', credentials: 'omit' }, 6000)
        if (!usableWords(data)) throw Error('language')
        storage(key, JSON.stringify({ version, data }))
      } catch (e) {
        site.fault('language')
        if (seq !== languageSerial) return
        // A temporarily unavailable custom translation should not block the editor.
        data = usableWords(local?.data) ? local.data : null
        if (!data && !built && languageDefaults[lang]) data = await bundled(lang)
        if (seq !== languageSerial) return
        if (!usableWords(data)) {
          if (lang !== 'en') return language('en')
          throw e
        }
      }
    }
    // A cached catalog or a manually added locale may predate the new controls.
    const groups = {
      armorNames: equipment.length,
      outfitNames: outfits.length,
      viewNames: lastView + 1,
      viewGroups: viewGroups.length,
      faceGroups: faceGroups.length,
      expressionNames: expressions.length,
      cmanimals: 12, cmcoats: 12, cmavatarColors: 12,
    }
    if (
      !data.armorClassic ||
      !data.expression ||
      !data.outlineSettings ||
      !data.rangeLimits ||
      !data.rangeStep ||
      !data.rangeError ||
      !data.outlineColor ||
      !data.browColor ||
      !data.scleraColor ||
      !data.pupilColor ||
      !data.aboutPage?.intro || !data.aboutPage?.roles?.[2] ||
      !data.galleryOpen || !data.galleryPublish || !data.galleryTitle || !data.cmlogin || !data.cmchangeEmail || !data.cmdownloadSkin || !data.cmvisitAuthor || !data.cmpostReview || !data.cmnameLanguage || !data.cmdirectPost || !data.cmruleLimits || !data.cmofficialBadge || !data.cmpostChanged ||
      Object.entries(groups).some(([k, n]) => data[k]?.length !== n)
    ) {
      const builtIn = languageDefaults[lang] ? lang : 'en'
      const fresh = await bundled(builtIn)
      if (seq !== languageSerial) return
      if (!fresh?.armorClassic) {
        if (lang !== 'en') return language('en')
        throw Error('language')
      }
      const merged = { ...fresh, ...data }
      merged.aboutPage = {
        ...fresh.aboutPage, ...data.aboutPage,
        roles: fresh.aboutPage.roles.map((role, i) => data.aboutPage?.roles?.[i] || role),
      }
      if (!data.cmruleLimits) {
        for (const key of ['cmquota', 'cmqueueFull', 'cmruleThree']) merged[key] = fresh[key]
      }
      for (const key of Object.keys(groups)) merged[key] = fresh[key].map((v, i) => data[key]?.[i] || v)
      data = merged
    }
    if (seq !== languageSerial) return
    if (selectedLang && selectedLang !== lang) {
      clearTransient()
    }
    selectedLang = lang
    languageToken = stamp
    const info = locales[lang] || locales[lang.startsWith('zh') ? 'zh' : 'en']
    document.documentElement.lang = lang === 'jp' ? 'ja' : lang
    if (info) {
      $('meta[name="description"]').content = info.description
      $('.brand h1').setAttribute('aria-label', 'MCCAG · ' + info.name)
      if (manualChoice === lang && !offline) {
        const route = locales[lang]?.url || '/'
        if (location.pathname !== route) {
          try {
            history.replaceState(history.state, '', route + location.search + location.hash)
          } catch {}
        }
        const canonical = new URL(route, 'https://mccag.cn').href
        $('link[rel="canonical"]').href = canonical
        $('meta[property="og:url"]').content = canonical
        for (const key of ['title', 'description']) {
          const content = key === 'title' ? data.title : info.description
          $('meta[property="og:' + key + '"]').content = content
          $('meta[name="twitter:' + key + '"]').content = content
        }
      }
    }
    apply(data, lang)
    site.translate(data)
  }

  function bundled(lang) {
    const url = 'Resources/Data/Languages/' + lang + '.json?v=' + languageDefaults[lang]
    return readJSON(url, { cache: 'force-cache', credentials: 'omit' }, 6000).catch(() => null)
  }
  async function initial() {
    const first = site.catalog()?.[preferred] || supported.includes(preferred) ? preferred : 'en'
    await language(first)
  }
  function rememberAccount(code) {
    site.setAccountLanguage(code)
    if (code) storage('mccag:auto-language', code)
  }
  async function session(me) {
    const code = me ? me.uiLanguage || '' : null
    if (code === site.accountLanguage() && (!code || code === selectedLang)) return
    if (!me && site.accountLanguage() === undefined) return
    rememberAccount(code)
    if (!code) {
      if (!me && selectedLang) manualChoice = selectedLang
      return
    }
    manualChoice = undefined
    try { await language(code) }
    catch { site.fault('language') }
  }
  let saving = Promise.resolve()
  function saveChoice(lang) {
    // Serialize quick choices. Do not let an old request overwrite a later selection.
    const write = async () => {
      if (lang !== manualChoice || site.accountLanguage() == null) return
      const { community } = await import('./community-api.js')
      try {
        await community('interfaceLanguage', { uiLanguage: lang })
        if (lang === manualChoice && site.accountLanguage() != null) rememberAccount(lang)
      } catch (e) {
        if (e.message !== 'needLogin') throw e
        rememberAccount(null)
        storage('language', lang)
      }
    }
    saving = saving.catch(() => {}).then(write)
    return saving
  }
  let earlyChoice
  function select(lang) {
    manualChoice = lang
    const account = site.accountLanguage()
    if (offline || account === null) storage('language', lang)
    else if (account === undefined) earlyChoice = lang
    else return Promise.all([language(lang), saveChoice(lang)])
    return language(lang)
  }
  function resolve(list, country) {
    if (list) {
      const select = $('#language')
      const old = select.value
      const names = Object.entries(list)
      if (
        names.map(([k, v]) => k + v.label).join('|') !==
        [...select.options].map((o) => o.value + o.text).join('|')
      ) {
        select.replaceChildren(...names.map(([k, v]) => new Option(v.label, k)))
        select.value = list[old] ? old : 'en'
        syncMenu(select)
      }
      const account = site.accountLanguage()
      if (earlyChoice && account !== undefined) {
        const chosen = earlyChoice
        earlyChoice = undefined
        if (account == null) storage('language', chosen)
        else saveChoice(chosen).catch(() => site.fault('language'))
      }
      const manual = manualChoice || account || preference
      const picked = country ? languageAt(country, list) : preferred
      // A missing translation falls back to English without rewriting a saved preference.
      const target = list[manual] ? manual : account ? 'en' : list[picked] ? picked : 'en'
      if ((account && !manualChoice || country && !manual) && storage('mccag:auto-language') !== target)
        storage('mccag:auto-language', target)
      if (target + '@' + list[target]?.version !== languageToken) {
        language(target).catch(() => site.fault('language'))
        return false
      }
      if (!country && !manual && !offline) return false
    }

    return true
  }
  return { initial, select, resolve, session }
}
