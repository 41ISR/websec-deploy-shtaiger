# Деплой frontend на собственный сервер

https://api2.shtaiger.kitek-pg.ru/

_После выполнения работы frontend должен открываться по адресу `https://api2.<логин>.kitek-pg.ru/`, а API — по адресу `https://api2.<логин>.kitek-pg.ru/api/`._

## Обозначения

| Placeholder                     | Значение                                  |
| ------------------------------- | ----------------------------------------- |
| `<логин>`                       | ваш логин или поддомен, например `ivanov` |
| `api2.<логин>.kitek-pg.ru`      | домен frontend и API                      |
| `<SERVER_IP>`                   | IP-адрес вашего сервера                   |
| `32164`                         | SSH-порт сервера                          |
| `auth-deploy-lab-<фамилия>`     | репозиторий для этой лабораторной         |
| `/srv/app/swag`                 | каталог конфигурации SWAG на сервере      |
| `/srv/app/marketplace-frontend` | каталог, куда деплоится frontend          |
| `marketplace-api`               | имя контейнера API в Docker-сети `api2`   |

## Что должно быть готово

Все команды ниже выполняются на сервере под вашим пользователем. В GitHub выполняются только форк и настройка Secrets/переменной.

У вас должен быть готов frontend и задеплоен backend:

```text
https://github.com/41isr/webdev-auth-back-lab
```

Перед началом нужно:

- иметь frontend в репозитории;
- указать `base: "/"` в `vite.config.js`;
- не коммитить `node_modules` и `dist`;
- иметь API, доступное по HTTPS.

---

## Часть 1. Подготовка репозитория на сервере

### 1.1. Подключитесь к серверу

Вход на сервер — по паролю:

```bash
ssh -p 32164 <USER>@<SERVER_IP>
```

Пароль вводится в терминале.

### 1.2. Сделайте форк и склонируйте репозиторий

1. На GitHub форкните свой репозиторий `webdev-auth-lab-<фамилия>`.
2. Переименуйте форк в `auth-deploy-lab-<фамилия>`.
3. На сервере склонируйте форк:

```bash
git clone git@github.com:<ваш-аккаунт>/auth-deploy-lab-<фамилия>.git
cd auth-deploy-lab-<фамилия>
```

### 1.3. Создайте ветки

В работе используются три ветки:

- `wip` — рабочая ветка, в ней вы делаете задание;
- `staging` — ветка для автоматического деплоя;
- `main` — итоговая ветка для сдачи.

Если ветки `wip` ещё нет:

```bash
git switch -c wip
git push -u origin wip
```

Создайте `staging` от `wip`:

```bash
git switch -c staging
git push -u origin staging
```

Если ветки уже существуют:

```bash
git switch wip
git pull origin wip

git switch staging
git pull origin staging
```

Схема работы:

```text
изменения → wip → merge в staging → push staging → автодеплой
```

В `main` изменения попадут только через итоговый pull request.

### 1.4. Структура

```text
auth-deploy-lab-<фамилия>/
├── src/
├── public/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── README.md
└── .github/
    └── workflows/
        └── deploy.yml
```

---

## Часть 2. Подготовка сервера

### 2.1. Установите `rsync`

```bash
# на сервере
sudo apt update
sudo apt install -y rsync
```

### 2.2. Создайте каталог для frontend

```bash
# на сервере
sudo mkdir -p /srv/app/marketplace-frontend
```

Именно в этот каталог GitHub Actions будет привозить содержимое `dist`.

### 2.3. Создайте пользователя `deploy`

```bash
# на сервере
sudo useradd --create-home --shell /bin/bash deploy 2>/dev/null || true
```

Пользователь `deploy` нужен только для записи файлов frontend. Ему не нужны `sudo` и группа `docker`.

### 2.4. Назначьте права

```bash
# на сервере
sudo chown -R deploy:deploy /srv/app/marketplace-frontend
sudo chmod 755 /srv/app/marketplace-frontend
```

### 2.5. Смонтируйте каталог frontend в SWAG

Nginx работает внутри контейнера SWAG и не видит произвольные каталоги хоста. Добавьте volume сервису `swag` в `/srv/app/docker-compose.yml`:

```yaml
services:
    swag:
        # ... остальные настройки ...
        volumes:
            - ./swag:/config
            - ./marketplace-frontend:/config/www/marketplace-frontend:ro
```

Примените изменения:

```bash
# на сервере
cd /srv/app
docker compose up -d swag
```

### 2.6. Настройте Nginx

Конфигурация сайта лежит в файле:

```text
/srv/app/swag/nginx/proxy-confs/api2.subdomain.conf
```

Внутри контейнера:

