// Заявка на демо-тур Милы → API Милы (лиды: таблица в админке + письмо и Telegram владельцу)
(() => {
  const API = 'https://mila.staffgo.by/api/leads/demo';
  const modal = document.querySelector('[data-demo-modal]');
  const form = document.querySelector('[data-demo-form]');
  if (!modal || !form) return;
  const status = form.querySelector('[data-demo-status]');
  const submit = form.querySelector('.callback-submit');
  let openedAt = 0;

  const setStatus = (msg, type = '') => {
    status.hidden = !msg;
    status.textContent = msg;
    status.className = `callback-status${type ? ` is-${type}` : ''}`;
  };
  const utm = () => {
    const p = new URLSearchParams(location.search), o = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid', 'gclid', 'fbclid'].forEach((k) => { if (p.get(k)) o[k] = p.get(k).slice(0, 100); });
    if (Object.keys(o).length) return o;
    try { return JSON.parse(sessionStorage.getItem('sg_ad')) || {}; } catch (_) { return {}; }
  };

  document.querySelectorAll('[data-open-demo]').forEach((b) => b.addEventListener('click', () => {
    modal.classList.remove('is-success');
    form.reset();
    submit.disabled = false;
    setStatus('');
    openedAt = Date.now();
    modal.showModal();
    form.elements.company.focus();
  }));
  modal.querySelector('[data-close-demo]').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });

  const phone = form.elements.phone;
  phone.addEventListener('input', () => {
    const d = phone.value.replace(/\D/g, '');
    phone.setCustomValidity(d.length >= 9 && d.length <= 15 ? '' : 'Укажите телефон, например +375291234567');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    phone.dispatchEvent(new Event('input'));
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    const payload = {
      company: String(f.get('company') || '').trim(),
      name: String(f.get('name') || '').trim(),
      phone: String(f.get('phone') || '').trim(),
      email: String(f.get('email') || '').trim(),
      consent: f.get('consent') === 'on',
      website: String(f.get('website') || ''),
      elapsed_ms: Date.now() - openedAt,
      page: location.pathname,
      referrer: document.referrer.slice(0, 300),
      utm: utm()
    };
    submit.disabled = true;
    setStatus('Отправляем…');
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(r.status === 429 ? 'Слишком много заявок. Попробуйте через минуту.' : (j.message || ''));
      modal.classList.add('is-success');
      setStatus('');
      if (window.ym) try { window.ym(114877620, 'reachGoal', 'demo_tour_lead'); } catch (_) {}
    } catch (err) {
      setStatus(err.message || 'Не удалось отправить заявку. Попробуйте позже или позвоните +375 (29) 20-555-02.', 'error');
      submit.disabled = false;
    }
  });
})();
