// Чат «ИИ Мила» на staffgo.by (Сергей, 20.12): плавающая кнопка, подсказки, ответы по фактам сайта; переписку видит команда.
(() => {
  const API = 'https://mila.staffgo.by/api/sitechat';
  const AVA = 'assets/mila-avatar.webp';
  const T = {
    open: 'Вопрос? Спросите Милу', title: 'ИИ Мила · StaffGo', sub: 'Цифровой помощник рекрутера · команда видит чат',
    hello: 'Здравствуйте! Я Мила, цифровой помощник рекрутера StaffGo. Вам нужны сотрудники или вы ищете работу?',
    chips: ['Нужны люди', 'Ищу работу', 'Сколько стоит?', 'Демо-тур'],
    note: 'Вы общаетесь с ИИ. Переписку видит команда StaffGo.',
    ph: 'Напишите сообщение…', send: 'Отправить', close: 'Закрыть', contact: 'Телефон или email', save: 'Отправить',
    consent: 'Отправляя контакт, вы соглашаетесь с <a href="https://alcan.by/persodannye" target="_blank" rel="noopener">обработкой персональных данных</a>.',
    back: '← Назад к вариантам', thanks: 'Спасибо! Команда StaffGo свяжется с вами.', err: 'Не отправилось — попробуйте ещё раз.'
  };
  let sid = '';
  try { sid = localStorage.getItem('sgby_chat_sid') || ''; } catch (_) {}
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(sid)) {
    sid = 'w' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { localStorage.setItem('sgby_chat_sid', sid); } catch (_) {}
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'sc-fab';
  fab.innerHTML = `<img src="${AVA}" alt="" width="34" height="34"><span>${esc(T.open)}</span>`;
  const box = document.createElement('div');
  box.className = 'sc-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T.title); box.hidden = true;
  box.innerHTML = `<div class="sc-head"><img class="sc-ava" src="${AVA}" alt="" width="36" height="36"><div><b>${esc(T.title)}</b><small>${esc(T.sub)}</small></div>` +
    `<button type="button" class="sc-x" aria-label="${esc(T.close)}">×</button></div><div class="sc-log" aria-live="polite"></div>` +
    `<form class="sc-form"><input name="t" maxlength="500" autocomplete="off" placeholder="${esc(T.ph)}" aria-label="${esc(T.ph)}"><button type="submit">${esc(T.send)}</button></form>`;
  document.body.append(fab, box);
  const log = box.querySelector('.sc-log'), form = box.querySelector('.sc-form'), input = form.querySelector('input');
  let started = false, busy = false, askedContact = false;

  const add = (role, html) => { const d = document.createElement('div'); d.className = 'sc-m ' + role; d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  const chips = (list) => {
    const d = add('chips', list.map((c, i) => `<button type="button" data-i="${i}">${esc(c)}</button>`).join(''));
    d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; d.remove(); send(list[+b.dataset.i]); });
  };
  const start = () => { if (started) return; started = true; add('ai', esc(T.hello)); add('note', esc(T.note)); chips(T.chips); };
  const post = (body) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sid, page: location.pathname, ...body }) }).then((r) => r.json());
  // действия: #demo — форма демо-тура, #callback — «Заказать звонок», остальное — обычные ссылки
  const action = (a) => {
    const el = add('act', `<a href="${esc(a.href)}"${a.href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(a.label)} →</a>`);
    const sel = { '#demo': '[data-open-demo]', '#callback': '[data-open-callback]' }[a.href];
    if (sel) el.querySelector('a').addEventListener('click', (e) => { e.preventDefault(); close(); document.querySelector(sel)?.click(); });
  };
  // «Назад»: если ошиблись кнопкой — снова показать стартовые варианты
  const back = () => {
    const d = add('chips back', `<button type="button">${esc(T.back)}</button>`);
    d.querySelector('button').addEventListener('click', () => { d.remove(); log.querySelectorAll('.sc-m.chips').forEach((x) => x.remove()); chips(T.chips); });
  };
  function send(text) {
    text = (text || '').trim(); if (!text || busy) return;
    log.querySelectorAll('.sc-m.back').forEach((x) => x.remove());
    busy = true; add('me', esc(text)); const wait = add('ai typing', '<span></span><span></span><span></span>');
    post({ text }).then((j) => {
      wait.remove(); busy = false;
      if (!j || j.ok === false) { add('note', esc((j && j.message) || T.err)); return; }
      add('ai', esc(j.answer));
      (j.actions || []).forEach(action);
      if (j.ask_contact && !askedContact) contactForm();
      back();
    }).catch(() => { wait.remove(); busy = false; add('note', esc(T.err)); });
  }
  function contactForm() {
    askedContact = true;
    const d = add('ai cf', `<form><input name="c" maxlength="120" autocomplete="tel" placeholder="${esc(T.contact)}" aria-label="${esc(T.contact)}"><button type="submit">${esc(T.save)}</button></form><small>${T.consent}</small>`);
    d.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault(); const v = d.querySelector('input').value.trim(); if (v.length < 5) return;
      post({ contact: v }).then((j) => {
        if (j && j.ok) d.innerHTML = '✓ ' + esc(T.thanks); else add('note', esc((j && j.message) || T.err));
      }).catch(() => add('note', esc(T.err)));
    });
  }
  function open() { document.documentElement.classList.add('sc-open'); box.hidden = false; fab.hidden = true; start(); setTimeout(() => input.focus(), 30); if (window.ym) try { window.ym(114877620, 'reachGoal', 'mila_chat_open'); } catch (_) {} }
  function close() { document.documentElement.classList.remove('sc-open'); box.hidden = true; fab.hidden = false; }
  // колесо и свайп над чатом прокручивают только чат, не страницу
  box.addEventListener('wheel', (e) => { e.preventDefault(); log.scrollTop += e.deltaY; }, { passive: false });
  let ty = 0;
  box.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (!log.contains(e.target)) { e.preventDefault(); return; }
    const dy = ty - e.touches[0].clientY, top = log.scrollTop <= 0, end = log.scrollTop + log.clientHeight >= log.scrollHeight - 1;
    if ((dy < 0 && top) || (dy > 0 && end)) e.preventDefault();
  }, { passive: false });
  fab.addEventListener('click', open);
  box.querySelector('.sc-x').addEventListener('click', () => { close(); fab.focus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) { close(); fab.focus(); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; send(v); });
  document.querySelectorAll('[data-open-chat]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); open(); }));
})();