```text
/config/nginx/proxy-confs/api2.subdomain.conf
```

Если у вас другая структура каталогов, например `/srv/app/swag/config/nginx/...` или `site-confs`, используйте свой путь.

Откройте файл:

```bash
# на сервере
nano /srv/app/swag/nginx/proxy-confs/api2.subdomain.conf
```

Если файл уже существует после лабораторной по API, не удаляйте блок `location /api/`. Полный файл:

```nginx
server {
    listen 443 ssl;
    listen [::]:443 ssl;

    server_name api2.<логин>.kitek-pg.ru;

    include /config/nginx/ssl.conf;

    client_max_body_size 0;

    root /config/www/marketplace-frontend;
    index index.html;

    location /assets/ {
        try_files $uri =404;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache";
    }

    location /api/ {
        proxy_hide_header Access-Control-Allow-Origin;
        proxy_hide_header Access-Control-Allow-Methods;
        proxy_hide_header Access-Control-Allow-Headers;

        add_header Access-Control-Allow-Origin "*" always;
        add_header Access-Control-Allow-Methods "GET, POST, PUT, PATCH, DELETE, OPTIONS" always;
        add_header Access-Control-Allow-Headers "Authorization, Content-Type" always;

        include /config/nginx/proxy.conf;
        include /config/nginx/resolver.conf;

        set $upstream_app marketplace-api;
        set $upstream_port 3001;
        set $upstream_proto http;
        proxy_pass $upstream_proto://$upstream_app:$upstream_port;
    }
}
```

Примените конфигурацию:

```bash
# на сервере
docker exec swag nginx -t
docker exec swag nginx -s reload
```

Если вы меняли volume в `docker-compose.yml`, нужен `docker compose up -d swag`, а не только `nginx -s reload`.

---

## Часть 3. SSH-ключ для деплоя

### 3.1. Создайте ключ на сервере

Ключ создаётся в домашнем каталоге вашего пользователя на сервере. Публичная часть добавляется пользователю `deploy`, приватная уходит в GitHub Secret.

```bash
su deploy
mkdir -p ~/.ssh
chmod 700 ~/.ssh
ssh-keygen -t ed25519 -a 100 -C "github-actions-frontend" -f ~/.ssh/frontend_deploy
```

Passphrase оставьте пустым: GitHub Actions не сможет расшифровать ключ без дополнительной настройки. У каждого студента должна быть своя пара ключей.

### 3.2. Добавьте публичный ключ на сервер

Посмотрите публичный ключ:

```bash
cat ~/.ssh/frontend_deploy.pub
```

Добавьте этот ключ пользователю `deploy` в `authorized_keys`:

```bash
sudo -u deploy mkdir -p /home/deploy/.ssh
sudo -u deploy chmod 700 /home/deploy/.ssh
sudo -u deploy touch /home/deploy/.ssh/authorized_keys
sudo -u deploy chmod 600 /home/deploy/.ssh/authorized_keys

echo 'ssh-ed25519 AAAA...ваш-публичный-ключ... github-actions-frontend' | sudo tee -a /home/deploy/.ssh/authorized_keys

sudo chown -R deploy:deploy /home/deploy/.ssh
```

Вместо `AAAA...` подставьте содержимое `~/.ssh/frontend_deploy.pub` целиком.

Пользователь `deploy` создан без пароля: вход под ним выполняется только по ключу.

### 3.3. Получите host key для секрета

```bash
# на сервере
ssh-keyscan -p 32164 <SERVER_IP> > /tmp/frontend_host_key
cat /tmp/frontend_host_key
```

Если сервер не может достучаться до своего внешнего IP, выполните `ssh-keyscan -p 32164 127.0.0.1` и замените `[127.0.0.1]:32164` на `[<SERVER_IP>]:32164`.

Для нестандартного порта строка выглядит так:

```text
[<SERVER_IP>]:32164 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA...
```

---

## Часть 4. GitHub Secrets и переменная

Откройте:

```text
Settings → Secrets and variables → Actions
```

### 4.1. Secrets

Добавьте пять секретов:

| Имя                  | Значение                            |
| -------------------- | ----------------------------------- |
| `SERVER_HOST`        | `<SERVER_IP>`                       |
| `SERVER_USER`        | `deploy`                            |
| `SERVER_PORT`        | `32164`                             |
| `SERVER_SSH_KEY`     | содержимое `~/.ssh/frontend_deploy` |
| `SERVER_KNOWN_HOSTS` | строки из `/tmp/frontend_host_key`  |

Приватный ключ на сервере копируется целиком:

```bash
# на сервере
cat ~/.ssh/frontend_deploy
```

Скопируйте вывод и вставьте его в секрет вместе со строками:

