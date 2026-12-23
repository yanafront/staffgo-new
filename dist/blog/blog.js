// Статьи — готовые страницы /blog/<slug>/ (tools/prerender_blog.py), внешних запросов нет.
(() => {
  'use strict';
  // старые ссылки article.html?slug=… ведут на готовую страницу
  const slot = document.querySelector('[data-article-state]');
  if (slot) {
    const slug = new URLSearchParams(location.search).get('slug') || '';
    if (/^[a-z0-9][a-z0-9-]{0,120}$/.test(slug)) location.replace(`${slug}/`);
    else slot.textContent = 'Статья не найдена.';
  }
})();
