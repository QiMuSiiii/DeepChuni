# Account and data-source setup

The public site has its own username/password account system, as requested. It does not require a ChatGPT account. D1 holds users, hashed passwords, hashed session tokens, encrypted LXNS authorizations, score snapshots, OAuth state, and voluntary sample contributions. Each source is authorized against the signed-in owner on the server.

Production configuration lives in Sites runtime settings, never the source manifest:

- `DATA_KEY`: 64 hexadecimal characters, configured as a secret. AES-GCM encrypts saved data-source credentials. Preserve this value across deployments; changing it makes existing authorizations require rebinding.
- `LXNS_CATALOG_VERSION`: current national-server data version, currently `24000`. This is independent of the X-VERSE-X visual theme. The bundled fallback is a response fetched explicitly with `version=24000&notes=true` on 2026-10-27.
- `LXNS_CLIENT_ID`: obtained by registering an application with LXNS. Register the exact callback `https://chuni-overpower-console.creamisle22.chatgpt.site/oauth/lxns/callback`. The site implements Authorization Code + PKCE S256, state validation, read_player scope, encrypted refresh tokens and refresh rotation. A confidential application may also need `LXNS_CLIENT_SECRET`. Until registered, the interface explicitly offers personal API-token binding instead.
- `QQ_CLIENT_ID`, `QQ_CLIENT_SECRET`: QQ Connect application configuration. Register the exact callback `https://chuni-overpower-console.creamisle22.chatgpt.site/oauth/qq/callback`. QQ numbers entered in account settings are contact/profile data, not verified identity. Only a successful QQ OAuth callback creates an identity association. QQ numbers are never sufficient to log in or claim another account.

Sources: https://maimai.lxns.net/docs/oauth-guide and https://maimai.lxns.net/docs/api/chunithm .

## Scope and data rules

The homepage's game OP percentage and possession background use `player.over_power_progress` (0–100) and `player.rating_possession` directly when available. Numeric Rating colors are independent. The default local purple/black Personal OP is explicitly an estimate with one earned maximum and one independent theoretical maximum per song. Filtered chart Category OP preserves every selected chart. Neither is silently presented as the game's full total.

Version trophies use the supplied `required.songs`, difficulty list, rank or full_combo conditions from the actual trophy API. Spirit, Tribute and Legend are progress estimates, not claims that a player owns a trophy. The currently equipped trophy uses the returned player trophy.

The original standalone possession PNG backgrounds could not be downloaded from the current upstream NET servers. The UI uses corresponding light color treatments with the authoritative possession field. Real character-level frames remain separate assets. See profile-assets.json for the resource status and original URLs.

Community statistics include only explicitly submitted complete sources, deduplicate by a server-side salted player key, isolate data versions and Rating bands, and hide chart-level output below five samples. Submitting is optional and samples can be withdrawn; deleting their source cascades removal. Initial sample counts are real zeroes, without seeded players.

## Validation

`npm run build`, `npm run validate`, and `npm test` check packaging, score/OP boundaries, category unions/intersections, B30/N20 grouping, inverse targets, all-difficulty trophy rules, constant changes, local pinyin, password/session handling, encrypted source storage, source-owner isolation, OAuth invalid-state/config behavior and sample aggregation/withdrawal. External calls in account tests use deterministic fixtures; they do not prove successful live-player authorization or a mainland-China network path.

The Node preview uses a local SQLite adapter with the same migration SQL. The deployed database is provisioned through the Sites D1 binding and journaled migrations.
