# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc,required=false npm ci --workspace=@dejavue/backend --include-workspace-root

FROM dependencies AS build
COPY backend/src backend/src
COPY backend/tsconfig.json backend/tsconfig.json
RUN npm run build:backend

FROM build AS tools
COPY backend/scripts backend/scripts
COPY backend/migrations backend/migrations
COPY backend/test backend/test
# Only the explicit seed command uses storefront fixtures.
COPY frontend/src/data frontend/src/data
COPY frontend/src/types frontend/src/types
COPY frontend/src/lib/productPricing.ts frontend/src/lib/productPricing.ts
COPY frontend/public/parfume frontend/public/parfume
RUN mkdir -p /app/backend/uploads && chown -R node:node /app/backend
WORKDIR /app/backend
USER node
CMD ["npm", "run", "db:migrate"]

FROM tools AS dev
CMD ["npm", "run", "start:dev"]

FROM node:22-bookworm-slim AS runtime-dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc,required=false npm ci --omit=dev --workspace=@dejavue/backend --include-workspace-root

FROM node:22-bookworm-slim AS production
ENV NODE_ENV=production
WORKDIR /app
COPY --from=runtime-dependencies /app/node_modules ./node_modules
COPY --from=runtime-dependencies /app/backend/package.json ./backend/package.json
COPY --from=runtime-dependencies /app/backend/node_modules ./backend/node_modules
COPY --from=build /app/backend/dist ./backend/dist
RUN mkdir -p /app/backend/uploads && chown node:node /app/backend/uploads
WORKDIR /app/backend
USER node
EXPOSE 4070
CMD ["node", "dist/main.js"]
