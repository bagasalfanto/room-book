#!/usr/bin/env bash
# Memasang atau memperbarui RoomBook di Ubuntu 24.04. Pemakaian: sudo bash scripts/deploy.sh

# 1. Berhenti jika ada perintah yang gagal, dan pastikan dijalankan sebagai root
set -euo pipefail
trap 'echo "GAGAL di baris $LINENO: $BASH_COMMAND" >&2' ERR
[[ $EUID -eq 0 ]] || { echo "Jalankan sebagai root: sudo bash scripts/deploy.sh" >&2; exit 1; }
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP=/opt/roombook
ENV_FILE="$APP/backend/.env"
API_URL=http://127.0.0.1:4000
SEBAGAI_ROOMBOOK=(runuser -u roombook -- env HOME="$APP") # awalan perintah, supaya npm tidak berjalan sebagai root

echo "==> 2. Swap 2 GB, karena build Next.js butuh banyak memori"
PERINGATAN=""
if [[ -z "$(swapon --show --noheadings)" ]]; then
  if fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile; then
    grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  else
    rm -f /swapfile
    PERINGATAN="PERINGATAN: swap gagal dibuat. Build bisa kehabisan memori di instance kecil."
    echo "$PERINGATAN" >&2
  fi
fi

echo "==> 3. Nginx, Git, dan Node.js 24 (Node dilewati jika versinya sudah 24)"
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a
apt-get update -q
apt-get install -yq -o DPkg::Lock::Timeout=300 nginx git curl ca-certificates rsync openssl
if [[ "$(/usr/bin/node -v 2>/dev/null)" != v24.* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -yq -o DPkg::Lock::Timeout=300 nodejs
fi

echo "==> 4. Salin kode ke $APP, milik user sistem roombook yang tidak bisa login"
id roombook &>/dev/null || useradd --system --home-dir "$APP" --shell /usr/sbin/nologin roombook
install -d -o roombook -g roombook "$APP"
# --delete membuang file yang sudah dihapus dari repo, kecuali yang ada di --exclude (termasuk .env)
rsync -a --delete --chown=roombook:roombook --exclude=node_modules --exclude=.next \
  --exclude=.git --exclude='.env*' "$SRC/backend" "$SRC/frontend" "$APP/"

echo "==> 5. Secret acak di backend/.env, dibuat sekali saja dan hanya bisa dibaca roombook"
if [[ ! -s "$ENV_FILE" ]]; then
  JWT_SECRET="$(openssl rand -hex 32)"
  SEED_PASSWORD="$(openssl rand -hex 8)"
  (umask 077; printf '%s\n' PORT=4000 "JWT_SECRET=$JWT_SECRET" "SEED_PASSWORD=$SEED_PASSWORD" \
    COOKIE_SECURE=false NODE_ENV=production > "$ENV_FILE")
fi
chown roombook:roombook "$ENV_FILE"
chmod 600 "$ENV_FILE"

echo "==> 6. Pasang dependensi, lalu build front-end (API_URL dibaca saat build)"
cd "$APP/backend"
"${SEBAGAI_ROOMBOOK[@]}" npm ci --omit=dev
cd "$APP/frontend"
"${SEBAGAI_ROOMBOOK[@]}" npm ci --include=dev
"${SEBAGAI_ROOMBOOK[@]}" API_URL="$API_URL" npm run build

echo "==> 7. Service systemd: hidup lagi jika mati, dan menyala saat server boot"
buat_service() { # argumen: nama, pengaturan env, perintah
  cat > "/etc/systemd/system/roombook-$1.service" <<EOF
[Unit]
Description=RoomBook $1
After=network.target
[Service]
User=roombook
WorkingDirectory=$APP/$1
$2
ExecStart=/usr/bin/node $3
Restart=always
RestartSec=3
[Install]
WantedBy=multi-user.target
EOF
}
buat_service backend "EnvironmentFile=$ENV_FILE" "src/server.ts"
buat_service frontend "Environment=NODE_ENV=production API_URL=$API_URL" \
  "node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000"
systemctl daemon-reload
systemctl enable roombook-backend roombook-frontend
systemctl restart roombook-backend roombook-frontend

echo "==> 8. Nginx: port 80 diteruskan ke Next.js di port 3000"
cat > /etc/nginx/sites-available/roombook <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF
ln -sf /etc/nginx/sites-available/roombook /etc/nginx/sites-enabled/roombook
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable nginx
systemctl reload-or-restart nginx

echo "==> 9. Tunggu aplikasi menjawab lewat Nginx, maksimal 60 detik"
BATAS=$((SECONDS + 60))
until curl -fs --max-time 3 -o /dev/null http://localhost/api/health; do
  if ((SECONDS >= BATAS)); then
    echo "GAGAL: /api/health tidak menjawab dalam 60 detik. Log terakhir:" >&2
    journalctl -u roombook-frontend -u nginx -n 30 --no-pager >&2
    journalctl -u roombook-backend -n 30 --no-pager >&2
    exit 1
  fi
  sleep 2
done

# 10. Ringkasan
IP="$(curl -fs --max-time 5 https://checkip.amazonaws.com || hostname -I | cut -d' ' -f1)"
echo "==> Selesai. Buka http://$IP"
echo "Akun demo : admin@roombook.test, dina@roombook.test, budi@roombook.test"
echo "Password  : sudo grep SEED_PASSWORD $ENV_FILE"
[[ -z "$PERINGATAN" ]] || echo "$PERINGATAN"
