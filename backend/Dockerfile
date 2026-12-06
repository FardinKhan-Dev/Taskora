# Dockerfile (Production)

# === STAGE 1: Builder ===
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json tsconfig.json .env.example ./
RUN npm ci

COPY src ./src
RUN npm run build
RUN npm prune --production

# === STAGE 2: Production ===
FROM node:22-alpine AS production

WORKDIR /usr/src/app

COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/src/templates ./src/templates
COPY --from=builder /usr/src/app/package.json ./package.json
COPY --from=builder /usr/src/app/.env.example ./.env.example

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "start"]