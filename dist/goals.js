// Цели Метрики на ключевые действия (20.12): кабинет, «Заказать звонок», отправка заявки на звонок.
// Телефон, почту и мессенджеры Метрика считает сама (автоцели).
(() => {
  const goal = (g) => { if (window.ym) try { window.ym(114877620, 'reachGoal', g); } catch (_) {} };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="https://platform.alcan.by/?"]');
    if (a) goal('cabinet_click');
    if (e.target.closest('[data-open-callback]')) goal('callback_open');
  }, true);
  document.addEventListener('submit', (e) => { if (e.target.closest('[data-callback-form]')) goal('callback_submit'); }, true);
})();
