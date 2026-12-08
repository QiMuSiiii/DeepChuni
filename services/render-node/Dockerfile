# DeepChuni Persistent Chromium Render Service (linux/amd64)
# Slim single-Chromium layered build optimized for 12 Mbps links & constrained VPS disks:
#   - Uses node:22.14.0-bookworm-slim + Playwright chromium-headless-shell ONLY (no Firefox/WebKit bloat)
#   - Layer 1 (base OS + Node 22 + CJK/Serif/Emoji/Symbol fonts + Chromium headless shell + uid 10001):
#       changes only on explicit browser/security bumps
#   - Layer 2 (playwright-core pinned dependency): changes only when package.json changes
#   - Layer 3 (dist/render/static-assets: theme art/official fonts/rank icons ~13.5 MB)
#   - Layer 4 (services/render-node/*.mjs + src/render-registry.js ~45 KB)
#   - Layer 5 (TOP - dist/render/app: render-bundle.js + shell + fonts.css ~740 KB raw / ~230 KB gzip)
# Ordinary template/theme-code edits invalidate ONLY Layer 5 (< 1 MB delta download).

ARG NODE_IMAGE=node:22.14.0-bookworm-slim

FROM ${NODE_IMAGE} AS builder
WORKDIR /build
COPY VERSION.json package.json ./
COPY scripts/compose.mjs ./scripts/compose.mjs
COPY src ./src
COPY services/render-node ./services/render-node
RUN node scripts/compose.mjs

FROM ${NODE_IMAGE} AS runtime
ARG RENDER_IMAGE_DIGEST=unknown
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    RENDER_HOST=0.0.0.0 \
    RENDER_PORT=18080 \
    RENDER_APP_DIR=/app/render/app \
    RENDER_STATIC_DIR=/app/render/static-assets \
    RENDER_REGISTRY_PATH=/app/src/render-registry.js \
    RENDER_DATA_DIR=/data/assets \
    RENDER_SEED_SRC_DIR= \
    RENDER_JACKETS_DIR= \
    RENDER_JACKET_MANIFEST_PATH= \
    RENDER_IMAGE_DIGEST=${RENDER_IMAGE_DIGEST} \
    CHROMIUM_SANDBOX=1 \
    ASSET_SYNC_RATE_LIMIT_KBPS=512

# Layer 1: Pinned CJK Sans/Serif + Emoji + Symbol fonts & unprivileged user (uid 10001)
RUN apt-get update && apt-get install -y --no-install-recommends \
      fontconfig \
      fonts-noto-cjk \
      fonts-noto-color-emoji \
      fonts-symbola \
      ca-certificates \
    && fc-cache -f \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 deepchuni \
    && useradd --uid 10001 --gid 10001 --create-home --shell /usr/sbin/nologin deepchuni \
    && mkdir -p /app/service /app/src /app/render/app /app/render/static-assets /data/assets /ms-playwright \
    && chown -R 10001:10001 /app /data/assets

# Layer 2: Pinned playwright-core + ONLY chromium-headless-shell (zero Firefox/WebKit bloat)
WORKDIR /app/service
COPY services/render-node/package.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund \
    && ./node_modules/.bin/playwright-core install --with-deps chromium-headless-shell \
    && npm cache clean --force \
    && rm -rf /var/lib/apt/lists/* /root/.npm /tmp/* \
    && chmod -R a+rX /ms-playwright

# Layer 3: Low-frequency bundled theme art, official fonts & rank/lamp icons (~13.5 MB)
COPY --from=builder --chown=10001:10001 /build/dist/render/static-assets /app/render/static-assets

# Layer 4: Render service daemon scripts & SSOT registry (~45 KB)
COPY --chown=10001:10001 src/render-registry.js /app/src/render-registry.js
COPY --chown=10001:10001 services/render-node/*.mjs /app/service/

# Layer 5 (TOP): High-frequency lean render bundle & shell (~230 KB gzip delta!)
COPY --from=builder --chown=10001:10001 /build/dist/render/app /app/render/app

USER 10001:10001
EXPOSE 18080

HEALTHCHECK --interval=15s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:18080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "/app/service/server.mjs"]
