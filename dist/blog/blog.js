(() => {
  'use strict';

  const API_BASE = window.STAFFGO_BLOG_API || 'https://platform.alcan.by/api/public/staffgo';
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHtml = (value = '') => String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
  const formatDate = (value) => value ? new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value)) : '';
  const articleUrl = (slug) => `article.html?slug=${encodeURIComponent(slug)}`;

  async function request(path, params = {}) {
    const url = new URL(`${API_BASE}${path}`);
    Object.entries(params).forEach(([key, value]) => value !== undefined && value !== null && url.searchParams.set(key, value));
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    return response.json();
  }

  function mediaPicture(media, sizes = '100vw') {
    const picture = document.createElement('picture');
    const variants = Array.isArray(media?.variants) ? media.variants : [];
    ['avif', 'webp'].forEach((format) => {
      const srcset = variants.filter((item) => item.format === format).sort((a, b) => a.width - b.width).map((item) => `${item.url} ${item.width}w`).join(', ');
      if (!srcset) return;
      const source = document.createElement('source');
      source.type = `image/${format}`;
      source.srcset = srcset;
      source.sizes = sizes;
      picture.append(source);
    });
    const image = document.createElement('img');
    image.src = media?.url || '';
    image.alt = media?.alt || '';
    image.width = media?.width || 960;
    image.height = media?.height || 640;
    image.loading = 'lazy';
    image.decoding = 'async';
    picture.append(image);
    return picture;
  }

  function card(article) {
    const item = document.createElement('article');
    item.className = 'blog-card';
    const link = document.createElement('a');
    link.className = 'blog-card__link';
    link.href = articleUrl(article.slug);
    link.setAttribute('aria-label', `Открыть статью: ${article.title}`);
    if (article.coverImage?.url) {
      const media = document.createElement('div');
      media.className = 'blog-card__media';
      media.append(mediaPicture(article.coverImage, '(min-width: 900px) 25vw, 100vw'));
      link.append(media);
    }
    const body = document.createElement('div');
    body.className = 'blog-card__body';
    const meta = document.createElement('div');
    meta.className = 'blog-card__meta';
    meta.textContent = [article.category?.name, formatDate(article.publishedAt), article.readingTime ? `${article.readingTime} мин` : ''].filter(Boolean).join(' · ');
    const title = document.createElement('h3');
    title.textContent = article.title;
    const excerpt = document.createElement('p');
    excerpt.textContent = article.excerpt || 'Откройте статью, чтобы узнать подробности.';
    body.append(meta, title, excerpt);
    link.append(body);
    item.append(link);
    return item;
  }

  async function setupHomepage() {
    const section = $('[data-latest-news]');
    if (!section) return;
    const grid = $('[data-news-grid]', section);
    const state = $('[data-news-state]', section);
    try {
      const { data } = await request('/articles', { page: 1, limit: 4, sort: 'publishedAt', order: 'desc' });
      if (!data?.length) return;
      grid.replaceChildren(...data.map(card));
      state.hidden = true;
      section.hidden = false;
    } catch (_) {
      section.hidden = true;
    }
  }

  async function setupArchive() {
    const grid = $('[data-articles-grid]');
    if (!grid) return;
    const sentinel = $('[data-articles-sentinel]');
    const state = $('[data-articles-state]');
    let page = 1;
    let loading = false;
    let hasNextPage = true;

    const load = async () => {
      if (loading || !hasNextPage) return;
      loading = true;
      state.hidden = false;
      state.textContent = 'Загружаем статьи…';
      try {
        const { data, meta } = await request('/articles', { page, limit: 12, sort: 'publishedAt', order: 'desc' });
        if (!data?.length && page === 1) {
          state.hidden = Boolean(grid.querySelector('[data-slug]')); // готовые статьи уже на странице
          state.textContent = 'Пока нет опубликованных статей.';
        }
        else {
          // статичные карточки уже в HTML (tools/prerender_blog.py) — добавляем только новые, свежие наверх
          const ready = new Set([...grid.querySelectorAll('[data-slug]')].map((item) => item.dataset.slug));
          const fresh = data.filter((article) => !ready.has(article.slug)).map(card);
          if (page === 1) grid.prepend(...fresh);
          else grid.append(...fresh);
          state.hidden = true;
        }
        hasNextPage = Boolean(meta?.hasNextPage);
        page += 1;
        if (!hasNextPage) sentinel.hidden = true;
      } catch (_) {
        state.hidden = Boolean(grid.querySelector('[data-slug]'));
        state.textContent = 'Не удалось загрузить статьи. Попробуйте обновить страницу.';
        sentinel.hidden = true;
      } finally {
        loading = false;
      }
    };
    await load();
    if (!hasNextPage) return;
    if ('IntersectionObserver' in window) new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && load(), { rootMargin: '500px 0px' }).observe(sentinel);
    else load();
  }

  function appendInline(node, parent) {
    if (node.type === 'text') {
      let value = document.createTextNode(node.text || '');
      (node.marks || []).forEach((mark) => {
        let wrapper;
        if (mark.type === 'bold') wrapper = document.createElement('strong');
        else if (mark.type === 'italic') wrapper = document.createElement('em');
        else if (mark.type === 'underline') wrapper = document.createElement('u');
        else if (mark.type === 'strike') wrapper = document.createElement('s');
        else if (mark.type === 'code') wrapper = document.createElement('code');
        else if (mark.type === 'link') { wrapper = document.createElement('a'); wrapper.href = mark.attrs?.href || '#'; wrapper.target = mark.attrs?.target || '_self'; wrapper.rel = mark.attrs?.rel || 'noopener noreferrer'; }
        if (wrapper) { wrapper.append(value); value = wrapper; }
      });
      parent.append(value);
      return;
    }
    if (node.type === 'hardBreak') parent.append(document.createElement('br'));
  }

  function renderNodes(nodes, parent) {
    (nodes || []).forEach((node) => {
      let element;
      if (node.type === 'paragraph') element = document.createElement('p');
      else if (node.type === 'heading') { element = document.createElement(`h${Math.min(4, Math.max(2, Number(node.attrs?.level) || 2))}`); }
      else if (node.type === 'bulletList') element = document.createElement('ul');
      else if (node.type === 'orderedList') element = document.createElement('ol');
      else if (node.type === 'listItem') element = document.createElement('li');
      else if (node.type === 'blockquote') element = document.createElement('blockquote');
      else if (node.type === 'codeBlock') { element = document.createElement('pre'); const code = document.createElement('code'); code.textContent = (node.content || []).map((child) => child.text || '').join(''); element.append(code); parent.append(element); return; }
      else if (node.type === 'horizontalRule') { parent.append(document.createElement('hr')); return; }
      else if (node.type === 'image' && node.attrs?.url) { const figure = document.createElement('figure'); figure.append(mediaPicture(node.attrs, '(min-width: 900px) 760px, 100vw')); if (node.attrs.caption) { const caption = document.createElement('figcaption'); caption.textContent = node.attrs.caption; figure.append(caption); } parent.append(figure); return; }
      else if (node.type === 'text' || node.type === 'hardBreak') { appendInline(node, parent); return; }
      else return;
      renderNodes(node.content, element);
      parent.append(element);
    });
  }

  async function setupArticle() {
    const shell = $('[data-article]');
    if (!shell) return;
    const slug = new URLSearchParams(location.search).get('slug');
    const state = $('[data-article-state]');
    if (!slug) { state.textContent = 'Статья не найдена.'; return; }
    try {
      const page = await fetch(`${encodeURIComponent(slug)}/`, { method: 'HEAD' });
      if (page.ok) { location.replace(`${encodeURIComponent(slug)}/`); return; }
    } catch (_) { /* готовой страницы ещё нет — показываем из API */ }
    try {
      const article = await request(`/articles/${encodeURIComponent(slug)}`);
      if (article.redirectTo) { location.replace(articleUrl(article.redirectTo)); return; }
      document.title = article.seo?.title || `${article.title} — StaffGo`;
      const description = document.querySelector('meta[name="description"]');
      if (description && article.seo?.description) description.content = article.seo.description;
      $('[data-article-category]').textContent = article.category?.name || 'StaffGo';
      $('[data-article-date]').textContent = [formatDate(article.publishedAt), article.readingTime ? `${article.readingTime} мин чтения` : ''].filter(Boolean).join(' · ');
      $('[data-article-title]').textContent = article.title;
      const excerpt = $('[data-article-excerpt]');
      excerpt.textContent = article.excerpt || '';
      excerpt.hidden = !article.excerpt;
      const cover = $('[data-article-cover]');
      if (article.coverImage?.url) cover.append(mediaPicture(article.coverImage, '(min-width: 900px) 1080px, 100vw'));
      else cover.remove();
      renderNodes(article.content?.content, $('[data-article-content]'));
      state.remove();
      shell.hidden = false;
    } catch (_) {
      state.textContent = 'Не удалось открыть статью. Возможно, она больше не опубликована.';
    }
  }

  document.addEventListener('DOMContentLoaded', () => { setupHomepage(); setupArchive(); setupArticle(); });
})();
