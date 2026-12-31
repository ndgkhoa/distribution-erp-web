FROM oven/bun:1.3.11-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
ENV VITE_API_MODE=http
RUN bun run build:bundle

FROM oven/bun:1.3.11-alpine AS runtime-dependencies
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts --production

FROM nginxinc/nginx-unprivileged:1.31.7-alpine AS web
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
HEALTHCHECK --interval=10s --timeout=3s CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1

FROM node:24.24-alpine AS mock-api
WORKDIR /app
ENV NODE_ENV=production
COPY --from=runtime-dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY kernel ./kernel
COPY mock-api ./mock-api
USER node
EXPOSE 9090
HEALTHCHECK --interval=10s --timeout=3s CMD wget -qO /dev/null http://127.0.0.1:9090/v1/health || exit 1
CMD ["node", "mock-api/server.ts"]
