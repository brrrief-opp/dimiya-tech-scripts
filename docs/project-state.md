# DIMIYA Tech → Webflow — журнал проекта

> **АКТУАЛЬНОЕ СОСТОЯНИЕ (16.12, конец сессии 4) — читать первым. Ниже — история по сессиям (старые «следующие шаги» устарели).**
>
> - **Home готова** (кроме секции Insights). Опубликована на webflow.io. Сверка вычисленных стилей с артефактом на 1920: ~38 расхождений, все — состояния слайдов/строк.
> - **Внешний код:** github.com/brrrief-opp/dimiya-tech-scripts, ссылки через jsDelivr **только на хеш коммита**. Текущий хеш **ab666fb359**. Хеш прописан в 5 местах: Site Custom code head; Home head; Home footer; Embed в компоненте global-styles (fbe14dfe-e524-bd91-8c9f-69768eea0aed); Embed в начале page-wrap на Home (de70d224-7e0d-a2b4-13f3-34f2199c4070).
> - **Файлы:** css/site.css (общий: CTA, футер, page-end, page-guides, скроллбар), css/home.css (главная), js/site.js (общий, defer, определяет window.__DMY), js/home.js, js/advisor.js, js/v2-testimonials.js, js/v2-coins.js (module), js/cta-ribbons.js и др. Все скрипты страниц — defer.
> - **Структура страниц:** navbar (компонент) → main.page-wrap → div.page-end#contact [CTA-компонент + footer-компонент] → global-styles. На 404 и privacy обёртки page-end пока нет.
> - **Fluid rem и контейнер** — формулы артефакта в первом Embed global-styles (html:root). Line-height Variables — безразмерные. Typography/h2 — формула артефакта; Typography/stat — clamp.
> - **Шрифты:** ВРЕМЕННО Google Fonts (DM Sans wght 300/400/500 без opsz, DM Mono 400/500) в Site head и в Embed global-styles. Custom fonts в Webflow названы неверно (Dmsans 300 и т.п.) — после исправления владельцем убрать Google Fonts из обоих мест.
> - **Загрузка на GitHub:** коннектор без прав на запись (403) → через браузер владельца: github.com/brrrief-opp/dimiya-tech-scripts/upload/main/<папка>, Commit directly to main, взять хеш со страницы commits, сверить файл через raw.githubusercontent.com/<хеш>/..., обновить хеш во всех 5 местах.
> - **Осталось:** Insights на Home (CMS-список), страницы Contact, FAQ, About (источника нет), Insights (список), шаблон статьи, шаблон категории; картинки (ждём от владельца), Cover/OG Required после загрузки; SEO (title/description, lang=ru→en, href="#"); быстрые FAIL аудита (button-text Div→Text Block, окончания -heading/-inner, hex в 5 классах); Utility; Clean up (hero-starter*, классы Starter-навбара, is-small); удалить dev/orig-dump.json из репо; Authors — выключить публикацию шаблона.
> - **Метод для новых страниц:** см. docs/artifact-to-webflow-lessons.md — сверка с артефактом после каждой секции (docs/tools/diff-dump.py + сравнение в браузере), служебные классы в нативные стили, проверка в Designer.


Сайт: Copy of Brrrief Starter (6b21f4b9a34f1c442a0cd65c), https://brrrief-starter-d9c0fb81145fcf625f6359d.design.webflow.com/
Источник: артефакт DIMIYA Tech v2 (0a806298-fac5-4638-bcfb-798beae97b2b)

## Решения владельца
- Старт — дубликат Brrrief Starter
- Графика (JS-визуалы) — переносить с кодом
- Insights — CMS + все 12 статей (полный текст есть только у одной)
- Навбар — исключение из правил скилла: оригинальный mega-menu.js + свой бургер вместо нативного Navbar
- Весь CSS/JS — в Code Embed (без внешнего хостинга)
- Картинки и шрифты загружает владелец сам (загрузка в S3 из песочницы заблокирована)
- Страницы About в источнике нет

