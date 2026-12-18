# TODO

## P0
- [ ] Создать локальную тестовую сборку (сейчас её нет):
  - [ ] ветка `staging` от `main`;
  - [ ] отдельная папка на ПК с копией тестовой сборки;
  - [ ] `start-server.bat` внутри: `npx serve . -l 3000 --listen 0.0.0.0`;
  - [ ] проверить `http://localhost:3000` (ПК) и `http://<IP-ПК>:3000` (телефон, та же Wi-Fi);
- [ ] Bump `ENGINE_VERSION` и `package.json` до 1.13.0.
- [ ] Запустить Refresh data — полный каталог и аудированные метрики ещё не на деплое.

## P1
- [ ] Синхронизировать `public/data/helptips.json`.
- [ ] e2e на шкалу и критерии (Playwright).
- [ ] Решить персист значений критериев.

## P2 / MISSING
- [ ] F11 feedback dialog (ссылки в `config.json` есть, UI нет).
- [ ] F18 glyph checker UI.
- [ ] history drawer.
- [ ] Кнопка «Шкала» в шапке ArtboardLadder и пункт в CopyMenu (сняты сознательно).
- [ ] Отдельная страница пары по share-ссылке с плавающим редактором (отложена).