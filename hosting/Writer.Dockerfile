FROM node:22-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3 curl ca-certificates ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY . .
RUN bash scripts/check.sh

FROM node:22-bookworm-slim
WORKDIR /app
COPY --from=build /src/writer-preview /app/writer-preview
COPY hosting/writer-server.cjs /app/writer-server.cjs
USER node
ENV NODE_ENV=production
CMD ["node", "/app/writer-server.cjs"]