## Хостинг скриптов
- Решение изменено: тяжёлые скрипты — на GitHub https://github.com/brrrief-opp/dimiya-tech-scripts (public), через jsDelivr: https://cdn.jsdelivr.net/gh/brrrief-opp/dimiya-tech-scripts@main/js/<file>
- Загружено (пока оригинальные версии, без переименования классов): visuals.js, world-dots.js, advisor.js, v2-coins.js, coin-icons.js (three → jsDelivr three@0.170.0)
- Загрузка/обновление — через браузер владельца (страница upload на GitHub); после обновления — purge jsDelivr или ссылка на коммит
- Мелкие скрипты — в Code Embed

## Готово
- Variables: цвета, типографика (DM Sans / DM Mono), радиусы, ширина контейнера
- Теги body/h1/h2/h3, padding-main, .button / .button.is-secondary / .button.is-small
- global-styles: embed с мостом токенов (--c-ink и т.д. → Variables)
- Компонент **navbar** (44d163c1-7fc3-7cf1-ed3d-03ffbaebb503), без свойств: лого (svg defs), 6 ссылок, CTA, бургер, мобильное меню; embeds: CSS мега-меню (~40K), JS mega-menu + nav-bubble (~28K, минифицирован). Вставлен на Home, 404, privacy. Старый навбар Starter удалён (классы navbar-nav и т.п. — на Utility, к чистке)
- Home: hero (заголовок, тикер, кнопки, статистика, лента логотипов без картинок, canvas #hero-gl)

## Осталось
- Глобальные скрипты: no-hover, smooth-scroll, sliders, marquee, main (патч: .trust-stat-count → [data-to], .reveal → [data-reveal]), visuals (three r128 с cdnjs)
- CSS hero (build/home_custom.css) в head страницы Home
- Home: services, solutions (sol-vis, v2-ribbons), advisor band (advisor.js 46K), why (v2-coins + coin-icons), testimonials, global (world-dots 84K — делить на 2 embed), insights (CMS), CTA + footer
- Страницы FAQ, Contact, Insights (список), шаблон статьи (CMS), About (ждёт источник)
- Архив шрифтов и картинок для владельца; привязка ассетов
- SEO, checklist.md, Utility, Clean up (navbar-nav, сиротские is-secondary/is-small), публикация только на webflow.io по запросу

## 2026-12-16 — сессия 2
- Home / services: разметка вставлена (section#services 0d568510-…-eb50ba473d31), 5 карточек, модификаторы is-wide/is-managed/is-cyber/is-ai/is-cloud/is-resourcing; декоративные визуалы — Code Embed внутри .services-visual (щит — через <symbol id="cyLayer">, волны msW — пустые d, их рисует main.js)
- Кастомный CSS страницы → gh/css/home.css (hero + services, keyframes, glass), будет подключён <link> в head Home с jsDelivr
- Патчи main.js на будущее: `b,.tag-b` → `.services-task-label`; `.text-label` → `.button-text`; `.trust-stat-count` → `[data-to]`; `.reveal` → `[data-reveal]`
- Home / solutions (2a50db7a-…-85528fdc5906), advisor band (43d22220-…-9f9e83e30912), why (6130b9cb-…-23a3469d3694): разметка + embeds (стрелки, диаграмма #dgSvg, canvas #solAmb, .adv-band-dots, 6× canvas.why-coin[data-coin]). Порядок секций: hero → services → solutions → advisor → why
- Кнопка solutions — button is-secondary (вместо отдельного is-dark); section-label без is-dark
- button-icon: теперь display:block по умолчанию; внутри .button скрывается кастомным CSS (.button .button-icon{display:none})
- gh/css/home.css дополнен (solutions/advisor/why), ПОКА НЕ ЗАЛИТ на GitHub и НЕ ПОДКЛЮЧЁН в head Home

## Следующие шаги (по порядку)
1. Залить gh/css/home.css в репозиторий (через браузер, upload в /css) и подключить в head Home: <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/brrrief-opp/dimiya-tech-scripts@main/css/home.css">
2. Home: results (testimonials), global (globe + world-dots), insights (CMS), CTA + footer
3. Скрипты: патч main.js/sol-vis/v2-ribbons/advisor под новые классы (why-coin, button-text, [data-reveal], .services-task-label) → GitHub; мелкие — в Code Embed; подключение в Home
4. Удалить демо-секции Starter с Home; страницы FAQ, Contact, Insights, статья (CMS), About

## 2026-12-16 — сессия 3
- Home: testimonials (7c149ec3-…-a12a06e9f611; рейл рендерит js/v2-testimonials.js — уже пропатчен в gh/js: .tsx→.testimonials-rail, button button-text→button is-text, text-label→button-text, arrow-icon→button-icon; пути картинок assets/… заменить на URL Webflow после загрузки), global (c78c4306-…-e388b34af380, canvas #globe-gl), CTA — компонент **cta** (bec26e69-70d0-4e08-2522-83ac46553b33), footer — компонент **footer** (1dc855e9-cc2c-dc85-b9ef-12398c420f62) на Home/404/privacy; лого в футере через <use href="#logo"> (символ в navbar)
- Создан combo button.is-outline; вариант .button.is-text (текстовая кнопка со стрелкой) — только в кастомном CSS (для JS-разметки)
- Исправлены автоимена: hero-1→hero, hero-content-1→hero-content (классы Starter переименованы в hero-starter / hero-starter-content — к чистке)
- gh/css/home.css (~56K) и gh/css/site.css (CTA/footer) — ПОКА НЕ ЗАЛИТЫ: Chrome-расширение было недоступно
- Insights на Home и страницы Insights ждут согласования CMS-схемы
- CMS (схема согласована; Help text — английский):
  - Insight Categories 6b223709af4e9edcadb91508 (slug insight-categories, свои страницы): Name, Slug, Order; 4 записи (cybersecurity, ai, cloud-data, managed-services)
  - Authors 6b22370a418ab06d41c8560b (без страниц — в Designer выключить публикацию шаблона): Name, Slug, Role, Photo, Order; Sarah Mitchell, Priya Nair, James Carter (Role пустые — в источнике нет)
  - Insights 6b22370ee4b1b7f130c4bc8f (slug insights): Short Description*, Category*(ref), Author(ref), Publish Date*, Read Time, Cover Image, Body, OG Image, Featured; 12 статей, Body только у security-first-managed-service; Featured — ai-governance-framework
  - Cover Image и OG Image пока НЕ обязательные (картинок нет) → сделать Required после загрузки; группы полей (Hero/Content/SEO/Settings) — ещё не настроены
- Дальше: Collection List на Home (#insights, между global и CTA), страница /insights, шаблон статьи, шаблон категории
- 2026-12-16: владелец залил вручную css/home.css, css/site.css, js/v2-testimonials.js (размеры совпали на raw.githubusercontent). Подключено: site head → css/site.css, Home head → css/home.css (jsDelivr @main). JS пока НЕ подключены.
- Скрипты (GitHub + jsDelivr @main, после заливки — purge через purge.jsdelivr.net):
  - js/site.js = no-hover + smooth-scroll + main (патчи: .reveal→[data-reveal], .trust-stat-count→[data-to], b,.tag-b→.services-task-label, ссылки *.html→/slug) — site head, defer
  - Home footer: js/home.js (marquee + visuals + sol-vis), js/v2-testimonials.js (исправлен dataset.tsx), js/advisor.js (ссылки на /solution-advisor, cta-ribbons с jsDelivr), js/v2-coins.js (module)
  - Не подключены: v2-ribbons (canvas.ms-ribbons на Home нет), sliders (старый слайдер отзывов), world-dots (не нужен Home)
  - Эффекты .page-end из advisor.js (ленты в CTA, тиснение в футере) не сработают — в нашей структуре нет .page-end; решить при проверке
- Для проверки скриптов нужна публикация на webflow.io (ждёт согласия владельца)
- Проверка на webflow.io (опубликовал владелец): консоль без ошибок; работают навбар/мега-меню, ленты в hero (после defer), карточки услуг, 3D-монеты, отзывы, глобус, CTA-матрица, футер
- Исправлено: порядок выполнения (все page-скрипты defer после site.js); minify съедал пробел перед :is (сломал разбор home.css) — исправлено и в tools/customcss.py; дубли id градиентов щита (gs*→sv*); 4 <i> в .services-background; CSS схемы Solutions (.sv-*) и состояния секций; --h2-fit
- jsDelivr: ссылки закреплены на коммите @0f1b58a457 (ветка @main кэшируется); после каждой заливки — менять хеш во всех ссылках (site head, Home head/footer)
- Нужна повторная публикация владельцем, чтобы увидеть правки

## Session 4 — Home fidelity pass (user: "много элементов потерялось")
- Removed wrong blob embed (services-background must stay empty).
- New wrapper div.page-end#contact (class page-end) after main; CTA + footer instances moved into it (Home). advisor.js sets data-foot/data-cv, adds foot-emboss + cta ribbons. Other pages (404/privacy) still need the same wrapper.
- page-guides (side guide lines) created by site.js; CSS in site.css.
- global-styles embed #1 now = original fluid rem (16px / clamp 15–20 ≥768 / clamp 14–20 w/ 1.8vh ≥992) + --frame and .container-main max-width (frame formula). Deliberate exception to Starter's rem.
- Variables: all line-height % vars → unitless custom (1.1/1.2/1.35/1.5/1.7) so inheritance matches; Typography/h2 → original fit formula; new Typography/stat (clamp 1.75–2.625rem) on trust-stat-value.
- Styles: button-text no font-weight (inherits); services-card-label = mono caption uppercase; services-card-heading inherits; cta-whatsapp 500.
- CSS restored from original cascade (tools/gather_missing.py): JS-generated classes (tsA/tsM/tsx, globe labels), page-end/footer "le" rules, utility rules (t-*, text-size-*, text-color-*) for JS markup, per-element rules for embed elements that lost utility classes (/tmp/stripped.py). Marked by comments /* restored-from-original */ and /* restored-utilities */ in home.css.
- Pinned hash now @a363bd8f14 (site head, Home head, Home footer).
- dev/orig-dump.json in repo = computed-style reference of the original (1920x945) for diffing; DELETE at cleanup.
- Fonts DM Sans/Mono still failing (user uploads) → text widths differ until then.
- TODO after publish: re-run diff; check solutions-section bottom padding (orig 9rem), why/global heights.
- Footer fixes (after user publish): frame var was overridden by token-bridge :root (later embed) → global-styles uses html:root. Emboss now appended into footer .padding-main (advisor.js). Custom scrollbar CSS (#custom-sb, hidden native scrollbar) was missing → added to site.css; it also caused ~900px blank space under the footer.
- Pinned hash now @8bc3ca95b2.
- Fonts: Webflow custom fonts were broken (first upload 403; re-upload named each file as its own family "Dmsans 300" etc, weight 400). TEMP: Google Fonts link in site head (DM Sans wght 300/400/500 WITHOUT opsz axis = matches original static files; DM Mono 400/500). Remove once custom fonts renamed to DM Sans / DM Mono with correct weights.
- Specificity-aware per-element restore (stripped.py) — fixed services-chip-value weight.
- Computed-style diff at 1920x945 with fonts: 215 → ~38 diffs; remaining are slide/hover state (testimonials active slide, highlighted solution row), hidden mobile carousel, opsz (fixed). Pinned @ab666fb359.
- Designer canvas doesn't load head Custom Code → Our Services looked broken there. Added: embed in global-styles component (fbe14dfe-e524-bd91-8c9f-69768eea0aed) with Google Fonts + site.css link + `.wf-design-mode` rule showing reveal elements; embed at top of page-wrap on Home (de70d224-7e0d-a2b4-13f3-34f2199c4070) with home.css link. HASH NOW LIVES IN 5 PLACES: site head, Home head, Home footer, these 2 embeds.
- Canvas: JS-only visuals (hero ribbons, coins, testimonials rail, globe, CTA ribbons) are empty in Designer by nature.
