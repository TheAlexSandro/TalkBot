FROM node:22-alpine AS base
WORKDIR /app

# install semua dependency (termasuk dev) untuk build
FROM base AS build
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# image akhir: hanya dependency production + hasil build
FROM base AS runner
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist

USER node
CMD ["node", "dist/index.js"]