#!/usr/bin/env python3
"""Пререндер блога: статические страницы dist/blog/<slug>/index.html + sitemap.

Источник — тот же публичный API, что у blog.js. Запуск после публикации статей:
  python3 tools/prerender_blog.py            # из API
  python3 tools/prerender_blog.py --json f   # из файла {"articles":[...]} (тест)
Страницы и блок <!--blog-static--> в blog/index.html перегенерируются целиком.
"""
import argparse, html, json, re, shutil, urllib.request
from pathlib import Path

API = 'https://test.platform.alcan.by/api/public/staffgo'
SITE = 'https://staffgo.by'
DIST = Path(__file__).resolve().parent.parent / 'dist'
MARK = ('<!--blog-static-->', '<!--/blog-static-->')
SLUG = re.compile(r'^[a-z0-9][a-z0-9-]{0,120}$')
e = lambda v: html.escape(str(v or ''), quote=True)


def get(path, **q):
    url = API + path + ('?' + '&'.join(f'{k}={v}' for k, v in q.items()) if q else '')
    with urllib.request.urlopen(urllib.request.Request(url, headers={'Accept': 'application/json'}), timeout=20) as r:
        return json.load(r)


def fetch():
    out, page = [], 1
    while True:
        d = get('/articles', page=page, limit=50)
        out += [get('/articles/' + urllib.request.quote(a['slug'])) for a in d.get('data', [])]
        if not d.get('meta', {}).get('hasNextPage'):
            return out
        page += 1


def inline(n):
    if n.get('type') == 'hardBreak':
        return '<br>'
    s = e(n.get('text'))
    for m in n.get('marks') or []:
        t = m.get('type')
        if t == 'link':
            href = (m.get('attrs') or {}).get('href') or '#'
            href = href if re.match(r'^(https?:|mailto:|tel:|/|#)', href) else '#'
            s = f'<a href="{e(href)}" rel="noopener">{s}</a>'
        elif t in ('bold', 'italic', 'underline', 'strike', 'code'):
            tag = {'bold': 'strong', 'italic': 'em', 'underline': 'u', 'strike': 's', 'code': 'code'}[t]
            s = f'<{tag}>{s}</{tag}>'
    return s


def img(m, sizes):
    v = m.get('variants') or []
    src = ''.join(f'<source type="image/{f}" srcset="{e(", ".join(f"{x["url"]} {x["width"]}w" for x in sorted((x for x in v if x.get("format") == f), key=lambda x: x["width"])))}" sizes="{sizes}">'
                  for f in ('avif', 'webp') if any(x.get('format') == f for x in v))
    return (f'<picture>{src}<img src="{e(m.get("url"))}" alt="{e(m.get("alt"))}" width="{e(m.get("width") or 960)}" '
            f'height="{e(m.get("height") or 640)}" loading="lazy" decoding="async"></picture>')


TAGS = {'paragraph': 'p', 'bulletList': 'ul', 'orderedList': 'ol', 'listItem': 'li', 'blockquote': 'blockquote'}


def nodes(ns):
    out = []
    for n in ns or []:
        t = n.get('type')
        if t in ('text', 'hardBreak'):
            out.append(inline(n))
        elif t == 'heading':
            lv = min(4, max(2, int((n.get('attrs') or {}).get('level') or 2)))
            out.append(f'<h{lv}>{nodes(n.get("content"))}</h{lv}>')
        elif t in TAGS:
            out.append(f'<{TAGS[t]}>{nodes(n.get("content"))}</{TAGS[t]}>')
        elif t == 'codeBlock':
            out.append('<pre><code>' + e(''.join(c.get('text', '') for c in n.get('content') or [])) + '</code></pre>')
        elif t == 'horizontalRule':
            out.append('<hr>')
        elif t == 'image' and (n.get('attrs') or {}).get('url'):
            a = n['attrs']
            cap = f'<figcaption>{e(a["caption"])}</figcaption>' if a.get('caption') else ''
            out.append(f'<figure>{img(a, "(min-width: 900px) 760px, 100vw")}{cap}</figure>')
    return ''.join(out)


def date(v):
    m = re.match(r'(\d{4})-(\d\d)-(\d\d)', v or '')
    months = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
    return f'{int(m[3])} {months[int(m[2]) - 1]} {m[1]}' if m else ''


