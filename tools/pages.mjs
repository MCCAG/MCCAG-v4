// Compile the same editor for stable locale URLs. There is no request-time templating.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import texts from './discovery.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (file) => readFileSync(root + file, 'utf8').replace(/\r\n/g, '\n')
const put = (file, s) => {
  mkdirSync(dirname(root + file), { recursive: true })
  writeFileSync(root + file, s)
}
const shortHash = (file) =>
  createHash('sha256')
    .update(readFileSync(root + file))
    .digest('hex')
    .slice(0, 12)
const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c')
const domain = 'https://mccag.cn'
const appVersion = JSON.parse(read('Resources/Data/SiteFallback.json')).about.version
if (!/^V[0-9]+([.][0-9]+)+$/.test(appVersion)) throw Error('Invalid application version')
const home = read('tools/templates/home.html').replaceAll('{{appVersion}}', appVersion)
const keys = ['minimal', 'vintage', 'side', 'sprite', 'chibi', 'rig']
const entries = Object.entries(texts)
const editorPath = (key) => (key === 'zh' ? '/zh/' : texts[key].url)
const locales = Object.fromEntries(
  entries.map(([k, { name, description }]) => [k, { name, url: editorPath(k), description }]),
)
const languages = entries.map(([k, t]) => [
  t.lang,
  JSON.parse(read('Resources/Data/Languages/' + k + '.json')),
])
const codes = entries.map(([, t]) => t.lang)
const websiteId = domain + '/#website'
const appId = domain + '/#editor'
const poster = domain + '/Resources/AvatarMaker.png'
const authors = ['', '', '', 'SkinSprite Studio', 'Dot Chibiko', 'MCSkins']
const files = []
const guideCss = 'studio/guide.css'
function metadata(key, guide, words, auto = false) {
  const t = texts[key]
  const suffix = guide ? 'guide/' : ''
  const url = domain + (guide ? t.url : auto ? '/' : editorPath(key)) + suffix
  const title = guide ? t.title + ' | MCCAG' : words.title
  const description = guide ? t.summary : t.description
  const alternates = entries.map(
    ([k, v]) =>
      `<link rel="alternate" hreflang="${k === 'zh' ? 'zh' : v.lang}" href="${domain + (guide ? v.url : editorPath(k)) + suffix}">`,
  )
  alternates.push(`<link rel="alternate" hreflang="x-default" href="${domain}/${suffix}">`)
  const image = {
    '@type': 'ImageObject',
    url: poster,
    width: 1200,
    height: 630,
    caption: 'MCCAG · ' + t.sample,
  }
  const page = {
    '@type': 'WebPage',
    '@id': url + '#page',
    url,
    name: title,
    inLanguage: t.lang,
    description,
    isPartOf: { '@id': websiteId },
    primaryImageOfPage: image,
    mainEntity: { '@id': guide ? url + '#guide' : appId },
  }
  const graph = [
    {
      '@type': 'WebSite',
      '@id': websiteId,
      url: domain + '/',
      name: 'MCCAG',
      alternateName: 'Minecraft Cute Avatar Generator',
      inLanguage: codes,
    },
    page,
  ]
  if (guide) {
    page.breadcrumb = { '@id': url + '#path' }
    graph.push(
      {
        '@type': 'BreadcrumbList',
        '@id': url + '#path',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MCCAG', item: domain + editorPath(key) },
          { '@type': 'ListItem', position: 2, name: t.label, item: url },
        ],
      },
      {
        '@type': 'TechArticle',
        '@id': url + '#guide',
        headline: t.title,
        description,
        inLanguage: t.lang,
        mainEntityOfPage: { '@id': page['@id'] },
        image: [poster, ...keys.map((k) => domain + '/Resources/Guide/' + k + '.webp')],
        author: { '@type': 'Organization', name: 'MCCAG', url: domain + '/' },
        about: { '@type': 'WebApplication', '@id': appId, name: 'MCCAG', url: domain + '/' },
      },
    )
  } else {
    graph.push({
      '@type': 'WebApplication',
      '@id': appId,
      name: 'MCCAG',
      alternateName: ['Minecraft Cute Avatar Generator', t.name],
      url: domain + '/',
      description,
      image: poster,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Browser',
      inLanguage: codes,
      softwareVersion: appVersion.slice(1),
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'CNY' },
      featureList: keys.map((k) => words.modelNames[k]),
      browserRequirements: 'JavaScript, HTML Canvas',
    })
  }
  return [
    `<title${guide ? '' : ' i18n="title"'}>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">',
    `<link rel="canonical" href="${url}">`,
    ...alternates,
    `<link rel="icon" type="image/png" sizes="112x112" href="/Resources/Logo.png">`,
    `<link rel="apple-touch-icon" href="/Resources/Logo.png">`,
    ...Object.entries({
      type: guide ? 'article' : 'website',
      site_name: 'MCCAG',
      url,
      title,
      description,
      locale: t.og,
      image: poster,
      'image:type': 'image/png',
      'image:width': '1200',
      'image:height': '630',
      'image:alt': image.caption,
    }).map(([k, v]) => `<meta property="og:${k}" content="${escape(v)}">`),
    ...entries
      .filter(([k]) => key !== k)
      .map(([, v]) => `<meta property="og:locale:alternate" content="${v.og}">`),
    ...Object.entries({
      card: 'summary_large_image',
      title,
      description,
      image: poster,
      'image:alt': image.caption,
    }).map(([k, v]) => `<meta name="twitter:${k}" content="${escape(v)}">`),
    `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': graph })}</script>`,
  ].join('\n    ')
}
function models(t, w) {
  return keys
    .map((k, i) => {
      const tag = i === 1 ? 'span' : 'a'
      const label = authors[i]
        ? w.inspired + (t.lang.startsWith('zh') ? '：' : ' · ') + authors[i]
        : w['model-' + k + '-inspiration']
      const desktop = `Resources/Previews/pc/${k}-card.webp`
      const mobile = `Resources/Previews/mobile/${k}-card.webp`
      return `        <div class="model-card">
          <button class="model" type="button" data-model="${k}" aria-busy="true" aria-pressed="${i === 0}">
            <picture class="thumb" aria-hidden="true"><source media="(max-width:980px)" srcset="${mobile}"><img width="750" height="321" decoding="async" src="${desktop}" alt=""></picture>
            <b>${escape(w.modelNames[k])}</b>
          </button>
          <${tag} class="inspiration"><span>${escape(label)}</span></${tag}>
        </div>`
    })
    .join('\n')
}
function editor(k, t, w, auto = false) {
  const params = {
    META: metadata(k, false, w, auto),
    LANG: t.lang,
    LOCALE: auto ? 'auto' : k,
    LOCALES: json(locales),
    NAME: escape(t.name),
    NOJS: escape(t.nojs),
    MODEL: escape(w.modelNames.minimal),
    CARDS: models(t, w),
    RETRY: escape(t.retry),
    URL: auto ? '/' : editorPath(k),
  }
  let page = home.replace(/@@([A-Z]+)@@/g, (_, name) => {
    if (!(name in params)) throw Error(name)
    return params[name]
  })
  page = page
    .replace(/(i18n="([^"]+)"[^>]*>)[^<]*/g, (all, start, word) =>
      Object.hasOwn(w, word) ? start + escape(w[word]) : all,
    )
    .replace(
      /i18n-placeholder="([^"]+)"/g,
      (all, word) => all + ` placeholder="${escape(w[word])}" aria-label="${escape(w[word])}"`,
    )
    .replace('<option value="' + k + '">', '<option value="' + k + '" selected>')
    .replace('aria-label="公告"', 'aria-label="' + escape(w.news) + '"')
    .replace('aria-label="切换日间与夜间模式"', 'aria-label="' + escape(w.themeSwitch) + '"')
    .replace('aria-label="Language"', 'aria-label="' + escape(w['language-alt']) + '"')
  if (page.includes('undefined') || page.includes('@@')) throw Error('Missing copy ' + k)
  return page
}
function guide(k, t, w) {
  const route = t.url + 'guide/'
  const langLinks = entries
    .map(
      ([code, d], i) =>
        `<a href="${d.url}guide/" hreflang="${d.lang}" lang="${d.lang}"${code === k ? ' aria-current="page"' : ''}>${['中文', 'English', '日本語', '한국어', 'Français', 'Deutsch'][i]}</a>`,
    )
    .join('\n')
  const cards = keys
    .map(
      (model, i) => `<li>
   <a href="${editorPath(k)}#model=${model}" class="model m${i}" id="${model}">
     <div class="scene"><img src="/Resources/Guide/${model}.webp" width="288" height="288" alt="${escape(w.modelNames[model] + ' · ' + t.name)}" decoding="async"${i > 2 ? ' loading="lazy"' : ''}></div>
     <div class="copy"><h3>${escape(w.modelNames[model])} <span aria-hidden="true">↗</span></h3><p>${escape(t.styles[i])}</p></div>
   </a></li>`,
    )
    .join('\n')
  return `<!doctype html>
<html lang="${t.lang}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/${guideCss}?v=${shortHash(guideCss)}">
    ${metadata(k, true, w)}
</head>
<body>
<header><div class="wrap"><a class="logo" href="${editorPath(k)}"><img src="/Resources/Logo.png" alt="" width="42" height="42"> MCCAG</a><a class="primary" href="${editorPath(k)}">${escape(t.start)} <span aria-hidden="true">↗</span></a></div></header>
<main class="wrap">
  <nav><a href="${editorPath(k)}">MCCAG</a> <span aria-hidden="true">/</span> <a aria-current="page" href="${route}">${escape(t.label)}</a></nav>
  <section class="hero">
    <div><h1>${escape(t.title)}</h1><p>${escape(t.intro)}</p></div>
    <div class="art" aria-hidden="true"><img src="/Resources/Guide/rig.webp" alt="" width="288" height="288"></div>
  </section>
  <section id="models"><h2>${escape(t.models)}</h2><ul class="choices">${cards}</ul></section>
  <section id="steps"><h2>${escape(t.steps)}</h2>
    <ol>${t.how.map(([a, b], index) => `<li><div><h3>${escape(a)}</h3><p>${escape(b)}</p>${!index ? '<div class="sources">' + ['mojang', 'website', 'upload'].map((s) => `<a href="${editorPath(k)}#source=${s}">${escape(w['tab-' + s])} ↗</a>`).join('') + '</div>' : ''}</div></li>`).join('\n')}</ol>
  </section>
  <section id="faq"><h2>${escape(t.faq)}</h2>
  ${t.questions.map(([a, b], i) => `<details id="${['skin', 'player', 'gif', 'share', 'which-model'][i]}"><summary>${escape(a)}</summary><p>${escape(b)}</p></details>`).join('\n')}
  </section>
  <a class="primary cta" href="${editorPath(k)}">${escape(t.back)} <span aria-hidden="true">→</span></a>
</main>
<footer class="wrap"><a href="${editorPath(k)}">MCCAG</a><nav>${langLinks}</nav></footer>
</body></html>\n`
}
for (const [i, [k, t]] of entries.entries()) {
  const words = languages[i][1]
  const pages = [
    [editorPath(k), editor(k, t, words)],
    [t.url + 'guide/', guide(k, t, words)],
  ]
  if (k === 'zh') {
    // Compile the console frame from the same DOM. It has no tracking scripts or indexing.
    const frame = editor(k, t, words, true)
      .replace(/<script(?! id="locales")[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<(?:link rel="(?:preconnect|canonical|alternate|modulepreload)"|meta name="robots")[^>]*>/gi, '')
      .replace('</head>', '<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><script type="module" src="studio/content-preview.js"></script></head>')
    put('content-preview.html', frame.replace(/^[ \t]+$/gm, ''))
  }
  if (k === 'zh') pages.unshift(['/', editor(k, t, words, true)])
  for (const [route, page] of pages) {
    const filename = route.slice(1) + 'index.html'
    if (/undefined|@@/.test(page)) throw Error('Missing copy in ' + filename)
    put(filename, page)
    files.push(route)
  }
}
put(
  'robots.txt',
  `User-agent: *
Allow: /
Sitemap: ${domain}/sitemap.xml
`,
)
put(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${files
  .map((p) => {
    const assets =
      p === '/guide/'
        ? keys.map((k) => '/Resources/Guide/' + k + '.webp')
        : p === '/'
          ? ['/Resources/AvatarMaker.png']
          : []
    return (
      '  <url><loc>' +
      domain +
      p +
      '</loc>' +
      assets.map((url) => '<image:image><image:loc>' + domain + url + '</image:loc></image:image>').join('') +
      '</url>'
    )
  })
  .join('\n')}
</urlset>
`,
)
const png = readFileSync(root + 'Resources/Logo.png')
const ico = Buffer.alloc(22)
ico.writeUInt16LE(1, 2)
ico.writeUInt16LE(1, 4)
ico[6] = png.readUInt32BE(16) % 256
ico[7] = png.readUInt32BE(20) % 256
ico.writeUInt16LE(1, 10)
ico.writeUInt16LE(32, 12)
ico.writeUInt32LE(png.length, 14)
ico.writeUInt32LE(22, 18)
put('favicon.ico', Buffer.concat([ico, png]))
console.log('Rendered', files.length, 'public pages, sitemap, robots and favicon')
