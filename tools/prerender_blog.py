#!/usr/bin/env python3
"""Готовые страницы статей: dist/blog/<slug>/index.html, список, блок на главной, sitemap.

Источник — JSON {"articles":[...]}, его готовит редакция StaffGo BY (публикует только одобренные статьи):
  python3 tools/prerender_blog.py --json articles.json
Всё перегенерируется целиком: чего нет в JSON, того не будет на сайте (пустой список: только с --allow-empty).
"""
import argparse, html, json, re, shutil
from pathlib import Path

SITE = 'https://staffgo.by'
DIST = Path(__file__).resolve().parent.parent / 'dist'
PER_PAGE = 10   # статей на странице списка
MARK = ('<!--blog-static-->', '<!--/blog-static-->')
PAGER = ('<!--blog-pager-->', '<!--/blog-pager-->')
SLUG = re.compile(r'^[a-z0-9][a-z0-9-]{0,120}$')
e = lambda v: html.escape(str(v or ''), quote=True)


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
    title = seo.get('title') or f'{a["title"]} | StaffGo'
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
    s = s.replace('content="noindex,follow"', 'content="index,follow"', 1)
    s = s.replace('</head>', head + '</head>', 1)
    s = re.sub(r'<p class="blog-state" data-article-state>.*?</article>', lambda _: body, s, count=1, flags=re.S)
    # страница на уровень глубже article.html
    s = re.sub(r'(href|src)="\.\./', r'\1="../../', s)
    s = re.sub(r'(href|src)="(?!https?:|/|#|\.\./|mailto:|tel:)([^"]+)"', r'\1="../\2"', s)
    return s.replace('href="../"', 'href="../../"')


def card(a, base):
    cover = a.get('coverImage') or {}
    media = f'<div class="blog-card__media">{img(cover, "(min-width: 900px) 25vw, 100vw")}</div>' if cover.get('url') else ''
    meta = ' · '.join(x for x in [(a.get('category') or {}).get('name'), date(a.get('publishedAt')),
                                  f'{a["readingTime"]} мин' if a.get('readingTime') else ''] if x)
    return (f'<article class="blog-card" data-slug="{a["slug"]}"><a class="blog-card__link" href="{base}{a["slug"]}/">{media}'
            f'<div class="blog-card__body"><div class="blog-card__meta">{e(meta)}</div><h3>{e(a["title"])}</h3>'
            f'<p>{e(a.get("excerpt") or "Откройте статью, чтобы узнать подробности.")}</p></div></a></article>')


def put(path, block, mark=MARK):
    s = path.read_text()
    assert s.count(mark[0]) == 1, f'нет маркера {mark[0]} в {path}'
    path.write_text(re.sub(re.escape(mark[0]) + '.*?' + re.escape(mark[1]), lambda _: mark[0] + block + mark[1], s, flags=re.S))


def pager(n, total):
    if total < 2:
        return ''
    to = lambda i: './' if i == 1 else f'page/{i}/'
    out = [f'<a href="{to(n - 1)}" rel="prev">Назад</a>'] if n > 1 else []
    out += [f'<span aria-current="page">{i}</span>' if i == n else f'<a href="{to(i)}" aria-label="Страница {i}">{i}</a>' for i in range(1, total + 1)]
    out += [f'<a href="{to(n + 1)}" rel="next">Вперёд</a>'] if n < total else []
    return '<nav class="blog-pager" aria-label="Страницы списка статей">' + ''.join(out) + '</nav>'


def lists(blog, arts):
    """/blog/ и /blog/page/N/ готовыми страницами, без скриптов."""
    total = max(1, -(-len(arts) // PER_PAGE))
    first = blog / 'index.html'
    for n in range(total, 0, -1):
        put(first, ''.join(card(a, '') for a in arts[(n - 1) * PER_PAGE:n * PER_PAGE]))
        put(first, pager(n, total), PAGER)
        if n == 1:
            break
        s = first.read_text().replace('<title>Статьи StaffGo |', f'<title>Статьи StaffGo, страница {n} |', 1)
        s = s.replace(f'href="{SITE}/blog/"', f'href="{SITE}/blog/page/{n}/"', 1)
        s = re.sub(r'(<meta name="description" content="[^"]*)"', rf'\1 Страница {n}."', s, count=1)
        s = re.sub(r'(href|src)="(?!https?:|/|#|mailto:|tel:)(?:\./)?([^"]*)"', r'\1="../../\2"', s)
        d = blog / 'page' / str(n)
        d.mkdir(parents=True)
        (d / 'index.html').write_text(s)
        (blog / 'page/.prerendered').write_text('')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--json', required=True)
    ap.add_argument('--allow-empty', action='store_true')
    args = ap.parse_args()
    arts = json.load(open(args.json))['articles']
    arts = [a for a in arts if SLUG.match(a.get('slug') or '') and a.get('title') and not a.get('redirectTo')]
    blog = DIST / 'blog'
    tpl = (blog / 'article.html').read_text()
    keep = {a['slug'] for a in arts}
    assert 'page' not in keep, 'адрес page занят страницами списка'
    if not arts and not args.allow_empty and any(blog.glob('*/.prerendered')):
        raise SystemExit('в JSON 0 статей, а страницы есть — ничего не меняю (--allow-empty, если так и надо)')
    for d in blog.iterdir():
        if d.is_dir() and (d / '.prerendered').exists() and d.name not in keep:
            shutil.rmtree(d)
    for a in arts:
        d = blog / a['slug']
        d.mkdir(exist_ok=True)
        (d / 'index.html').write_text(page(tpl, a))
        (d / '.prerendered').write_text('')
    # готовые карточки — для роботов без JS
    lists(blog, arts)
    home = ''.join(card(a, 'blog/') for a in arts[:3])
    put(DIST / 'index.html', f'<section class="section" id="articles"><div class="wrap"><span class="eyebrow">Статьи</span>'
        f'<h2>Полезное о найме и работе</h2><div class="blog-grid">{home}</div>'
        f'<p class="blog-all"><a href="blog/">Все статьи →</a></p></div></section>' if arts else '')
    # sitemap: блок статей между маркерами
    urls = ''.join(f'<url><loc>{SITE}/blog/{a["slug"]}/</loc>'
                   + (f'<lastmod>{(a.get("updatedAt") or a.get("publishedAt"))[:10]}</lastmod>' if (a.get("updatedAt") or a.get("publishedAt")) else '')
                   + '</url>' for a in arts)
    put(DIST / 'sitemap.xml', urls)
    print(f'prerendered {len(arts)} articles')


if __name__ == '__main__':
    main()
