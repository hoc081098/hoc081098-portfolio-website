import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { get as httpGet } from 'node:http'
import { before, test } from 'node:test'
import { load } from 'cheerio'

const base = new URL(process.env.SEO_TEST_BASE_URL ?? 'http://localhost:3000')
const canonicalOrigin = new URL(
  process.env.SEO_EXPECTED_SITE_URL ?? 'https://portfolio.hoc081098.dev',
).origin
const publicAlias = 'hoc081098-portfolio-website.vercel.app'
const previewAccessUrl = process.env.SEO_TEST_PREVIEW_ACCESS_URL
const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
const staticPaths = [
  '/',
  '/about',
  '/articles',
  '/projects',
  '/uses',
  '/series',
]
const noindexPaths = ['/speaking', '/thank-you']

let articles
let sitemap
const pages = new Map()
let cookie = ''

function canonical(path) {
  return new URL(path, canonicalOrigin).href
}

async function request(path, headers = {}) {
  return fetch(new URL(path, base), {
    redirect: 'manual',
    headers: {
      ...(cookie && { cookie }),
      ...headers,
    },
  })
}

function requestWithHost(path, host) {
  // Fetch manages the Host header itself, so use HTTP directly to simulate an alias locally.
  return new Promise((resolve, reject) => {
    httpGet(new URL(path, base), { headers: { host } }, (response) => {
      response.resume()
      resolve({
        status: response.statusCode,
        headers: new Headers(response.headers),
      })
    }).on('error', reject)
  })
}

async function getPage(path) {
  const response = await request(path)
  assert.equal(response.status, 200, path)
  assert.match(response.headers.get('content-type') ?? '', /text\/html/, path)
  const $ = load(await response.text())
  return { $, response }
}

function robotTokens($) {
  return ($('head meta[name="robots"]').attr('content') ?? '')
    .toLowerCase()
    .split(',')
    .map((token) => token.trim())
}

function assertFeedAlternate($, path) {
  const links = $('head link[rel="alternate"][type="application/rss+xml"]')
  assert.equal(links.length, 1, path)
  assert.equal(links.attr('href'), canonical('/feed.xml'), path)
}

function articleLinks($) {
  return new Set(
    $('main a[href^="/articles/"]')
      .map((_, element) => $(element).attr('href'))
      .get(),
  )
}

async function inBatches(items, action) {
  for (let index = 0; index < items.length; index += 6) {
    await Promise.all(items.slice(index, index + 6).map(action))
  }
}

before(async () => {
  if (previewAccessUrl) {
    const accessUrl = new URL(previewAccessUrl)
    assert.equal(accessUrl.origin, base.origin)
    const response = await fetch(accessUrl, { redirect: 'manual' })
    cookie = response.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ')
    assert.ok(cookie, 'Expected a preview authentication cookie')
  }

  const directory = new URL('../src/app/articles/', import.meta.url)
  const entries = await readdir(directory, { withFileTypes: true })
  articles = new Map()
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const source = await readFile(
      new URL(`${entry.name}/page.mdx`, directory),
      'utf8',
    ).catch((error) => {
      if (error.code === 'ENOENT') return null
      throw error
    })
    if (!source) continue
    const updatedAt = source.match(/lastUpdatedAt: '([^']+)'/)?.[1]
    assert.ok(updatedAt, entry.name)
    articles.set(`/articles/${entry.name}`, new Date(updatedAt).toISOString())
  }

  const response = await request('/sitemap.xml')
  assert.equal(response.status, 200)
  const $ = load(await response.text(), { xml: true })
  assert.equal(
    $('urlset').attr('xmlns'),
    'http://www.sitemaps.org/schemas/sitemap/0.9',
  )
  sitemap = new Map()
  $('urlset > url').each((_, element) => {
    const loc = $(element).find('loc').text()
    const url = new URL(loc)
    assert.equal(loc, canonical(url.pathname), loc)
    assert.ok(!sitemap.has(url.pathname), `Duplicate sitemap URL: ${loc}`)
    const lastmod = $(element).find('lastmod').text()
    assert.equal(new Date(lastmod).toISOString(), lastmod, loc)
    sitemap.set(url.pathname, lastmod)
  })
})

test('sitemap covers exactly the indexable pages and uses canonical URL and RSS metadata', async () => {
  const { $: seriesIndex } = await getPage('/series')
  const seriesPaths = seriesIndex('main a[href^="/series/"]')
    .map((_, element) => seriesIndex(element).attr('href'))
    .get()
  assert.deepEqual(
    new Set(sitemap.keys()),
    new Set([...staticPaths, ...articles.keys(), ...seriesPaths]),
  )

  await inBatches([...sitemap.keys()], async (path) => {
    const page = await getPage(path)
    pages.set(path, page)
    const { $, response } = page
    const links = $('head link[rel="canonical"]')
    assert.equal(links.length, 1, path)
    assert.equal(new URL(links.attr('href')).href, canonical(path), path)
    assertFeedAlternate($, path)
    assert.ok(!robotTokens($).includes('noindex'), path)
    // Deployment Protection may attach its own noindex header to preview responses.
    if (!previewAccessUrl) {
      assert.doesNotMatch(
        response.headers.get('x-robots-tag') ?? '',
        /noindex/i,
        path,
      )
    }
    assert.ok($('head title').text().trim(), path)
    assert.ok($('head meta[name="description"]').attr('content')?.trim(), path)
    assert.equal($('main h1').length, 1, path)
    if (articles.has(path)) {
      assert.ok($('main article [data-mdx-content]').text().trim(), path)
    }
  })
  assert.deepEqual(
    articleLinks(pages.get('/articles').$),
    new Set(articles.keys()),
  )
})