```text
-----BEGIN OPENSSH PRIVATE KEY-----
...
-----END OPENSSH PRIVATE KEY-----
```

### 4.2. Переменная `VITE_API_URL`

Адрес API не является секретом, поэтому храните его в переменной:

```text
Settings → Secrets and variables → Actions → Variables → New repository variable
```

| Имя            | Значение                           |
| -------------- | ---------------------------------- |
| `VITE_API_URL` | `https://api2.<логин>.kitek-pg.ru` |

В коде к этой переменной добавляется `/api`. Если ваш `api.js` не добавляет `/api`, укажите полный адрес API.

> Содержимое `VITE_*` попадает в бандл и видно пользователям. Не храните там секреты.

---

## Часть 5. GitHub Actions

### 5.1. Создайте файл

```bash
# из корня репозитория
cd "$(git rev-parse --show-toplevel)"
mkdir -p .github/workflows
```

Создайте `.github/workflows/deploy.yml`.

### 5.2. Workflow

```yaml
name: Deploy frontend

on:
    push:
        branches:
            - staging
    workflow_dispatch:

permissions:
    contents: read

concurrency:
    group: deploy-api2
    cancel-in-progress: false

jobs:
    deploy:
        runs-on: ubuntu-latest

        steps:
            - name: Checkout
              uses: actions/checkout@v4

            - name: Setup Node.js
              uses: actions/setup-node@v4
              with:
                  node-version: 22
                  cache: npm
                  cache-dependency-path: package-lock.json

            - name: Install dependencies
              run: npm ci

            - name: Build
              env:
                  VITE_API_URL: ${{ vars.VITE_API_URL }}
              run: npm run build

            - name: Prepare SSH
              env:
                  SERVER_SSH_KEY: ${{ secrets.SERVER_SSH_KEY }}
                  SERVER_KNOWN_HOSTS: ${{ secrets.SERVER_KNOWN_HOSTS }}
              run: |
                  set -euo pipefail
                  install -m 700 -d "$HOME/.ssh"
                  printf '%s\n' "$SERVER_SSH_KEY" > "$HOME/.ssh/deploy_key"
                  chmod 600 "$HOME/.ssh/deploy_key"
                  printf '%s\n' "$SERVER_KNOWN_HOSTS" > "$HOME/.ssh/known_hosts"
                  chmod 600 "$HOME/.ssh/known_hosts"

            - name: Deploy with rsync
              env:
                  SERVER_HOST: ${{ secrets.SERVER_HOST }}
                  SERVER_USER: ${{ secrets.SERVER_USER }}
                  SERVER_PORT: ${{ secrets.SERVER_PORT }}
              run: |
                  set -euo pipefail

                  SSH_OPTIONS="-i $HOME/.ssh/deploy_key -p $SERVER_PORT -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$HOME/.ssh/known_hosts"

                  rsync -az --delete -e "ssh $SSH_OPTIONS" \
                    dist/ "$SERVER_USER@$SERVER_HOST:/srv/app/marketplace-frontend/"
```

### 5.3. Что важно

- деплой запускается только при push в `staging`;
- `workflow_dispatch` позволяет запустить деплой вручную;
- `npm ci` ставит зависимости по `package-lock.json`;
- `VITE_API_URL` берётся из переменной репозитория;
- `rsync --delete` удаляет старые файлы только внутри `/srv/app/marketplace-frontend/`;
- SWAG после деплоя перезапускать не нужно;
- frontend лежит в корне репозитория, поэтому `npm ci`, `npm run build` и `dist/` используются без дополнительной папки.

---

## Часть 6. Первый деплой

### 6.1. Сделайте коммит в `wip`

```bash
# из корня репозитория
cd "$(git rev-parse --show-toplevel)"
git add .github/workflows/deploy.yml .
git commit -m "ci: deploy frontend to own server"
```

Если Git просит имя и почту:

```bash
git config --global user.name "Ваше Имя"
git config --global user.email "you@example.com"
```

### 6.2. Отправьте `wip`

```bash
git push origin wip
```

Push в `wip` сам по себе деплой не запускает.

### 6.3. Влейте изменения в `staging`

```bash
git switch staging
git pull origin staging
git merge wip
git push origin staging
```

Именно push в `staging` запускает GitHub Actions.

### 6.4. Дождитесь деплоя

Откройте на GitHub:

```text
Actions → Deploy frontend → запуск для ветки staging
```

Дождитесь зелёного статуса.

### 6.5. Откройте сайт

```text
https://api2.<логин>.kitek-pg.ru/
```

Frontend и API работают на одном домене: `/` отдаёт статику, `/api/` проксируется на `marketplace-api`.

