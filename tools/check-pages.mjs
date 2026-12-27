// Usage: node tools/check-pages.mjs [path-to-complete-deployment]
// Check the actual HTML that a crawler receives, with no script execution.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import locales from './discovery.mjs'

const root = resolve(process.argv[2] || fileURLToPath(new URL('../', import.meta.url)))
const origin = 'https://mccag.cn'
const read = (path) => readFileSync(resolve(root, path), 'utf8')
const absolute = (path) => new URL(path, origin).href
const sitemap = read('sitemap.xml')
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
const all = new Set(urls)
const groups = Object.values(locales)
assert.equal(all.size, 2 * groups.length + 1)
assert.equal(urls.length, all.size)
assert.match(
  read('robots.txt'),
  /^User-agent: \*\s+Allow: \/\s+Sitemap: https:\/\/mccag\.cn\/sitemap\.xml\s*$/,
)
assert.match(read('share-preview.html'), /noindex/i)
assert.match(read('404.html'), /noindex/i)
for (const url of all) {
  assert.ok(url.startsWith(origin + '/') && url.endsWith('/'), url)
  const file = new URL(url).pathname.slice(1) + 'index.html'
  const html = read(file)
  const guide = url.endsWith('/guide/')
  assert.equal((html.match(/<title\b/g) || []).length, 1, file)
  assert.equal((html.match(/<h1\b/g) || []).length, 1, file)
  assert.ok(html.includes('rel="canonical" href="' + url + '"'), file)
  assert.ok(html.includes('property="og:url" content="' + url + '"'), file)
  assert.match(html, /<meta name="description" content="[^"]{35,280}"/)
  assert.doesNotMatch(html, /noindex|undefined|@@[A-Z]+@@|id="help-link"/)
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph']
  assert.ok(
    graph.some((x) => x['@type'] === 'WebPage' && x.url === url),
    file,
  )
  assert.ok(
    graph.some((x) => x['@type'] === (guide ? 'TechArticle' : 'WebApplication')),
    file,
  )
  const hreflang = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
  assert.equal(hreflang.length, groups.length + 1, file)
  const alternates = new Map(hreflang.map(([, a, b]) => [a, b]))
  assert.equal(alternates.get('x-default'), absolute(guide ? '/guide/' : '/'))
  for (const { url: path, lang } of groups) {
    const locale = lang === 'zh-CN' ? 'zh' : lang
    const expected = absolute(guide ? path + 'guide/' : locale === 'zh' ? '/zh/' : path)
    assert.equal(alternates.get(locale), expected, file)
    assert.ok(all.has(expected))
  }
  if (guide) {
    assert.equal((html.match(/#model=/g) || []).length, 6)
    assert.equal((html.match(/<details /g) || []).length, 5)
    assert.ok(!html.includes('<script src='))
  } else {
    assert.equal((html.match(/data-model="/g) || []).length, 6)
    assert.ok(!html.includes('id="help-link"'))
    assert.ok(
      html.includes(
        'data-locale="' +
          (url === origin + '/' ? 'auto' : new URL(url).pathname.split('/')[1].replace(/^ja$/, 'jp')) +
          '"',
      ),
    )
  }
  for (const [, tag, attr] of html.matchAll(
    /<(a|link|img|source|script)\b[^>]*?\s(?:href|src|srcset)="([^"]+)"/g,
  )) {
    if (!attr || /^(?:mailto:|tel:|data:|#)/.test(attr)) continue
    const dest = new URL(attr, origin)
    if (dest.origin !== origin) continue
    if (dest.pathname.endsWith('/')) assert.ok(all.has(origin + dest.pathname), file + ' ' + attr)
    else assert.ok(existsSync(resolve(root, dest.pathname.slice(1))), tag + ' ' + file + ' ' + attr)
  }
}
console.log('Checked', all.size, 'static pages, canonical URLs, language links, schema, files and sitemap')
