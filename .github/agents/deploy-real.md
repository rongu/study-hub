# Deploy to Real Environment ? VideoHub (AWS / GCP / Self-hosted Docker)

> **Goal:** Deploy the VideoHub stack (NestJS backend + Next.js frontend + PostgreSQL 15) to a **production server** with a single, reproducible runbook. The user should be able to type *"deploy l?n server theo `.github/agents/deploy-real.md`"* and get a public, HTTPS-served, healthy stack.

---

## Inputs the agent MUST collect before starting

If any of these is missing, ask the user **once** (use `vscode_askQuestions`) and persist answers in `/memories/repo/deploy-real.md`. Do **not** continue without them.

| Key | Example | Required for |
|---|---|---|
| `TARGET` | `aws-ec2` / `gcp-vm` / `docker-host` | Selects deploy mode |
| `HOST` | `ec2-3-1-2-3.compute.amazonaws.com` | SSH target |
| `SSH_USER` | `ubuntu` / `ec2-user` / root | SSH login |
| `SSH_KEY` | `C:\Users\<USER>\.ssh\videohub.pem` | SSH auth |
| `DOMAIN` | `videohub.example.com` | TLS cert + CORS allowlist |
| `JWT_SECRET` | random 64-char string | Backend auth signing |
| `DB_PASSWORD` | strong random | Postgres `postgres` user |
| `S3_BUCKET` *(optional)* | `videohub-uploads-prod` | If using S3 for `/uploads` |
| `AWS_REGION` *(if AWS)* | `ap-northeast-1` | aws CLI default |
| `GCP_PROJECT` *(if GCP)* | `videohub-prod` | gcloud default project |

> **Never hardcode secrets in source.** All secrets land in `/etc/videohub/.env` on the server (mode `0600`, owned by deploy user) ? never commit them.

---

## ? Rule #0 ? Definition of Done (do not call `task_complete` until ALL pass)

```
1. SSH login works:                     ssh -i $SSH_KEY $SSH_USER@$HOST 'echo ok' → "ok"
2. PG container healthy:                docker exec videohub-pg pg_isready → accepting
3. Backend container healthy:           curl https://$DOMAIN/api/courses → 200 (JSON array)
4. Frontend reachable + HTTPS valid:    curl -I https://$DOMAIN/ → 200, valid cert
5. End-to-end auth:                     POST https://$DOMAIN/api/auth/login (admin) → JWT
6. nginx + certbot auto-renew installed: certbot renew --dry-run → success
7. Container restart policy = unless-stopped on backend, frontend, db
8. DB volume is a named docker volume (not bind-mount in $HOME) so it survives redeploys
9. UFW / Security Group blocks all ports except 22, 80, 443
10. Logs are tailable:                  docker compose -f /opt/videohub/docker-compose.yml logs --tail 50
```

If any check fails, diagnose and fix ? do not stop and ask the user (unless a credential is missing).

---

## Hard-learned production gotchas (apply BEFORE first deploy)

1. **Never run `synchronize: true` in production** TypeORM. Build images with `synchronize: false` and use `typeorm migration:run` or a one-shot init container. For a hackathon-grade prod, allowed compromise: run `synchronize: true` **only on the very first deploy**, then flip to `false` and rebuild.
2. **CORS in production must be explicit.** Set `app.enableCors({ origin: 'https://$DOMAIN', credentials: true })` ? wildcard breaks JWT cookies behind nginx.
3. **Public IP on AWS/GCP is ephemeral.** Always associate an Elastic IP (AWS) / static external IP (GCP) before issuing the TLS cert, otherwise certbot reissues on every reboot.
4. **`docker compose` v2 only.** The legacy `docker-compose` Python tool is deprecated ? install via `apt install docker-compose-plugin`.
5. **uploads folder must be a named volume, not `./uploads`.** A bind-mount inside the deploy dir gets wiped by `git pull --hard` or `docker compose down -v`.
6. **Cloud firewall ≠ host firewall.** AWS Security Group + UFW must both allow 80/443. Forgetting either gives "connection refused" with no clear error.
7. **TLS cert renewal needs port 80 free** if using HTTP-01 challenge. Don't bind nginx to 443 only.
8. **Don't use `latest` image tag in prod.** Tag images with `videohub-backend:<git-sha>` so rollback is `docker compose up -d` with the previous tag.
9. **JWT secret rotation.** If `JWT_SECRET` changes, all existing tokens are invalidated ? schedule rotation at low-traffic windows.
10. **DB backup BEFORE migration.** Always `pg_dump` to S3/GCS before any schema change.

