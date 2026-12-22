# staffgo-new

Лендинг StaffGo.

## Блог: пререндер для поисковиков
После публикации/изменения статей: `python3 tools/prerender_blog.py` — создаёт `dist/blog/<slug>/index.html`
(title, description, canonical, og, JSON-LD, текст в HTML), статичный список в `blog/index.html` и URL в `sitemap.xml`.

## Выкладка новой версии (ветка `new-site`)
- Ветка `main` — прежний сайт, не изменена. Новая версия целиком в ветке `new-site`.
- Сборка не нужна: корень сайта на хостинге = содержимое папки `dist/` (главная `index.html`, UTF-8).
- Сайт рассчитан на домены `https://staffgo.by` и `https://www.staffgo.by`, HTTPS обязателен: форма демо-тура и чат «ИИ Мила»
  обращаются к `https://mila.staffgo.by` и с других доменов не работают.
- Хостинг — только на сервере в Беларуси. Автовыкладка ветки на Vercel отключена в `vercel.json`.
- Перед заменой сохранить копию текущего сайта для отката.
- После выкладки проверить: главная, `/blog/`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, документы `/docs/`, чат, форма демо-тура.
