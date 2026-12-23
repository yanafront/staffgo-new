// Счётчики загружаются ТОЛЬКО после согласия (23.12): статистика (Яндекс Метрика, Google Analytics) и реклама (Google Ads) отдельно.
// Google: вписать свои номера StaffGo в GA (G-…) и ADS (AW-…). Пока пусто — Google не загружается и в окне не упоминается.
// Выбор хранится в localStorage; изменить — кнопка «Настройки cookie» в подвале. Работает только на staffgo.by.
(() => {
  const YM = 115353918, GA = 'G-MFVW5J0JD8', ADS = '';
  // новый сервис = новый ключ: согласие спросим заново
  const KEY = `sg_consent${GA && '_ga'}${ADS && '_ads'}`;
  const live = /(^|\.)staffgo\.by$/.test(location.hostname);
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : null; } catch (_) { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} };
  const on = { stat: false, ads: false };
  const script = (src) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };

  function loadMetrika() {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    script(`https://mc.yandex.ru/metrika/tag.js?id=${YM}`);
    window.ym(YM, 'init', { webvisor: true, clickmap: true, referrer: document.referrer, url: location.href, accurateTrackBounce: true, trackLinks: true });
  }
  function loadGoogle(v) {
    v = { stat: v.stat && GA, ads: v.ads && ADS };
    if (!v.stat && !v.ads) return;
    const first = !window.gtag, ad = v.ads ? 'granted' : 'denied';
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', first ? 'default' : 'update', { ad_storage: ad, ad_user_data: ad, ad_personalization: ad, analytics_storage: v.stat ? 'granted' : 'denied' });
    if (first) window.gtag('js', new Date());
    if (v.stat && !on.stat) window.gtag('config', GA, v.ads ? {} : { allow_google_signals: false, allow_ad_personalization_signals: false });
    if (v.ads && !on.ads) window.gtag('config', ADS);
    if (first) script(`https://www.googletagmanager.com/gtag/js?id=${v.stat ? GA : ADS}`);
  }
  function clean(v) {
    const names = [!v.stat && '_ga|_ym', !v.ads && '_gcl'].filter(Boolean).join('|');
    if (!names) return;
    const re = new RegExp(`^(${names})`), host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => re.test(n)).forEach((n) => {
      ['', `; domain=.${host}`].forEach((d) => { document.cookie = `${n}=; Max-Age=0; path=/${d}`; });
    });
    try { Object.keys(localStorage).filter((n) => re.test(n)).forEach((n) => localStorage.removeItem(n)); } catch (_) {}
  }
  function apply(v) {
    if (!live) return;
    if ((on.stat && !v.stat) || (on.ads && !v.ads)) {
      // уже загруженный счётчик выключается только перезагрузкой; cookie чистим и после неё
      clean(v); location.reload(); return;
    }
    clean(v);
    if (v.stat && !on.stat) loadMetrika();
    if ((v.stat && !on.stat) || (v.ads && !on.ads)) loadGoogle(v);
    on.stat = !!v.stat; on.ads = !!v.ads;
  }

  const css = document.createElement('style');
  css.textContent = `.ck{position:fixed;left:20px;bottom:20px;z-index:60;width:min(420px,calc(100vw - 40px));max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;padding:20px;background:#fff;color:#202326;border:1px solid #dce1e5;border-radius:8px;box-shadow:0 18px 44px -16px rgba(0,0,0,.4);font:400 15px/1.5 Manrope,Arial,sans-serif}
.ck[hidden],.ck [hidden]{display:none!important}.ck p{margin:0;font-size:15px;line-height:1.5}.ck a{text-decoration:underline}
.ck-row{display:flex;gap:10px;margin-top:16px}.ck-row button{flex:1;min-height:44px;padding:10px 14px;border:1px solid #202a33;border-radius:6px;background:#fff;color:#202a33;font:600 15px/1.2 Manrope,Arial,sans-serif;cursor:pointer}
.ck-row button.ck-main{background:#202a33;color:#fff}.ck button:focus-visible,.ck input:focus-visible,.ck-open:focus-visible{outline:3px solid #fdba74;outline-offset:2px}
.ck-set{margin-top:14px;border-top:1px solid #dce1e5}.ck-set label{display:flex;gap:12px;align-items:flex-start;padding:10px 0;cursor:pointer;font-size:14px;line-height:1.4}.ck-set input{flex:none;width:20px;height:20px;margin:0;accent-color:#202a33}.ck-set b{display:block;font-weight:600}
.ck-more{display:block;min-height:44px;margin:4px auto -8px;padding:8px 12px;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}
.ck-open{padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}
@media(max-width:560px){.ck{left:12px;bottom:84px;width:calc(100vw - 24px);max-height:calc(100vh - 100px);padding:16px}.sc-open .ck{display:none}}`;
  document.head.append(css);

  const box = document.createElement('section');
  box.className = 'ck'; box.hidden = true; box.setAttribute('aria-label', 'Настройки cookie');
  box.innerHTML = `<p>Мы хотим использовать cookie для статистики${ADS && ' и рекламы'}. Данные о посещении ${GA || ADS ? 'получат Яндекс и Google' : 'получит Яндекс'}, в том числе за пределами Беларуси. Без вашего согласия ничего не включаем. <a href="https://alcan.by/persodannye" target="_blank" rel="noopener noreferrer">Подробнее</a></p>
<div class="ck-set" hidden><label><input type="checkbox" checked disabled><span><b>Необходимые</b>Работа сайта и запоминание вашего выбора</span></label><label><input type="checkbox" name="stat"><span><b>Статистика</b>Яндекс Метрика (с записью действий на странице)${GA && ' и Google Analytics'}</span></label><label${ADS ? '' : ' hidden'}><input type="checkbox" name="ads"><span><b>Реклама</b>Google Ads: оценка и показ рекламы</span></label></div>
<div class="ck-row"><button type="button" data-v="no">Отклонить</button><button type="button" data-v="save" hidden>Сохранить выбор</button><button type="button" class="ck-main" data-v="all">${ADS ? 'Принять все' : 'Принять'}</button></div><button type="button" class="ck-more" data-v="more"${ADS ? '' : ' hidden'}>Настроить</button>`;
  document.body.append(box);
  const $ = (s) => box.querySelector(s);
  function settings() {
    const v = read() || {};
    $('[name=stat]').checked = !!v.stat; $('[name=ads]').checked = !!v.ads;
    $('.ck-set').hidden = false; $('[data-v=save]').hidden = false; $('[data-v=more]').hidden = true;
    box.hidden = false; $('[name=stat]').focus();
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button')?.dataset.v;
    if (!b) return;
    if (b === 'more') { settings(); return; }
    const v = b === 'all' ? { stat: true, ads: !!ADS } : b === 'save' ? { stat: $('[name=stat]').checked, ads: $('[name=ads]').checked } : { stat: false, ads: false };
    save(v); box.hidden = true; apply(v);
  });
  document.querySelectorAll('[data-cookie-settings]').forEach((b) => b.addEventListener('click', settings));

  const v = read();
  if (v) apply(v); else box.hidden = false;
})();
