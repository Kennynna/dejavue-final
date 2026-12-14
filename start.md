### Терминал 1 — из корня проекта

```bash
npm install

if [ ! -f backend/.env ]; then
  (
    set -e
    jwt_secret=$(openssl rand -hex 32)
    admin_password=$(openssl rand -hex 16)
    sed -e "s/^JWT_SECRET=.*/JWT_SECRET=$jwt_secret/" \
        -e 's/^ADMIN_LOGIN=.*/ADMIN_LOGIN=admin/' \
        -e "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$admin_password/" \
        backend/.env.example > backend/.env
  )
fi

docker compose -p dejavue -f backend/docker-compose.yml up -d --wait
npm run db:migrate
npm run db:seed
npm run db:set-admin
npm run dev:backend
```

### Терминал 2 — из корня проекта

```bash
npm run dev
```

Витрина — <http://localhost:5173>  
Админка — <http://localhost:5173/admin>
