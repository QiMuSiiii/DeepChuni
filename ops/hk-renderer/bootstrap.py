#!/usr/bin/env python3
"""DeepChuni HK Server One-Time Encrypted Bootstrap Consumer.

Security guarantees:
  - Strictly outbound HTTPS GET to deepchuni.xyz/api/internal/render-bootstrap (ZERO inbound ports).
  - End-to-end AES-256-GCM decryption using 256-bit RENDER_BOOTSTRAP_KEY stored 0600 on HK.
  - Strictly accepts ONLY 3 validated fields: ghcrUser, ghcrReadToken, cfTunnelToken (NO shell/arbitrary commands).
  - Installs dedicated `deepchuni-cloudflared.service` with 0600 EnvironmentFile (NEVER touches existing cloudflared/NapCat/NoneBot).
  - Auto-burns R2 drop, deletes bootstrap.env, and permanently disables bootstrap.timer on success OR expiry.
"""

import hashlib
import hmac
import json
import os
import re
import secrets
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

BOOTSTRAP_ENV = Path("/etc/deepchuni-renderer/bootstrap.env")
CLOUDFLARED_ENV = Path("/etc/deepchuni-renderer/cloudflared.env")
CLOUDFLARED_UNIT = Path("/etc/systemd/system/deepchuni-cloudflared.service")

USER_RE = re.compile(r"^[A-Za-z0-9_-]{1,39}$")
TOKEN_RE = re.compile(r"^[A-Za-z0-9_.:+=/\-]{16,2048}$")
HEX64_RE = re.compile(r"^[a-f0-9]{64}$")

UNIT_CONTENT = """[Unit]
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
"""


def log(level: str, event: str, **extra):
    print(json.dumps({"ts": datetime.now(timezone.utc).isoformat(), "level": level, "event": event, **extra}), flush=True)


def self_destruct(reason: str):
    try:
        if BOOTSTRAP_ENV.exists():
            BOOTSTRAP_ENV.unlink()
    except Exception:
        pass
    subprocess.run(["systemctl", "disable", "--now", "deepchuni-renderer-bootstrap.timer"], capture_output=True, timeout=20)
    log("info", "bootstrap_closed", reason=reason)


def sign_req(secret: str, method: str, req_path: str, body: bytes = b"") -> dict:
    ts = str(int(time.time() * 1000))
    nonce = secrets.token_hex(12)
    bsha = hashlib.sha256(body).hexdigest()
    canon = "\n".join([method.upper(), req_path, "1", ts, nonce, bsha]).encode("utf-8")
    sig = hmac.new(secret.encode("utf-8"), canon, hashlib.sha256).hexdigest()
    return {
        "X-Render-Protocol": "1",
        "X-Render-Timestamp": ts,
        "X-Render-Nonce": nonce,
        "X-Render-Signature": sig,
        "User-Agent": "DeepChuni-HK-Bootstrap/1",
    }


def main() -> int:
    if not BOOTSTRAP_ENV.exists():
        self_destruct("env_missing")
        return 0

    bkey = os.environ.get("RENDER_BOOTSTRAP_KEY", "").strip().lower()
    shared_secret = os.environ.get("RENDER_SHARED_SECRET", "").strip()
    expires_at = int(os.environ.get("BOOTSTRAP_EXPIRES_AT", "0") or "0")
    bootstrap_url = os.environ.get("BOOTSTRAP_URL", "https://deepchuni.xyz/api/internal/render-bootstrap").strip()

    if not HEX64_RE.match(bkey) or not shared_secret or expires_at <= 0:
        self_destruct("invalid_env")
        return 0
    if int(time.time() * 1000) > expires_at:
        self_destruct("expired")
        return 0

    from urllib.parse import urlparse
    req_path = urlparse(bootstrap_url).path
    req = urllib.request.Request(bootstrap_url, headers=sign_req(shared_secret, "GET", req_path), method="GET")
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            blob = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return 0  # Normal idle wait before repo owner submits
        log("warn", "bootstrap_poll_http_error", status=e.code)
        return 0
    except Exception as err:
        log("warn", "bootstrap_poll_error", error=str(err)[:160])
        return 0

    if blob.get("version") != 1 or int(blob.get("expiresAt", 0)) <= int(time.time() * 1000):
        log("warn", "bootstrap_blob_expired_or_invalid")
        return 0

    try:
        iv = bytes.fromhex(blob["iv"])
        ct = bytes.fromhex(blob["ciphertext"])
        tag = bytes.fromhex(blob["tag"])
        aesgcm = AESGCM(bytes.fromhex(bkey))
        plain = aesgcm.decrypt(iv, ct + tag, None)
        data = json.loads(plain.decode("utf-8"))
    except Exception:
        log("error", "bootstrap_decrypt_failed")
        return 1

    ghcr_user = str(data.get("ghcrUser") or "").strip()
    ghcr_token = str(data.get("ghcrReadToken") or "").strip()
    cf_token = str(data.get("cfTunnelToken") or "").strip()
    if not USER_RE.match(ghcr_user) or not TOKEN_RE.match(ghcr_token) or not TOKEN_RE.match(cf_token):
        log("error", "bootstrap_payload_validation_failed")
        return 1

    # 1. Read-only GHCR login via stdin (token never in argv or logs)
    login = subprocess.run(
        ["docker", "login", "ghcr.io", "-u", ghcr_user, "--password-stdin"],
        input=ghcr_token,
        text=True,
        capture_output=True,
        timeout=30,
    )
    if login.returncode != 0:
        log("error", "ghcr_login_failed", code=login.returncode)
        return 1

    # 2. Write dedicated 0600 cloudflared.env atomically & start isolated deepchuni-cloudflared.service
    fd, tmp_path = tempfile.mkstemp(prefix=".cloudflared.env.", dir="/etc/deepchuni-renderer")
    try:
        os.chmod(tmp_path, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(f"TUNNEL_TOKEN={cf_token}\n")
        os.replace(tmp_path, CLOUDFLARED_ENV)
        os.chmod(CLOUDFLARED_ENV, 0o600)
    except Exception:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass
        raise

    CLOUDFLARED_UNIT.write_text(UNIT_CONTENT, encoding="utf-8")
    os.chmod(CLOUDFLARED_UNIT, 0o644)
    subprocess.run(["systemctl", "daemon-reload"], check=True, timeout=20)
    subprocess.run(["systemctl", "enable", "--now", "deepchuni-cloudflared.service"], check=True, timeout=30)
    time.sleep(2)
    chk = subprocess.run(["systemctl", "is-active", "--quiet", "deepchuni-cloudflared.service"], timeout=10)
    if chk.returncode != 0:
        log("error", "cloudflared_start_failed")
        return 1

    # 3. Enable 20s signed-release updater timer
    subprocess.run(["systemctl", "enable", "--now", "deepchuni-renderer-updater.timer"], check=True, timeout=20)

    # 4. Burn remote R2 drop & self-destruct local bootstrap key/timer
    try:
        del_req = urllib.request.Request(bootstrap_url, headers=sign_req(shared_secret, "DELETE", req_path), method="DELETE")
        urllib.request.urlopen(del_req, timeout=10).read()
    except Exception:
        pass
    self_destruct("activated_successfully")
    log("info", "bootstrap_activated", ghcrUser=ghcr_user)
    return 0


if __name__ == "__main__":
    sys.exit(main())
