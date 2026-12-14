# Standalone multiplayer relay image.
FROM node:22-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --prod --frozen-lockfile
COPY server ./server
ENV HOST=0.0.0.0
ENV PORT=3100
EXPOSE 3100
CMD ["pnpm", "multiplayer:server"]
