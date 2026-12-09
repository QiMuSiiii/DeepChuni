#!/usr/bin/env python3
"""DeepChuni HK Host Single-Container Signed Release Updater (Zero-Dependency Python 3.12+).

Host owner audits and copies this script to /usr/local/lib/deepchuni-updater/updater.py.
The host NEVER auto-executes scripts directly from GitHub.

Lifecycle (2C/4GB single-container strategy protecting NapCat & NoneBot):
  1. Fetch & HMAC-SHA256 verify signed desired.json (strictly immutable @sha256:<64-hex> only).
  2. Pre-pull candidate image while existing container keeps serving (zero download downtime).
  3. Gracefully drain active task via POST /internal/drain, then stop/remove old container.
  4. Start candidate container (non-root 10001, --read-only, 1.0 CPU, 1536m RAM, isolated net).
  5. Verify /readyz (renderRevision + browserAlive) AND execute real JPEG render self-check.
  6. If self-check fails, automatically roll back to previous immutable digest.
  7. Remove ONLY older deepchuni-renderer image refs recorded by this updater (NEVER global prune).
"""

import hashlib
import hmac
import json
import os
import re
import secrets
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

DIGEST_RE = re.compile(r"^sha256:[a-f0-9]{64}$")
HEX64_RE = re.compile(r"^[a-f0-9]{64}$")
HEX128_RE = re.compile(r"^[a-f0-9]{128}$")


