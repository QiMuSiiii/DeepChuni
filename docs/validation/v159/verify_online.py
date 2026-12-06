"""Read-only production comparison against the locally verified v159 data."""
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


ROOT = Path(__file__).resolve().parents[3]
read = lambda name: json.loads((ROOT / name).read_text(encoding="utf-8"))
build = read("build-info.json")
intel = read("src/song-intel158.json")
guide = read("src/trophy-guide158.json")
assert build["version"] == "v159"
assets = {"song-intel-index158": intel["index"], "trophy-guide158": guide}
assets.update({"song-intel-chunk158-" + key: records for key, records in intel["chunks"].items()})


def get(url):
    with requests.Session() as session:
        session.mount("https://", HTTPAdapter(max_retries=Retry(total=3, backoff_factor=1, status_forcelist=[502,503,504])))
        response = session.get(url, timeout=35)
        response.raise_for_status()
        return response


def verify(domain):
    assert get(domain + "/api/build").json() == build
    assert get(domain + "/healthz").status_code == 200
    def compare(name):
        rev = build["trophyGuideRevision" if name == "trophy-guide158" else "songIntelRevision"]
        resp = get(domain + "/asset/" + name + "?v=" + rev)
        assert resp.json() == assets[name], (domain, name)
        return name, hashlib.sha256(resp.content).hexdigest()
    with ThreadPoolExecutor(max_workers=3) as pool:
        return dict(pool.map(compare, assets))


result = {domain: verify(domain) for domain in ("https://deepchuni.xyz", "https://deepchuni.qimusi.workers.dev")}
assert len(set(tuple(data.values()) for data in result.values())) == 1
report = {"verifiedAt": datetime.now(timezone.utc).isoformat(), "build": build, "dataSHA256": result,
          "indexRows": intel["index"]["count"], "detailIds": sum(map(len,intel["chunks"].values())),
          "trophies": guide["count"], "special": sum(it["r"] == "special" for it in guide["items"])}
Path(__file__).with_name("online-check.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
print("Verified build, health and all", len(assets), "JSON assets on each production domain.")
