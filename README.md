# cohab-app

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd) 
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

## Вход через Google

Создайте OAuth-клиент типа **Web application** в Google Cloud Console. В **Authorized JavaScript origins** добавьте `http://localhost:5173` для локального Vite и `https://cohab.magofrays.ru` для продового фронтенда. В popup-режиме поле **Authorized redirect URIs** можно оставить пустым.

| Настройка | Локально | Прод |
| --- | --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | ID локального OAuth-клиента в `.env.development.local` | Для сборки вне Compose — ID продового OAuth-клиента в `.env.production.local` |
| `GOOGLE_CLIENT_ID` | Тот же ID в `.env` бэкенда | Тот же ID в переменных бэкенда |
| `GOOGLE_CLIENT_SECRET` | Секрет OAuth-клиента в `.env` бэкенда | Секрет OAuth-клиента в окружении бэкенда |
| `GOOGLE_REDIRECT_URI` | `http://localhost:5173` | `https://cohab.magofrays.ru` |

`GOOGLE_REDIRECT_URI` должен совпадать с origin страницы, которая открывает popup. Если локальный Vite работает на другом порту, обновите и origin в Google Cloud Console, и переменную бэкенда. Переменные `VITE_*` встраиваются в сборку. Для Docker используйте `--build-arg VITE_GOOGLE_CLIENT_ID=<id>`.

Для Docker Compose укажите `GOOGLE_CLIENT_ID` в `.env` основного CoHab. При запуске контейнер фронтенда публикует только этот ID в `/google-config.json`. После установки новой версии фронтенда смена Client ID через Compose требует пересоздания контейнера. Если ID отсутствует, кнопка «Войти через Google» показывает, что вход пока не настроен.

Проверка обновления сессии и обмена Google-кода выполняется командой `npm test`.