test('sitemap lastmod follows actual content dates', async () => {
  for (const [path, lastmod] of articles)
    assert.equal(sitemap.get(path), lastmod, path)

  // Audited content changes establish a lower bound for the static pages.
  const minimumDates = {
    '/': '2026-08-11T09:42:10.000Z',
    '/about': '2026-08-12T15:43:18.000Z',
    '/projects': '2026-08-09T18:26:42.000Z',
    '/uses': '2026-07-26T19:02:43.000Z',
  }
  for (const [path, date] of Object.entries(minimumDates)) {
    assert.ok(sitemap.get(path) >= date, path)
  }
  assert.ok(sitemap.get('/articles') >= [...articles.values()].sort().at(-1))

  const { $: home } = pages.get('/') ?? (await getPage('/'))
  const recentArticles = home('main article h2 a[href^="/articles/"]')
    .map((_, link) => home(link).attr('href'))
    .get()
  for (const link of recentArticles) {
    assert.ok(sitemap.get('/') >= articles.get(link), link)
  }
  const seriesPaths = [...sitemap.keys()].filter((path) =>
    path.startsWith('/series/'),
  )
  const seriesDates = seriesPaths.map((path) => sitemap.get(path))
  assert.equal(sitemap.get('/series'), seriesDates.sort().at(-1))
  for (const path of seriesPaths) {
    const { $ } = pages.get(path) ?? (await getPage(path))
    for (const link of articleLinks($))
      assert.ok(sitemap.get(path) >= articles.get(link), link)
  }
})

test('tag listings and placeholder pages are noindex and remain usable', async () => {
  const tags = new Set()
  for (const path of articles.keys()) {
    const { $ } = pages.get(path) ?? (await getPage(path))
    $('a[href^="/tags/"]').each((_, link) => tags.add($(link).attr('href')))
  }
  assert.ok(tags.size > 0)
  await inBatches([...tags, ...noindexPaths], async (path) => {
    assert.ok(!sitemap.has(path), path)
    const { $ } = await getPage(path)
    assert.ok(robotTokens($).includes('noindex'), path)
    assert.ok(!robotTokens($).includes('nofollow'), path)
    assertFeedAlternate($, path)
    assert.equal($('main h1').length, 1, path)
    if (tags.has(path)) {
      const links = articleLinks($)
      assert.ok(links.size > 0, path)
      for (const link of links) assert.ok(articles.has(link), link)
    }
  })
})

test('unknown routes are 404 and existing redirects remain permanent', async () => {
  for (const path of [
    '/does-not-exist-seo-test',
    '/articles/does-not-exist-seo-test',
    '/tags/does-not-exist-seo-test',
    '/series/does-not-exist-seo-test',
  ]) {
    const response = await request(path)
    assert.equal(response.status, 404, path)
  }

  for (const [from, to] of [
    [
      '/series/from-kotlin-to-dotnet-backend',
      '/series/from-domain-to-production',
    ],
    [
      '/articles/from-kotlin-to-dotnet-backend-01-entities',
      '/articles/ddd-entity-value-object-aggregate-root',
    ],
    ['/articles/', '/articles'],
  ]) {
    const response = await request(`${from}?source=seo-test`)
    assert.equal(response.status, 308, from)
    assert.equal(new URL(response.headers.get('location'), base).pathname, to)
    assert.equal(
      new URL(response.headers.get('location'), base).search,
      '?source=seo-test',
    )
  }
})

test(
  'production alias redirects preserve path and query while preview hosts are unaffected',
  {
    skip: !local && !process.env.SEO_TEST_ALIAS_ORIGIN,
  },
  async () => {
    const query = '?utm_source=seo-test&value=one%20two&value=three'
    for (const path of [
      '/',
      '/articles/clean-architecture-performance-complexity-tradeoffs',
      '/feed.xml',
    ]) {
      const response = local
        ? await requestWithHost(`${path}${query}`, publicAlias)
        : await fetch(
            new URL(`${path}${query}`, process.env.SEO_TEST_ALIAS_ORIGIN),
            { redirect: 'manual' },
          )
      assert.equal(response.status, 308, path)
      const location = new URL(response.headers.get('location'))
      assert.equal(location.origin, canonicalOrigin)
      assert.equal(location.pathname, path)
      assert.equal(location.search, query)
    }
    if (local) {
      for (const host of [
        'portfolio.hoc081098.dev',
        'hoc081098-portfolio-website-git-preview-hoc081098s-projects.vercel.app',
      ]) {
        const response = await requestWithHost('/articles', host)
        assert.equal(response.status, 200, host)
      }
    }
  },
)

test('robots and RSS use the canonical host and RSS contains all article bodies', async () => {
  const robots = await request('/robots.txt')
  assert.equal(robots.status, 200)
  const directives = await robots.text()
  assert.match(directives, /Allow:\s*\//i)
  assert.ok(directives.includes(`Sitemap: ${canonical('/sitemap.xml')}`))
  const response = await request('/feed.xml')
  assert.equal(response.status, 200)
  const $ = load(await response.text(), { xml: true })
  const items = $('channel > item')
  assert.equal(items.length, articles.size)
  const links = items.map((_, item) => $(item).children('link').text()).get()
  assert.deepEqual(new Set(links), new Set([...articles.keys()].map(canonical)))
  items.each((_, item) => {
    const body = load($(item).find('content\\:encoded').text())
    assert.ok(body('body').text().trim())
    assert.equal(body('nav, details, aside').length, 0)
  })
})
