// Google Analytics 4 и Google Ads: загружаются ТОЛЬКО после «Принять» (23.12). Метрика подключена отдельно.
// Выбор хранится в localStorage; изменить — ссылка «Настройки cookie» в подвале.
(() => {
  const GA = 'G-3TSPMRLRNF', ADS = 'AW-18122602947', KEY = 'sg_consent';
  const live = /(^|\.)staffgo\.by$/.test(location.hostname);
  const read = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (_) {} };
  let loaded = false;

  function loadGoogle() {
    if (loaded || !live) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    const yes = { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' };
    window.gtag('consent', 'default', yes);
    window.gtag('js', new Date());
    window.gtag('config', GA);
    window.gtag('config', ADS);
    const s = document.createElement('script');
    s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA}`;
    document.head.append(s);
  }
  function dropGoogle() {
    window[`ga-disable-${GA}`] = true;
    const host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^(_ga|_gcl)/.test(n)).forEach((n) => {
      ['', `; domain=.${host}`].forEach((d) => { document.cookie = `${n}=; Max-Age=0; path=/${d}`; });
    });
    if (loaded) location.reload();
  }

  const css = document.createElement('style');
  css.textContent = `.ck{position:fixed;left:20px;bottom:20px;z-index:60;width:min(420px,calc(100vw - 40px));box-sizing:border-box;padding:20px;background:#fff;color:#202326;border:1px solid #dce1e5;border-radius:8px;box-shadow:0 18px 44px -16px rgba(0,0,0,.4);font:400 15px/1.5 Manrope,Arial,sans-serif}
.ck[hidden]{display:none}.ck p{margin:0;font-size:15px;line-height:1.5}.ck a{text-decoration:underline}
.ck div{display:flex;gap:10px;margin-top:16px}.ck button{flex:1;min-height:44px;padding:10px 14px;border:1px solid #202a33;border-radius:6px;background:#fff;color:#202a33;font:600 15px/1.2 Manrope,Arial,sans-serif;cursor:pointer}
.ck button[data-v=yes]{background:#202a33;color:#fff}.ck button:focus-visible,.ck-open:focus-visible{outline:3px solid #fdba74;outline-offset:2px}
.ck-open{padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}
@media(max-width:560px){.ck{left:12px;bottom:84px;width:calc(100vw - 24px);padding:16px}.sc-open .ck{display:none}}`;
  document.head.append(css);

  const box = document.createElement('section');
  box.className = 'ck'; box.hidden = true; box.setAttribute('aria-label', 'Настройки cookie');
  box.innerHTML = `<p>Сайт использует cookie. Статистику посещений собирает Яндекс Метрика. С вашего согласия подключим Google Analytics и Google Ads: данные о посещении будут переданы Google за пределы Беларуси. <a href="https://alcan.by/persodannye" target="_blank" rel="noopener noreferrer">Подробнее</a></p><div><button type="button" data-v="no">Отклонить</button><button type="button" data-v="yes">Принять</button></div>`;
  document.body.append(box);
  box.addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v;
    if (!v) return;
    save(v); box.hidden = true;
    if (v === 'yes') { window[`ga-disable-${GA}`] = false; loadGoogle(); } else dropGoogle();
  });
  document.querySelectorAll('[data-cookie-settings]').forEach((b) => b.addEventListener('click', () => { box.hidden = false; box.querySelector('button').focus(); }));

  const v = read();
  if (v === 'yes') loadGoogle(); else if (v !== 'no') box.hidden = false;
})();
