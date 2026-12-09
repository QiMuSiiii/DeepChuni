#!/usr/bin/env bash
# DeepChuni HK Server One-Shot Activation Helper (Run interactively by HK Server Owner ONLY)
# Security guarantees:
#   - Hidden TTY prompts (read -r -s); refuses CLI arguments so tokens NEVER enter shell history or ps argv.
#   - Installs a dedicated isolated unit `deepchuni-cloudflared.service` reading TUNNEL_TOKEN from 0600 env file.
#   - NEVER overwrites or modifies any pre-existing `cloudflared.service`, `/etc/cloudflared/`, NapCat, or NoneBot.
set +x
set -euo pipefail
umask 077

if [ "$(id -u)" -ne 0 ]; then
  echo "Please run as root (sudo)." >&2
  exit 1
fi

if [ "$#" -ne 0 ]; then
  echo "Refusing positional arguments: run without arguments and paste tokens at the hidden prompts." >&2
  exit 2
fi

if [ ! -t 0 ]; then
  echo "Interactive TTY required for hidden token input (run with ssh -t)." >&2
  exit 2
fi

for f in /etc/deepchuni-renderer/updater.env /etc/deepchuni-renderer/container.env; do
  if [ ! -f "$f" ]; then
    echo "Missing required config: $f" >&2
    exit 1
  fi
  chmod 600 "$f"
done

cleanup() {
  unset GHCR_READ_TOKEN CF_TUNNEL_TOKEN || true
}
trap cleanup EXIT

read -r -p "GitHub username for GHCR read-only login [QiMuSiiii]: " GHCR_USER
GHCR_USER="${GHCR_USER:-QiMuSiiii}"
read -r -s -p "Paste GHCR read-only PAT (read:packages) [Enter to skip if already logged in]: " GHCR_READ_TOKEN
echo ""
if [ -n "${GHCR_READ_TOKEN:-}" ]; then
  printf '%s' "$GHCR_READ_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin
  unset GHCR_READ_TOKEN
  echo "[OK] Logged in to ghcr.io (read-only)."
fi

EXISTING_CF_UNITS="$(systemctl list-unit-files 'cloudflared*' --no-legend 2>/dev/null || true)"
if [ -n "$EXISTING_CF_UNITS" ]; then
  echo "[INFO] Detected existing host cloudflared unit(s) (untouched): $EXISTING_CF_UNITS"
fi

read -r -s -p "Paste Cloudflare Tunnel Token for deepchuni-cloudflared [Enter to skip if already configured]: " CF_TUNNEL_TOKEN
echo ""
if [ -n "${CF_TUNNEL_TOKEN:-}" ]; then
  CF_ENV="/etc/deepchuni-renderer/cloudflared.env"
  TMP_ENV="$(mktemp /etc/deepchuni-renderer/.cloudflared.env.XXXXXX)"
  chmod 600 "$TMP_ENV"
  printf 'TUNNEL_TOKEN=%s\n' "$CF_TUNNEL_TOKEN" > "$TMP_ENV"
  unset CF_TUNNEL_TOKEN
  mv "$TMP_ENV" "$CF_ENV"
  chmod 600 "$CF_ENV"

  cat > /etc/systemd/system/deepchuni-cloudflared.service <<'UNIT'
[Unit]
Description=DeepChuni Dedicated Cloudflare Tunnel (HK Renderer)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=root
EnvironmentFile=/etc/deepchuni-renderer/cloudflared.env
ExecStart=/usr/bin/cloudflared tunnel --no-autoupdate run
Restart=on-failure
RestartSec=5s
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadOnlyPaths=/
Nice=5

[Install]
WantedBy=multi-user.target
UNIT
  chmod 644 /etc/systemd/system/deepchuni-cloudflared.service
  systemctl daemon-reload
  systemctl enable --now deepchuni-cloudflared.service
  echo "[OK] Dedicated deepchuni-cloudflared.service started (TUNNEL_TOKEN loaded from 0600 env file, never in ps argv)."
fi

systemctl daemon-reload
systemctl enable --now deepchuni-renderer-updater.timer
echo "[OK] deepchuni-renderer-updater.timer enabled (20s poll)."
systemctl status deepchuni-renderer-updater.timer --no-pager | head -n 8
systemctl status deepchuni-cloudflared.service --no-pager 2>/dev/null | head -n 8 || true
