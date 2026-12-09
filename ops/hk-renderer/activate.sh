#!/usr/bin/env bash
# DeepChuni HK Server One-Shot Activation Helper (Run by HK Server Owner ONLY)
# Pre-requisite: /etc/deepchuni-renderer/{updater.env,container.env} already exist with generated HMAC secrets.
# Usage (reads tokens securely via prompt or env vars, never logs secrets):
#   sudo bash /usr/local/lib/deepchuni-updater/activate.sh
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Please run as root (sudo)." >&2
  exit 1
fi

for f in /etc/deepchuni-renderer/updater.env /etc/deepchuni-renderer/container.env; do
  if [ ! -f "$f" ]; then
    echo "Missing required config: $f" >&2
    exit 1
  fi
  chmod 600 "$f"
done

GHCR_USER="${GHCR_USER:-QiMuSiiii}"
if [ -z "${GHCR_READ_TOKEN:-}" ]; then
  read -r -s -p "Paste GHCR read-only PAT (read:packages) [leave blank if already logged in]: " GHCR_READ_TOKEN
  echo ""
fi
if [ -n "${GHCR_READ_TOKEN:-}" ]; then
  printf '%s' "$GHCR_READ_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin
  unset GHCR_READ_TOKEN
  echo "[OK] Logged in to ghcr.io (read-only)."
fi

if [ -z "${CF_TUNNEL_TOKEN:-}" ]; then
  read -r -s -p "Paste Cloudflare Tunnel Token [leave blank if cloudflared service already installed]: " CF_TUNNEL_TOKEN
  echo ""
fi
if [ -n "${CF_TUNNEL_TOKEN:-}" ]; then
  if systemctl is-active --quiet cloudflared 2>/dev/null; then
    echo "[INFO] cloudflared service already active; skipping reinstall."
  else
    cloudflared service install "$CF_TUNNEL_TOKEN"
    systemctl enable --now cloudflared
    echo "[OK] cloudflared tunnel service installed and started."
  fi
  unset CF_TUNNEL_TOKEN
fi

systemctl daemon-reload
systemctl enable --now deepchuni-renderer-updater.timer
echo "[OK] deepchuni-renderer-updater.timer enabled (20s poll)."
systemctl status deepchuni-renderer-updater.timer --no-pager | head -n 8
systemctl status cloudflared --no-pager 2>/dev/null | head -n 8 || true
