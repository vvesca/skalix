# MEMORY.md

Индекс знаний агента. Только то, что нельзя вывести из кода или `git log`.

## Пользователь
- Язык общения: русский. Стиль: коротко, по делу, без воды.
- Ценит прямоту: на «достаточно ли?» — честно, с пробелами.
- Предложения по файлам знаний — готовым текстом, но без разрешения не вносить.
- Работает через opencode + GitHub Desktop; отдельной настройки прав для git нет.

## Правила работы
- Все правки — только в `staging`; `main` = прод на GitHub Pages. Причина: обкатка до прода.
- Push в `main` — только по команде «перенеси в основной проект».
- Не трогать без просьбы: `ENGINE_VERSION`, версию в `package.json`, `public/data/*`, `.github/workflows/*`.
- `ENGINE_VERSION` влияет на API-метку — менять осознанно.
- `public/data/*` не править руками — только CI-воркфлоу Refresh data.
- Не запускать e2e (Playwright) без явной просьбы.
- После правок в `core/` — `npm test`; после правок Svelte-компонентов — `npm run check`.

## Контекст проекта
- SKALIX — бесплатный статический SPA подбора типографических систем (RU+EN) на Google Fonts. Без бэкенда и платных зависимостей.
- Приоритеты: 1) точность системы, 2) «дорогой» визуал, 3) скорость.
- Минимализм, матовое стекло без глянца.
- Версия продукта: 1.13.0. `ENGINE_VERSION` в данных: 1.0.5 (устарел — см. `docs/TODO.md`).
- Локального тестового сервера пока НЕТ — задача в `docs/TODO.md`.

## Code style (отличия от дефолтов)
- Типографика UI — только Roboto 300/400/500/700.
- UI-строки — через `t(key)` / `tx(ru, en)`; ключи в `locales/ru.json` + `locales/en.json` синхронно.
- Motion — единый язык; на coarse blur из входов убрать; `filter` в анимациях стекла запрещён.

## Что читать перед правками
- `core/` → `core/scoring.ts`, `core/scale.ts`, `core/types.ts`, `core/constants.ts`.
- Svelte-компоненты → `src/lib/`, `src/stores/`, этот файл (инварианты, motion).
- UI-строки → `locales/ru.json` + `locales/en.json` синхронно.
- Данные → `scripts/`; `public/data/*` руками не трогать.

## Ссылки (reference)
- `docs/STATE.md`, `docs/TODO.md`, `docs/DECISIONS.md`.
- API v1: `public/data/api/v1/index.json`, `scripts/emit-api.mjs`; thresholds perfect ≥78, fair ≥55; lang_focus ru/en/both.
- Скоринг: `core/scoring.ts`. Менять только осознанно.

## Инварианты (I1–I30, не ломать)
- I1: каждый шрифт покрывает RU-CORE + LATIN-CORE.
- I2: API ≤10 matches, валидный tier_plan.
- I3: UI top-10 == API при дефолтных фильтрах.
- I4: fallback никогда не выдаётся за verified (только после `ensureFamily`).
- I5: ≤2 семейств в системе.
- I6: пользовательские тексты не попадают в share-ссылки и экспорт.
- I7: RU↔EN сохраняет состояние.
- I8: веса существуют в шрифте, snaps показаны.
- I9: body = 400, subhead > body.
- I10: язык UI из `navigator.language`.
- I11: focus-гейты применены.
- I12: refresh сохраняет зафиксированный шрифт.
- I13: icon-кнопки с aria-label; HelpTips hover 1.5s / long-press 3s / авто-скрытие 4s.
- I14: вордмарк центрирован по вьюпорту, не мельче иконок шапки на телефоне.
- I15: Esc / Back / SKALIX → на главную; оверлеи закрываются первыми.
- I16: один артефакт github-pages на прогон, ретраится только деплой.
- I17: валидация поиска обводкой `#063930`/`#5E1C20`, красное — не раньше failed Enter или 2.5s простоя, не раньше готовности каталога.
- I18: подсказки и меню поиска поверх соседних блоков, телепорт в `body`.
- I19: сравнение при ≥2 сохранённых, колонки скроллятся вместе, пороги Δx 5/10.
- I20: long-press не активирует кнопку, focus не триггерит тултип.
- I21: pages cancel-in-progress FALSE, refresh-data без push, один upload на прогон.
- I22: mobile glass полупрозрачный с настоящим blur, solid-токены только в фолбэке.
- I23: один motion-язык; без blur на coarse; fill backwards; tap-highlight выключен.
- I24: подсказки на телефоне заканчиваются у верхней кромки дока.
- I25: критерии — категории скрыты в режиме результата, ранг стабилен, сброс в футере.
- I26: выдача строго от лучшего к худшему, ослабление гейтов помечено.
- I27: один бандл Vite, каждое at-rule замкнуто.
- I28: шкала снапит веса (I8), стеки с фолбэком (I4), markdown без пользовательских текстов (I6).
- I29: прозрачность обводок — единый `--line` 8% (кроме литералов валидации).
- I30: проба глифов — только после verified.

## Motion (неочевидное)
- Один язык: `ms-fade` + `ms-move`; stagger 45ms / base 70ms; swap 180ms.
- На coarse blur из входов убрать (`ms-fade-soft`).
- `filter` в анимациях стекла запрещён; `animation-fill-mode: backwards !important` глобально.
- Пружины в `lib/motion.ts`: пресеты press 520/34, open 300/28, width 340/21, height 230/21, close 420/30, settle 280/22.

## Извлечённые уроки
- 2026-12-18 · Backdrop root: `filter`, `opacity<1`, `mask`, `mix-blend-mode`, `will-change`, finished-анимация forwards/both убивают `backdrop-filter` у потомков. Отсюда `fill: backwards` и телепорт стеклянных меню в `body`. Источник: crbug 40877283.
- 2026-12-18 · Один CSS-бандл Vite: незакрытый at-rule съедает стили после (инцидент 1.11.1, glass.css).
- 2026-12-18 · `getBoundingClientRect` под входным transform врёт → геометрия пружин только через `offsetWidth/offsetHeight`.
- 2026-12-18 · WAAPI-эффект из `animationstart` крепится на кадр позже и мигает → входы стартуют при вставке узла.
- 2026-12-18 · pointerdown-commit ломает скролл на touch → tap-guard с pointercancel и проверкой scrollTop.
- 2026-12-18 · `select` в Svelte 5 требует `selected` на `option`.
- 2026-12-18 · Тёмный акцент `#68bdc2` нечитаем на белом → в light hue углублён до `#2F858C`, под заливки введён `--on-accent`.
- 2026-12-18 · Flex-shrink детей колонки режет содержимое → скролл-области окон в block flow.
- 2026-12-18 · Re-run failed jobs на Pages → «несколько артефактов github-pages» → только Re-run all jobs / dispatch / пустой коммит.
- 2026-12-18 · Стеклянные меню (CopyMenu, suggestions, plus-menu) телепортированы в `body` — иначе backdrop-filter не работает внутри карточки с собственным backdrop-filter.