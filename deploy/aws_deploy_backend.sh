#!/usr/bin/env bash
# Single-script AWS EC2 deployment for the read-only Flask API backend.
# Supports Ubuntu/Debian (apt-get) and Amazon Linux 2023 (dnf).
#
# Usage (from the repo root on your EC2 instance):
#   chmod +x deploy/aws_deploy_backend.sh
#   sudo ./deploy/aws_deploy_backend.sh
#
# Optional environment overrides:
#   APP_DIR=/opt/stock-market-predictor   (default: current working directory)
#   APP_USER=ubuntu                       (default: SUDO_USER or current user)
#   API_PORT=5000                         (default: 5000, bound to 127.0.0.1)
#   WORKERS=2                             (default: 2)
#   SERVER_NAME=_                         (default: _, or your API domain)

set -euo pipefail

APP_DIR="${APP_DIR:-$(pwd)}"
APP_USER="${APP_USER:-${SUDO_USER:-$(id -un)}}"
API_PORT="${API_PORT:-5000}"
WORKERS="${WORKERS:-2}"
SERVER_NAME="${SERVER_NAME:-_}"
SERVICE_NAME="stock-predictor-api"

if [[ "${EUID}" -ne 0 ]]; then
  echo "ERROR: Please run with sudo: sudo $0" >&2
  exit 1
fi

if [[ ! -f "${APP_DIR}/pyproject.toml" || ! -f "${APP_DIR}/src/stock_project/backend/app.py" ]]; then
  echo "ERROR: Run this script from the repository root (or set APP_DIR=/path/to/repo)." >&2
  exit 1
fi

echo "==> [1/5] Installing system packages (Python 3, venv, Nginx)..."
if command -v apt-get >/dev/null 2>&1; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -y
  apt-get install -y python3 python3-venv python3-pip nginx curl
  NGINX_SITE_PATH="/etc/nginx/sites-available/${SERVICE_NAME}"
  NGINX_LINK_PATH="/etc/nginx/sites-enabled/${SERVICE_NAME}"
elif command -v dnf >/dev/null 2>&1; then
  dnf install -y python3 python3-pip nginx curl
  NGINX_SITE_PATH="/etc/nginx/conf.d/${SERVICE_NAME}.conf"
  NGINX_LINK_PATH=""
else
  echo "ERROR: Unsupported Linux distribution (requires apt-get or dnf)." >&2
  exit 1
fi

echo "==> [2/5] Setting up Python virtual environment and API dependencies..."
VENV_DIR="${APP_DIR}/.venv"
if [[ ! -d "${VENV_DIR}" ]]; then
  sudo -u "${APP_USER}" python3 -m venv "${VENV_DIR}"
fi

sudo -u "${APP_USER}" "${VENV_DIR}/bin/pip" install --upgrade pip
# Install only the pinned runtime dependencies needed by the read-only Flask API + gunicorn
# (avoids heavy ML/RL packages like PyTorch so deployment succeeds on t2.micro/t3.micro).
sudo -u "${APP_USER}" "${VENV_DIR}/bin/pip" install \
  Flask==3.1.2 \
  pandas==3.0.6 \
  numpy==2.5.4 \
  PyYAML==6.0.3 \
  gunicorn==23.0.0
sudo -u "${APP_USER}" "${VENV_DIR}/bin/pip" install --no-deps -e "${APP_DIR}"

echo "==> [3/5] Checking saved artifacts required by the read-only API..."
MISSING=0
for required in \
  "reports/experiment_results/phase1_data_report.json" \
  "reports/experiment_results/phase4_test_predictions.csv" \
  "reports/experiment_results/phase6_rl_report.json" \
  "reports/experiment_results/recent_30d_replay.json"; do
  if [[ ! -f "${APP_DIR}/${required}" ]]; then
    echo "WARNING: Missing ${required}"
    MISSING=1
  fi
done
if [[ "${MISSING}" -eq 1 ]]; then
  echo "NOTE: Sync data/processed/ and reports/experiment_results/ to ${APP_DIR} so all API endpoints return 200."
fi

echo "==> [4/5] Configuring systemd service (${SERVICE_NAME})..."
cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<EOF
[Unit]
Description=Geopolitical Stock Market Predictor Read-Only Flask API
After=network.target

[Service]
Type=simple
User=${APP_USER}
WorkingDirectory=${APP_DIR}
Environment="PYTHONUNBUFFERED=1"
ExecStart=${VENV_DIR}/bin/gunicorn --workers ${WORKERS} --bind 127.0.0.1:${API_PORT} --timeout 60 stock_project.backend.app:create_app()
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable "${SERVICE_NAME}"
systemctl restart "${SERVICE_NAME}"

echo "==> [5/5] Configuring Nginx reverse proxy on port 80..."
cat > "${NGINX_SITE_PATH}" <<EOF
server {
    listen 80;
    server_name ${SERVER_NAME};

    location / {
        proxy_pass http://127.0.0.1:${API_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }
}
EOF

if [[ -n "${NGINX_LINK_PATH}" ]]; then
  rm -f /etc/nginx/sites-enabled/default
  ln -sf "${NGINX_SITE_PATH}" "${NGINX_LINK_PATH}"
fi

nginx -t
systemctl enable nginx
systemctl restart nginx

echo "==> Verifying local API health..."
sleep 2
curl -fsS "http://127.0.0.1:${API_PORT}/"
echo ""
curl -fsS "http://127.0.0.1/"
echo ""
echo "================================================================="
echo "Deployment complete!"
echo "Backend API is live on port 80 (proxied to 127.0.0.1:${API_PORT})."
echo ""
echo "Next steps for Vercel:"
echo "  1. Open EC2 Security Group inbound TCP port 80 (or 443 with HTTPS)."
echo "  2. In Vercel, set Root Directory = frontend"
echo "  3. Set Environment Variable:"
echo "       NEXT_PUBLIC_API_URL=http://<YOUR_EC2_PUBLIC_IP>"
echo "================================================================="
