# Development image for the Sogo React front-end.
FROM node:20-alpine

ARG UID=1000
ARG GID=1000

# Reuse the "node" user, aligned on the host uid/gid so mounted files stay editable.
RUN apk add --no-cache shadow \
 && groupmod -o -g ${GID} node && usermod -o -u ${UID} -g ${GID} node \
 && mkdir -p /app/node_modules && chown -R node:node /app

USER node
WORKDIR /app

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY --chown=node:node . .

EXPOSE 5173
CMD ["sh", "-c", "npm ci --no-audit --no-fund --prefer-offline >/dev/null && npm run dev"]