---

## Architecture on the server

```
┌────────────────────────────────────────────────────────────┐
│  $HOST (EC2 / Compute Engine / VPS)                        │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  nginx (host, ports 80/443) ? TLS via certbot        │  │
│  │   ├─ /         → frontend:3001  (proxy_pass)         │  │
│  │   ├─ /api/     → backend:3000   (strip /api prefix)  │  │
│  │   └─ /uploads/ → backend:3000/uploads (or S3 redir)  │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                            │
│  Docker network: videohub_net (bridge)                     │
│  ┌──────────┐  ┌──────────┐  ┌────────────┐                │
│  │ frontend │  │ backend  │  │ postgres   │                │
│  │ :3001    │  │ :3000    │  │ :5432      │                │
│  └──────────┘  └──────────┘  └────────────┘                │
│        ▲             ▲             ▲                       │
│        │  named vols │             │                       │
│        │  uploads_data, pg_data    │                       │
└────────────────────────────────────────────────────────────┘
```

---

## Files to add to the repo (commit before deploy)

### `backend/Dockerfile`
```dockerfile
# ---- builder ----
FROM node:20.18-alpine AS builder
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY . .
RUN yarn build

# ---- runtime ----
FROM node:20.18-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./
EXPOSE 3000
USER node
CMD ["node", "dist/main.js"]
```

### `frontend/Dockerfile`
```dockerfile
# ---- builder ----
FROM node:20.18-alpine AS builder
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN yarn build

# ---- runtime ----
FROM node:20.18-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
EXPOSE 3001
USER node
CMD ["yarn", "start"]
```

### `deploy/docker-compose.prod.yml`
```yaml
services:
  postgres:
    image: postgres:15-alpine
    container_name: videohub-pg
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: videohub_db
    volumes:
      - pg_data:/var/lib/postgresql/data
    networks: [videohub_net]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    image: videohub-backend:${IMAGE_TAG:-latest}
    container_name: videohub-be
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      DB_PORT: 5432
      DB_USER: postgres
      DB_PASSWORD: ${DB_PASSWORD}
      DB_NAME: videohub_db
      JWT_SECRET: ${JWT_SECRET}
      CORS_ORIGIN: https://${DOMAIN}
    volumes:
      - uploads_data:/app/uploads
    networks: [videohub_net]
    expose: ["3000"]

  frontend:
    image: videohub-frontend:${IMAGE_TAG:-latest}
    container_name: videohub-fe
    restart: unless-stopped
    depends_on: [backend]
    environment:
      NODE_ENV: production
      NEXT_PUBLIC_API_BASE: https://${DOMAIN}/api
    networks: [videohub_net]
    expose: ["3001"]

volumes:
  pg_data:
  uploads_data:

networks:
  videohub_net:
    driver: bridge
```

### `deploy/nginx.conf` (host nginx, not containerized)
```nginx
server {
  listen 80;
  server_name ${DOMAIN};
  return 301 https://$host$request_uri;
}

server {
  listen 443 ssl http2;
  server_name ${DOMAIN};

  ssl_certificate     /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;

  client_max_body_size 200M;   # for video upload

  location /api/ {
    proxy_pass http://127.0.0.1:3000/;
    proxy_set_header Host              $host;
    proxy_set_header X-Real-IP         $remote_addr;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  location /uploads/ {
    proxy_pass http://127.0.0.1:3000/uploads/;
  }

  location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_http_version 1.1;
    proxy_set_header Upgrade    $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host       $host;
  }
}
```

### Backend code requirement (read env vars)
`backend/src/app.module.ts` `TypeOrmModule.forRoot` MUST accept env vars:
```ts
type: 'postgres',
host:     process.env.DB_HOST     ?? 'localhost',
port:     +(process.env.DB_PORT   ?? 5433),
username: process.env.DB_USER     ?? 'postgres',
password: process.env.DB_PASSWORD ?? 'postgres',
database: process.env.DB_NAME     ?? 'videohub_db',
synchronize: process.env.NODE_ENV !== 'production',
```
And `JwtModule.register({ secret: process.env.JWT_SECRET, ... })`. If the source still hardcodes secrets, **the agent MUST patch them** before deploying.

