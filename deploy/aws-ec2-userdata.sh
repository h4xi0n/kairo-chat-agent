#!/usr/bin/env bash
set -euo pipefail

# Kairo All-in-One AWS EC2 Bootstrap Script (Ubuntu 24.04 LTS)
# Target: t3.small / ap-southeast-2 (or any Ubuntu 24.04 x86_64/arm64 instance)
exec > >(tee -a /var/log/kairo-userdata.log) 2>&1

REPO_URL="https://github.com/h4xi0n/kairo-chat-agent.git"
APP_DIR="/opt/kairo"
DATA_DIR="/var/lib/kairo"
ENV_DIR="/etc/kairo"
ENV_FILE="${ENV_DIR}/server.env"

echo "[kairo-userdata] Starting bootstrap at $(date -Is)"

export DEBIAN_FRONTEND=noninteractive

apt-get update -y
apt-get install -y --no-install-recommends \
  ca-certificates \
  curl \
  debian-archive-keyring \
  debian-keyring \
  git \
  gnupg \
  openssl \
  apt-transport-https

# 1. Install Node.js 22 LTS
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v)" != v22.* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

# 2. Install pnpm via Corepack
corepack enable
corepack prepare pnpm@9.15.4 --activate

# 3. Install Caddy (official apt repository)
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  chmod o+r /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

# 4. Create dedicated unprivileged system user and persistent data directory
if ! id -u kairo >/dev/null 2>&1; then
  useradd --system --no-create-home --shell /usr/sbin/nologin kairo
fi

mkdir -p "${DATA_DIR}" "${ENV_DIR}"
chown -R kairo:kairo "${DATA_DIR}"
chmod 750 "${DATA_DIR}"

# 5. Clone and build Kairo monorepo
if [[ ! -d "${APP_DIR}/.git" ]]; then
  git clone --depth 1 "${REPO_URL}" "${APP_DIR}"
else
  git -C "${APP_DIR}" pull --ff-only
fi

cd "${APP_DIR}"
pnpm install --frozen-lockfile
pnpm -r build
chown -R kairo:kairo "${APP_DIR}"

# 6. Generate secure random RBAC tokens and server environment file (idempotent)
if [[ ! -f "${ENV_FILE}" ]]; then
  STAFF_TOKEN="$(openssl rand -hex 32)"
  ADMIN_TOKEN="$(openssl rand -hex 32)"

  cat > "${ENV_FILE}" <<EOF
# Kairo Server Production Environment
PORT=8787
KAIRO_DEFAULT_PROVIDER=mock
KAIRO_FALLBACK_PROVIDER=
KAIRO_DOMAIN_PRESET=healthcare
KAIRO_STORE_PATH=${DATA_DIR}/kairo-store.json
KAIRO_CORS_ORIGINS=

# Generated RBAC tokens (keep secret)
KAIRO_STAFF_TOKEN=${STAFF_TOKEN}
KAIRO_ADMIN_TOKEN=${ADMIN_TOKEN}

# Optional LLM Provider API Keys (uncomment and set, then restart kairo-server)
# OPENAI_API_KEY=
# KAIRO_OPENAI_MODEL=gpt-4o-mini
# ANTHROPIC_API_KEY=
# KAIRO_ANTHROPIC_MODEL=claude-3-7-sonnet-20250219
# GEMINI_API_KEY=
# KAIRO_GEMINI_MODEL=gemini-2.5-flash
# NVIDIA_API_KEY=
# KAIRO_NIM_BASE_URL=https://integrate.api.nvidia.com/v1
# KAIRO_NIM_MODEL=nvidia/nemotron-3.5-lightning-30b-a3b
# KAIRO_NIM_EMBED_MODEL=nvidia/nemotron-3.5-embed-1b
EOF

  chown root:root "${ENV_FILE}"
  chmod 600 "${ENV_FILE}"
fi

# 7. Install systemd service and Caddyfile
install -m 644 "${APP_DIR}/deploy/kairo-server.service" /etc/systemd/system/kairo-server.service
install -m 644 "${APP_DIR}/deploy/Caddyfile" /etc/caddy/Caddyfile

# 8. Enable and start services
systemctl daemon-reload
systemctl enable kairo-server
systemctl restart kairo-server
systemctl enable caddy
systemctl restart caddy

echo "[kairo-userdata] Bootstrap complete at $(date -Is)"
