FROM node:22-alpine AS base
WORKDIR /app
ENV NODE_ENV=production

# install dependency dulu (cache layer)
FROM base AS deps
COPY package*.json ./
RUN npm ci

# build TypeScript (hapus stage ini kalau jalan langsung pakai tsx)
FROM deps AS build
COPY . .
RUN npm run build

# image akhir: hanya dependency production + hasil build
FROM base AS runner
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist

USER node
CMD ["node", "dist/index.js"]