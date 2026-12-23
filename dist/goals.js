// Цели Метрики на ключевые действия (20.12): вход в кабинет, вакансии, «Заказать звонок», отправка заявки на звонок.
// Телефон, почту и мессенджеры Метрика считает сама (автоцели).
(() => {
  const goal = (g) => { if (window.ym) [114877620, 115353918].forEach((id) => { try { window.ym(id, 'reachGoal', g); } catch (_) {} }); if (window.gtag) window.gtag('event', g); };
  window.sgGoal = goal;

  // Рекламная метка живёт до конца визита и уходит вместе с человеком в кабинет (23.12).
  const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid', 'gclid', 'fbclid'];
  const q = new URLSearchParams(location.search), ad = {};
  KEYS.forEach((k) => { if (q.get(k)) ad[k] = q.get(k).slice(0, 200); });
  try { if (Object.keys(ad).length) sessionStorage.setItem('sg_ad', JSON.stringify(ad)); } catch (_) {}
  const tag = (e) => {
    const a = e.target.closest?.('a[href^="https://platform.alcan.by/"]');
    if (!a || a.dataset.adTagged || a.pathname.endsWith('.pdf')) return;
    let saved = ad;
    try { saved = JSON.parse(sessionStorage.getItem('sg_ad')) || ad; } catch (_) {}
    if (!Object.keys(saved).length) return;
    const u = new URL(a.href), place = u.searchParams.get('utm_medium');
    KEYS.forEach((k) => u.searchParams.delete(k));
    Object.entries(saved).forEach(([k, v]) => u.searchParams.set(k, v));
    if (place && !saved.utm_content) u.searchParams.set('utm_content', place);
    a.href = u.href; a.dataset.adTagged = '1';
  };
  ['pointerdown', 'click'].forEach((t) => document.addEventListener(t, tag, true));

  document.addEventListener('click', (e) => {
    if (e.target.closest('a[href^="https://platform.alcan.by/auth/login"]')) goal('cabinet_click');
    if (e.target.closest('a[href^="https://platform.alcan.by/?"]')) goal('jobs_click');
    if (e.target.closest('[data-open-callback]')) goal('callback_open');
  }, true);
  document.addEventListener('submit', (e) => { if (e.target.closest('[data-callback-form]')) goal('callback_submit'); }, true);
})();
