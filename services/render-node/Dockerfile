# DeepChuni Persistent Chromium Render Service (linux/amd64)
# Layer layout is explicitly ordered for 12 Mbps low-bandwidth incremental pulls:
#   Layer 1 (base + Chromium + CJK/Serif/Emoji/Symbol fonts): changes only on browser/security updates
#   Layer 2 (Node deps): changes only when package-lock.json changes
#   Layer 3 (static theme art/fonts/icons): changes only when bundled visual assets change
#   Layer 4 (render-node service scripts): ~40 KB
#   Layer 5 (TOP - lean render-bundle.js + shell + fonts.css): ~750 KB raw (~200 KB compressed)
# Normal template/theme-code edits invalidate ONLY Layer 5 (< 1 MB delta download).

ARG NODE_BUILDER_IMAGE=node:22.14.0-bookworm-slim
# Pin base Playwright runtime to the EXACT playwright-core version in services/render-node/package.json.
# Security/browser updates bump BASE_IMAGE + playwright-core independently via dedicated update PR.
ARG BASE_IMAGE=mcr.microsoft.com/playwright:v1.62.1-noble

FROM --platform=linux/amd64 ${NODE_BUILDER_IMAGE} AS builder
WORKDIR /build
COPY VERSION.json package.json ./
COPY scripts/compose.mjs ./scripts/compose.mjs
COPY src ./src
COPY services/render-node ./services/render-node
RUN node scripts/compose.mjs

FROM --platform=linux/amd64 ${BASE_IMAGE} AS runtime
ARG RENDER_IMAGE_DIGEST=unknown
ENV NODE_ENV=production \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 \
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
      fonts-noto-cjk \
      fonts-noto-cjk-extra \
      fonts-noto-color-emoji \
      fonts-symbola \
      ca-certificates \
    && fc-cache -f \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 deepchuni \
    && useradd --uid 10001 --gid 10001 --create-home --shell /usr/sbin/nologin deepchuni \
    && mkdir -p /app/service /app/src /app/render/app /app/render/static-assets /data/assets \
    && chown -R 10001:10001 /app /data/assets

# Layer 2: Minimal Node runtime dependencies (reuses Playwright Chromium installed in base image)
WORKDIR /app/service
COPY services/render-node/package.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# Layer 3: Low-frequency bundled theme art, official fonts & rank/lamp icons
COPY --from=builder --chown=10001:10001 /build/dist/render/static-assets /app/render/static-assets

# Layer 4: Render service daemon scripts & SSOT registry (~40 KB)
COPY --chown=10001:10001 src/render-registry.js /app/src/render-registry.js
COPY --chown=10001:10001 services/render-node/*.mjs /app/service/

# Layer 5 (TOP): High-frequency lean render bundle & shell (~200 KB compressed delta!)
COPY --from=builder --chown=10001:10001 /build/dist/render/app /app/render/app

USER 10001:10001
EXPOSE 18080

HEALTHCHECK --interval=15s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:18080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "/app/service/server.mjs"]
