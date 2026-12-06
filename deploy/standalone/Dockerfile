FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node package.json server.mjs app.mjs admin.mjs db.mjs social-bucket100.mjs jacket-assets90.mjs admin-console.mjs admin-assets.mjs admin-score-domain.mjs admin-song-names.mjs ./
COPY --chown=node:node drizzle ./drizzle
COPY --chown=node:node public ./public
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["node", "server.mjs"]