def page(tpl, a):
    url = f'{SITE}/blog/{a["slug"]}/'
    seo = a.get('seo') or {}
    title = seo.get('title') or f'{a["title"]} — StaffGo'
    desc = seo.get('description') or a.get('excerpt') or 'Статьи StaffGo о работе и поиске персонала в Беларуси.'
    cover = a.get('coverImage') or {}
    ld = {'@context': 'https://schema.org', '@type': 'Article', 'headline': a['title'], 'description': desc,
          'datePublished': a.get('publishedAt'), 'dateModified': a.get('updatedAt') or a.get('publishedAt'),
          'mainEntityOfPage': url, 'inLanguage': 'ru-BY',
          'publisher': {'@type': 'Organization', 'name': 'StaffGo', 'url': SITE + '/'}}
    if cover.get('url'):
        ld['image'] = cover['url']
    head = (f'<link rel="canonical" href="{url}"><meta property="og:type" content="article">'
            f'<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">'
            f'<meta property="og:url" content="{url}">' + (f'<meta property="og:image" content="{e(cover["url"])}">' if cover.get('url') else '') +
            '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>')
    meta = ' · '.join(x for x in [date(a.get('publishedAt')), f'{a["readingTime"]} мин чтения' if a.get('readingTime') else ''] if x)
    body = (f'<article class="article"><div class="article__meta"><span>{e((a.get("category") or {}).get("name") or "StaffGo")}</span>'
            f'<span>{e(meta)}</span></div><h1>{e(a["title"])}</h1>'
            + (f'<p class="article__excerpt">{e(a["excerpt"])}</p>' if a.get('excerpt') else '')
            + (f'<div class="article__cover">{img(cover, "(min-width: 900px) 1080px, 100vw")}</div>' if cover.get('url') else '')
            + f'<div class="article__content">{nodes((a.get("content") or {}).get("content"))}</div></article>')
    s = re.sub(r'<title>.*?</title>', f'<title>{e(title)}</title>', tpl, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(desc)}">', s, count=1)
    s = s.replace('</head>', head + '</head>', 1)
    s = re.sub(r'<p class="blog-state" data-article-state>.*?</article>', lambda _: body, s, count=1, flags=re.S)
    # страница на уровень глубже article.html
    s = re.sub(r'(href|src)="\.\./', r'\1="../../', s)
    s = re.sub(r'(href|src)="(?!https?:|/|#|\.\./|mailto:|tel:)([^"]+)"', r'\1="../\2"', s)
    return s.replace('href="../"', 'href="../../"')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--json')
    arts = json.load(open(ap.parse_args().json))['articles'] if ap.parse_args().json else fetch()
    arts = [a for a in arts if SLUG.match(a.get('slug') or '') and a.get('title') and not a.get('redirectTo')]
    blog = DIST / 'blog'
    tpl = (blog / 'article.html').read_text()
    keep = {a['slug'] for a in arts}
    for d in blog.iterdir():
        if d.is_dir() and (d / '.prerendered').exists() and d.name not in keep:
            shutil.rmtree(d)
    for a in arts:
        d = blog / a['slug']
        d.mkdir(exist_ok=True)
        (d / 'index.html').write_text(page(tpl, a))
        (d / '.prerendered').write_text('')
    # статичный список ссылок в архиве — для роботов без JS
    idx = (blog / 'index.html').read_text()
    links = ''.join(f'<li><a href="{a["slug"]}/">{e(a["title"])}</a></li>' for a in arts)
    block = f'{MARK[0]}<nav class="blog-static" aria-label="Все статьи"><ul>{links}</ul></nav>{MARK[1]}' if arts else f'{MARK[0]}{MARK[1]}'
    if MARK[0] in idx:
        idx = re.sub(re.escape(MARK[0]) + '.*?' + re.escape(MARK[1]), lambda _: block, idx, flags=re.S)
    else:
        idx = idx.replace('</main>', block + '</main>', 1)
    (blog / 'index.html').write_text(idx)
    # sitemap: блок статей между маркерами
    sm = (DIST / 'sitemap.xml').read_text()
    urls = ''.join(f'<url><loc>{SITE}/blog/{a["slug"]}/</loc>'
                   + (f'<lastmod>{(a.get("updatedAt") or a.get("publishedAt"))[:10]}</lastmod>' if (a.get("updatedAt") or a.get("publishedAt")) else '')
                   + '</url>' for a in arts)
    if MARK[0] in sm:
        sm = re.sub(re.escape(MARK[0]) + '.*?' + re.escape(MARK[1]), lambda _: MARK[0] + urls + MARK[1], sm, flags=re.S)
    else:
        sm = sm.replace('</urlset>', MARK[0] + urls + MARK[1] + '\n</urlset>', 1)
    (DIST / 'sitemap.xml').write_text(sm)
    print(f'prerendered {len(arts)} articles')


if __name__ == '__main__':
    main()