def cfg_env(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()


CFG = {
    "desired_url": cfg_env("RENDER_DESIRED_MANIFEST_URL"),
    "public_keys": [k.lower() for k in [cfg_env("RENDER_MANIFEST_PUBLIC_KEY"), cfg_env("RENDER_MANIFEST_PUBLIC_KEY_NEXT")] if k],
    "allowed_repo": cfg_env("RENDER_ALLOWED_IMAGE_REPO", "ghcr.io/qimusiiii/deepchuni-renderer"),
    "container_name": cfg_env("RENDER_CONTAINER_NAME", "deepchuni-renderer"),
    "docker_network": cfg_env("RENDER_DOCKER_NETWORK", "deepchuni-render-net"),
    "bind_host": cfg_env("RENDER_BIND_HOST", "127.0.0.1"),
    "bind_port": int(cfg_env("RENDER_BIND_PORT", "18080")),
    "cpus": cfg_env("RENDER_CONTAINER_CPUS", "2.0"),
    "cpu_shares": cfg_env("RENDER_CONTAINER_CPU_SHARES", "256"),
    "memory": cfg_env("RENDER_CONTAINER_MEMORY", "1536m"),
    "shm_size": cfg_env("RENDER_CONTAINER_SHM", "256m"),
    "pids_limit": cfg_env("RENDER_CONTAINER_PIDS", "256"),
    "oom_adj": cfg_env("RENDER_CONTAINER_OOM_ADJ", "500"),
    "data_host_dir": cfg_env("RENDER_DATA_HOST_DIR", "/var/lib/deepchuni-renderer/assets"),
    "state_dir": cfg_env("RENDER_STATE_DIR", "/var/lib/deepchuni-renderer/state"),
    "container_env_file": cfg_env("RENDER_CONTAINER_ENV_FILE", "/etc/deepchuni-renderer/container.env"),
    "shared_secret": cfg_env("RENDER_SHARED_SECRET"),
    "extra_mounts": cfg_env("RENDER_EXTRA_MOUNTS", ""),
}


def log(level: str, event: str, **extra):
    payload = {"ts": datetime.now(timezone.utc).isoformat(), "level": level, "event": event, **extra}
    print(json.dumps(payload, ensure_ascii=False), flush=True)


def canonical_manifest(manifest: dict) -> str:
    rest = {k: v for k, v in manifest.items() if k != "signature"}
    return json.dumps(rest, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def verify_manifest(manifest: dict):
    if not isinstance(manifest, dict) or manifest.get("schema") != 1:
        raise RuntimeError("Invalid manifest schema")
    digest = str(manifest.get("imageDigest") or "")
    if not DIGEST_RE.match(digest):
        raise RuntimeError("Invalid immutable imageDigest")
    expected_ref = f"{CFG['allowed_repo']}@{digest}"
    if manifest.get("imageRef") != expected_ref:
        raise RuntimeError(f"Untrusted imageRef: expected {expected_ref}")
    sig = str(manifest.get("signature") or "").strip().lower()
    if not HEX128_RE.match(sig):
        raise RuntimeError("Missing or malformed Ed25519 signature (expected 128-hex)")
    canonical = canonical_manifest(manifest).encode("utf-8")
    sig_bytes = bytes.fromhex(sig)
    matched = False
    for pub_hex in CFG["public_keys"]:
        if not HEX64_RE.match(pub_hex):
            continue
        try:
            Ed25519PublicKey.from_public_bytes(bytes.fromhex(pub_hex)).verify(sig_bytes, canonical)
            matched = True
            break
        except Exception:
            continue
    if not matched:
        raise RuntimeError("Manifest Ed25519 signature verification failed")


def sign_internal_req(method: str, req_path: str, body: bytes = b"") -> dict:
    ts = str(int(time.time() * 1000))
    nonce = secrets.token_hex(12)
    body_sha = hashlib.sha256(body).hexdigest()
    canonical = "\n".join([method.upper(), req_path, "1", ts, nonce, body_sha]).encode("utf-8")
    sig = hmac.new(CFG["shared_secret"].encode("utf-8"), canonical, hashlib.sha256).hexdigest()
    return {
        "X-Render-Protocol": "1",
        "X-Render-Timestamp": ts,
        "X-Render-Nonce": nonce,
        "X-Render-Signature": sig,
    }


def docker_run(args: list[str], timeout: int = 120) -> str:
    proc = subprocess.run(["docker", *args], capture_output=True, text=True, timeout=timeout)
    if proc.returncode != 0:
        raise RuntimeError(f"docker {' '.join(args[:3])} failed ({proc.returncode}): {proc.stderr.strip()[:300]}")
    return proc.stdout.strip()


def read_state() -> dict:
    p = Path(CFG["state_dir"]) / "state.json"
    if not p.exists():
        return {"current": None, "previous": None, "failedDigests": [], "knownImages": []}
    return json.loads(p.read_text("utf-8"))


def write_state(state: dict):
    sdir = Path(CFG["state_dir"])
    sdir.mkdir(parents=True, exist_ok=True)
    p = sdir / "state.json"
    tmp = sdir / f"state.json.tmp.{os.getpid()}"
    tmp.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
    os.chmod(tmp, 0o600)
    tmp.replace(p)


def http_request(url: str, method: str = "GET", headers: dict | None = None, body: bytes | None = None, timeout: int = 15):
    req = urllib.request.Request(url, data=body, headers=headers or {}, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.status, dict(resp.headers), resp.read()


def drain_and_stop_existing():
    if CFG["shared_secret"]:
        url = f"http://{CFG['bind_host']}:{CFG['bind_port']}/internal/drain?timeoutMs=25000"
        try:
            http_request(url, method="POST", headers=sign_internal_req("POST", "/internal/drain", b""), body=b"", timeout=28)
        except Exception:
            pass
    subprocess.run(["docker", "rm", "-f", CFG["container_name"]], capture_output=True, timeout=30)


def start_container(entry: dict):
    cmd = [
        "run", "-d",
        "--name", CFG["container_name"],
        "--restart", "unless-stopped",
        "--network", CFG["docker_network"],
        "--publish", f"{CFG['bind_host']}:{CFG['bind_port']}:18080",
        "--user", "10001:10001",
        "--read-only",
        "--tmpfs", "/tmp:rw,noexec,nosuid,size=128m",
        "--mount", f"type=bind,source={CFG['data_host_dir']},target=/data/assets",
        "--env-file", CFG["container_env_file"],
        "-e", f"RENDER_IMAGE_DIGEST={entry['imageDigest']}",
        "--cpus", CFG["cpus"],
        "--cpu-shares", CFG["cpu_shares"],
        "--memory", CFG["memory"],
        "--memory-swap", CFG["memory"],
        "--shm-size", CFG["shm_size"],
        "--pids-limit", CFG["pids_limit"],
        "--oom-score-adj", CFG["oom_adj"],
        "--cap-drop=ALL",
        "--security-opt", "no-new-privileges:true",
        "--log-driver", "json-file",
        "--log-opt", "max-size=10m",
        "--log-opt", "max-file=3",
    ]
    if CFG["extra_mounts"]:
        for m in CFG["extra_mounts"].split(";"):
            m = m.strip()
            if m:
                cmd.extend(["--mount", m])
    cmd.append(entry["imageRef"])
    docker_run(cmd, timeout=30)


def verify_candidate(entry: dict) -> dict:
    base = f"http://{CFG['bind_host']}:{CFG['bind_port']}"
    deadline = time.time() + 35
    ready_json = None
    while time.time() < deadline:
        try:
            headers = sign_internal_req("GET", "/readyz", b"") if CFG["shared_secret"] else {}
            status, _, raw = http_request(f"{base}/readyz", headers=headers, timeout=3)
            if status == 200:
                data = json.loads(raw.decode("utf-8"))
                if data.get("ready") and data.get("browserAlive"):
                    ready_json = data
                    break
        except Exception:
            pass
        time.sleep(1.5)
    if not ready_json:
        raise RuntimeError("Candidate /readyz did not become ready within 35s")
    if ready_json.get("renderRevision") != entry.get("renderRevision"):
        raise RuntimeError(f"renderRevision mismatch: live={ready_json.get('renderRevision')}, expected={entry.get('renderRevision')}")
    if CFG["shared_secret"]:
        body = json.dumps({"spec": {"kind": "help", "group": True, "theme": "xvx", "region": "cn", "version": 24527}}).encode("utf-8")
        headers = {"Content-Type": "application/json", **sign_internal_req("POST", "/v1/render", body)}
        status, _, img = http_request(f"{base}/v1/render", method="POST", headers=headers, body=body, timeout=20)
        if status != 200 or len(img) < 6000 or img[:2] != b"\xff\xd8":
            raise RuntimeError(f"Self-check render returned invalid JPEG (status={status}, bytes={len(img)})")
    return ready_json


def prune_owned_old_images(state: dict):
    """Remove ONLY older images recorded by this updater not in {current, previous}. NEVER global prune."""
    keep: set[str] = set()
    for slot in ("current", "previous"):
        ref = (state.get(slot) or {}).get("imageRef")
        if isinstance(ref, str) and ref:
            keep.add(ref)
    remaining: list[str] = []
    prefix = f"{CFG['allowed_repo']}@sha256:"
    for ref in state.get("knownImages", []):
        if ref in keep:
            remaining.append(ref)
            continue
        if not str(ref).startswith(prefix):
            continue
        subprocess.run(["docker", "image", "rm", ref], capture_output=True, timeout=30)
    state["knownImages"] = sorted(set(remaining) | keep)


def load_desired_manifest() -> dict:
    url = CFG["desired_url"]
    if url.startswith("file://"):
        return json.loads(Path(url[7:]).read_text("utf-8"))
    headers = {"Cache-Control": "no-cache", "User-Agent": "DeepChuni-HK-Updater/1"}
    if CFG["shared_secret"] and "/api/internal/render-releases/" in url:
        from urllib.parse import urlparse
        parsed_path = urlparse(url).path
        headers.update(sign_internal_req("GET", parsed_path, b""))
    _, _, raw = http_request(url, headers=headers, timeout=10)
    return json.loads(raw.decode("utf-8"))


def main() -> int:
    if not CFG["desired_url"] or not CFG["public_keys"]:
        raise RuntimeError("RENDER_DESIRED_MANIFEST_URL and RENDER_MANIFEST_PUBLIC_KEY are required")
    state = read_state()
    desired = load_desired_manifest()
    verify_manifest(desired)

    cur = state.get("current") or {}
    if cur.get("imageDigest") == desired["imageDigest"]:
        log("info", "already_converged", imageDigest=desired["imageDigest"])
        return 0
    if desired["imageDigest"] in state.get("failedDigests", []):
        log("warn", "skip_failed_digest", imageDigest=desired["imageDigest"])
        return 0

    pull_timeout = max(180, int(desired.get("recommendedReadyTimeoutSec") or 300))
    t_pull0 = time.time()
    log("info", "pull_start", imageRef=desired["imageRef"], layerClass=desired.get("layerClass"))
    docker_run(["pull", desired["imageRef"]], timeout=pull_timeout)
    pull_ms = int((time.time() - t_pull0) * 1000)
    state["knownImages"] = sorted(set(state.get("knownImages", [])) | {desired["imageRef"]})

    rollback_target = state.get("current")
    t_sw0 = time.time()
    drain_and_stop_existing()
    try:
        start_container(desired)
        verify_candidate(desired)
        switch_ms = int((time.time() - t_sw0) * 1000)
        if rollback_target:
            state["previous"] = rollback_target
        state["current"] = {
            "releaseId": desired.get("releaseId"),
            "version": desired.get("version"),
            "imageDigest": desired["imageDigest"],
            "imageRef": desired["imageRef"],
            "renderRevision": desired["renderRevision"],
            "activatedAt": datetime.now(timezone.utc).isoformat(),
        }
        prune_owned_old_images(state)
        write_state(state)
        log("info", "rollout_success", releaseId=desired.get("releaseId"), renderRevision=desired["renderRevision"], pullMs=pull_ms, switchMs=switch_ms)
        return 0
    except Exception as err:
        log("error", "rollout_failed_rolling_back", error=str(err), imageDigest=desired["imageDigest"])
        failed = [d for d in state.get("failedDigests", []) if d != desired["imageDigest"]][-9:]
        failed.append(desired["imageDigest"])
        state["failedDigests"] = failed
        subprocess.run(["docker", "rm", "-f", CFG["container_name"]], capture_output=True, timeout=30)
        if rollback_target and rollback_target.get("imageRef"):
            start_container(rollback_target)
            verify_candidate(rollback_target)
            log("warn", "rollback_restored", imageRef=rollback_target["imageRef"], renderRevision=rollback_target.get("renderRevision"))
        write_state(state)
        return 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        log("error", "updater_fatal", error=str(exc))
        sys.exit(1)
