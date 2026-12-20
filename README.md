# CoHab Frontend

Веб-клиент для семейных задач, чата и уведомлений. [Открыть CoHab](https://cohab.magofrays.ru)

## Локальный запуск

Понадобятся Node.js 20.19+ в ветке 20 или Node.js 22.12+ и запущенные сервисы [CoHab-family](https://github.com/CooperativeHabitat/CoHab-family) и [CoHab-chat](https://github.com/CooperativeHabitat/CoHab-chat).

```bash
npm ci
npm run dev
```

Откройте [http://localhost:5173](http://localhost:5173). Адреса API и RSocket можно переопределить в `.env.development.local` через `VITE_COHAB_API_URL` и `VITE_COHAB_RSOCKET_URL`.

## Вход через Google

Для локального запуска добавьте `VITE_GOOGLE_CLIENT_ID` в `.env.development.local`. В Docker Compose задайте `GOOGLE_CLIENT_ID` в `.env` основного CoHab и пересоберите `cohab-front`. Используйте тот же Client ID на бэкенде. [Настройка бэкенда](https://github.com/CooperativeHabitat/CoHab-family#api)

## Проверки

`npm test` запускает тесты. `npm run build` проверяет типы и собирает фронтенд.

## Фоновые фотографии

Фотографии из [Lorem Picsum](https://picsum.photos/) используются по [лицензии Unsplash](https://unsplash.com/license).

Авторы — [Philippe Wuyts](https://unsplash.com/photos/_h7aBovKia4), [Joseph Barrientos](https://unsplash.com/photos/xcC5ozHk_N8), [Wolfgang Lutz](https://unsplash.com/photos/yOujaSETXlo), [Alexey Topolyanskiy](https://unsplash.com/photos/-oWyJoSqBRM), [Andrew Ridley](https://unsplash.com/photos/Kt5hRENuotI), [Andrew Coelho](https://unsplash.com/photos/VB-w_3dnyvI).
