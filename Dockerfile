FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
RUN apk add --no-cache su-exec
COPY --chmod=755 docker-entrypoint.sh /usr/local/bin/entree
COPY --from=build /app ./
# Seuls la base, les fichiers officiels et le cache de Next sont modifiables.
RUN mkdir -p data .next/cache && chown -R node:node data .next/cache
# Démarre en root le temps d'ajuster les droits, puis « entree » quitte root.
ENTRYPOINT ["entree"]
VOLUME /app/data
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-H", "0.0.0.0"]
