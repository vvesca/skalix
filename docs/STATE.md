# STATE

## Сейчас
- Версия продукта 1.13.0; `ENGINE_VERSION` в данных 1.0.5 (устарел).
- Ветка `staging` ещё не создана; локального тестового сервера нет.
- Деплой: GitHub Pages из `main` через Actions.
- Refresh data не запускался после 1.13.0 — полный каталог и аудированные метрики на деплое неполные (10 полных карточек).
- Playwright сконфигурирован; e2e в CI не гоняется.
- Структура доков знаний заведена: `AGENTS.md`, `MEMORY.md`, `docs/{STATE,TODO,DECISIONS}.md`, `llms.txt`, `robots.txt`.

## Очередь
- Создать `staging` и локальную тестовую сборку.
- Bump `ENGINE_VERSION` + `package.json` до 1.13.0.
- Запустить Refresh data.
- Синхронизировать `public/data/helptips.json`.

## Блокеры
- Нет.

## Следующий шаг
- Создать ветку `staging` от `main` и локальную тестовую сборку (см. `docs/TODO.md`, P0).