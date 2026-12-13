FROM node:24-bookworm AS build
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build
RUN npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app /app
RUN mkdir -p storage && chown node:node storage
USER node
EXPOSE 3000
CMD ["sh", "-ec", "npm run db:setup && exec npm start"]