---

## Execution ? strictly in this order

### STEP 1 (local) ? Pre-flight checks

```powershell
# 1.1 Repo clean?
cd $root
git status --porcelain          # MUST be empty (or commit/stash before continuing)

# 1.2 Required deploy files exist?
foreach ($f in 'backend/Dockerfile','frontend/Dockerfile','deploy/docker-compose.prod.yml','deploy/nginx.conf') {
  if (-not (Test-Path "$root/$f")) { throw "Missing $f ? generate it from this runbook" }
}

# 1.3 Source patched to read env vars?
Select-String -Path "$root/backend/src/app.module.ts" -Pattern 'process\.env\.DB_HOST' -Quiet
# if false → patch app.module.ts and auth.module.ts before continuing
```

### STEP 2 (local) ? Build & tag images

```powershell
$IMAGE_TAG = (git rev-parse --short HEAD)
docker build -t videohub-backend:$IMAGE_TAG  ./backend
docker build -t videohub-frontend:$IMAGE_TAG ./frontend
docker save videohub-backend:$IMAGE_TAG videohub-frontend:$IMAGE_TAG -o "C:\temp\videohub-images.tar"
```

> **Alternative (recommended for AWS):** push to ECR.
> ```powershell
> aws ecr get-login-password --region $AWS_REGION |
>   docker login --username AWS --password-stdin "$ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com"
> docker tag videohub-backend:$IMAGE_TAG  "$ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com/videohub-backend:$IMAGE_TAG"
> docker push                              "$ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com/videohub-backend:$IMAGE_TAG"
> ```
> For GCP use Artifact Registry (`gcloud auth configure-docker`).

### STEP 3 (server) ? Provision (one-time)

Pick the path matching `$TARGET`:

#### 3a. AWS EC2 (Ubuntu 22.04, t3.small or larger)
```bash
# As root over SSH
apt update && apt upgrade -y
apt install -y docker.io docker-compose-plugin nginx certbot python3-certbot-nginx ufw
systemctl enable --now docker
usermod -aG docker $SUDO_USER

ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

mkdir -p /opt/videohub /etc/videohub
chown $SUDO_USER:$SUDO_USER /opt/videohub
chmod 700 /etc/videohub
```

> **AWS Security Group must also allow 22, 80, 443 inbound.** Check via console or `aws ec2 describe-security-groups`.

#### 3b. GCP Compute Engine (Debian 12)
Same as 3a but `apt` packages and `gcloud compute firewall-rules create`:
```bash
gcloud compute firewall-rules create videohub-web --allow tcp:80,tcp:443
```

#### 3c. Generic VPS with Docker preinstalled
Skip docker install; just run nginx + certbot + ufw block.

### STEP 4 (server) ? Drop config + secrets

```bash
# /etc/videohub/.env  (mode 0600, owned by deploy user ? never world-readable)
cat > /etc/videohub/.env <<EOF
DOMAIN=$DOMAIN
DB_PASSWORD=$DB_PASSWORD
JWT_SECRET=$JWT_SECRET
IMAGE_TAG=$IMAGE_TAG
EOF
chmod 600 /etc/videohub/.env

# Substitute $DOMAIN into nginx.conf
envsubst '$DOMAIN' < /opt/videohub/deploy/nginx.conf \
  > /etc/nginx/sites-available/videohub
ln -sf /etc/nginx/sites-available/videohub /etc/nginx/sites-enabled/videohub
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
```

### STEP 5 (server) ? TLS via certbot (HTTP-01)

```bash
certbot --nginx -d $DOMAIN \
  --non-interactive --agree-tos -m admin@$DOMAIN \
  --redirect

# Verify auto-renew
certbot renew --dry-run
systemctl enable --now certbot.timer
```

### STEP 6 (server) ? Load images & start stack

If you used `docker save` (no registry):
```bash
scp -i $SSH_KEY C:/temp/videohub-images.tar $SSH_USER@$HOST:/tmp/
ssh -i $SSH_KEY $SSH_USER@$HOST "docker load -i /tmp/videohub-images.tar"
```

Otherwise (ECR/Artifact Registry):
```bash
docker compose --env-file /etc/videohub/.env \
  -f /opt/videohub/deploy/docker-compose.prod.yml pull
```

