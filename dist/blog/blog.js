// Статьи — готовые страницы /blog/<slug>/ (tools/prerender_blog.py), внешних запросов нет.
(() => {
  'use strict';
  const state = document.querySelector('[data-articles-state]');
  if (state) {
    const ready = Boolean(document.querySelector('[data-articles-grid] [data-slug]'));
    state.hidden = ready;
    if (!ready) state.textContent = 'Скоро здесь появятся первые статьи.';
  }
  // старые ссылки article.html?slug=… ведут на готовую страницу
  const slot = document.querySelector('[data-article-state]');
  if (slot) {
    const slug = new URLSearchParams(location.search).get('slug') || '';
    if (/^[a-z0-9][a-z0-9-]{0,120}$/.test(slug)) location.replace(`${slug}/`);
    else slot.textContent = 'Статья не найдена.';
  }
})();