Start everything:
```bash
docker compose --env-file /etc/videohub/.env \
  -f /opt/videohub/deploy/docker-compose.prod.yml up -d
docker compose -f /opt/videohub/deploy/docker-compose.prod.yml ps
```

### STEP 7 (server) ? First-time DB seed

```bash
docker compose -f /opt/videohub/deploy/docker-compose.prod.yml exec backend \
  node -e "require('./dist/seed-database').seedDatabase()"
# OR run the ts-node seed via a one-shot container with the dev tag
```

### STEP 8 (any host) ? Smoke test from outside

```bash
curl -fsS https://$DOMAIN/api/courses | jq '. | length'        # >= 1
curl -fsS -X POST https://$DOMAIN/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@videohub.com","password":"password123"}' | jq -r '.accessToken' \
  | head -c 20                                                  # JWT prefix
curl -fsSI https://$DOMAIN/ | head -1                          # HTTP/2 200
```

All three must succeed. If yes → write `[END]` and call `task_complete`.

---

## Rollback

```bash
# Roll back to previous image tag
sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$PREVIOUS_TAG/" /etc/videohub/.env
docker compose --env-file /etc/videohub/.env \
  -f /opt/videohub/deploy/docker-compose.prod.yml up -d
```

DB rollback:
```bash
docker exec videohub-pg pg_dump -U postgres videohub_db > /backup/pre-rollback.sql
docker exec -i videohub-pg psql -U postgres videohub_db < /backup/$LAST_GOOD.sql
```

---

## Backups (cron on the server)

```bash
# /etc/cron.daily/videohub-backup
#!/bin/bash
TS=$(date +%F-%H%M)
docker exec videohub-pg pg_dump -U postgres videohub_db | gzip > /backup/db-$TS.sql.gz
aws s3 cp /backup/db-$TS.sql.gz s3://$S3_BUCKET/backups/  # or gsutil cp …
find /backup -name 'db-*.sql.gz' -mtime +14 -delete
```

---

## Recovery hints

| Symptom | Cause | Fix |
|---|---|---|
| `502 Bad Gateway` from nginx | Backend container crashed | `docker compose logs backend`; restart with `up -d --force-recreate backend` |
| Login returns 401 unexpectedly | `JWT_SECRET` mismatch between deploys | Confirm `/etc/videohub/.env` matches what the running container has via `docker exec videohub-be env \| grep JWT` |
| Cert expired | certbot.timer not enabled | `systemctl enable --now certbot.timer && certbot renew` |
| `pg_isready` fails | Volume permission issue after host upgrade | `docker compose down`, `docker volume inspect videohub_pg_data`, fix UID, then `up -d` |
| Frontend builds but `/` returns 500 | `NEXT_PUBLIC_API_BASE` env not baked at build | Re-build frontend image with the env var present at `docker build` time, not just runtime |
| File upload returns 413 | `client_max_body_size` too low | Increase in `nginx.conf` (currently 200M), `nginx -s reload` |
| Cloud charges spike | Image not using `node:20.18-alpine`, or logs unrotated | Switch to alpine; configure `daemon.json` `log-opts max-size=50m max-file=5` |

---

## CI/CD hint (optional, not required for first deploy)

A minimal GitHub Actions pipeline can replace STEP 2?6:
```yaml
# .github/workflows/deploy.yml (example outline)
on: { push: { branches: [main] } }
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with: { aws-region: ${{ vars.AWS_REGION }}, role-to-assume: ${{ secrets.DEPLOY_ROLE }} }
      - run: |
          IMAGE_TAG=${GITHUB_SHA::7}
          docker build -t $ECR/videohub-backend:$IMAGE_TAG  ./backend
          docker build -t $ECR/videohub-frontend:$IMAGE_TAG ./frontend
          docker push  $ECR/videohub-backend:$IMAGE_TAG
          docker push  $ECR/videohub-frontend:$IMAGE_TAG
          ssh $SSH_USER@$HOST "
            sed -i 's/^IMAGE_TAG=.*/IMAGE_TAG=$IMAGE_TAG/' /etc/videohub/.env &&
            docker compose --env-file /etc/videohub/.env -f /opt/videohub/deploy/docker-compose.prod.yml pull &&
            docker compose --env-file /etc/videohub/.env -f /opt/videohub/deploy/docker-compose.prod.yml up -d
          "
```

---

*End of deploy-real runbook*
