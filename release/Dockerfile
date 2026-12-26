# Node.js のメジャーバージョンは .node-version と揃える
FROM node:24-slim AS builder
WORKDIR /build
COPY package.json package-lock.json ./
# --ignore-scripts は、git のないコンテナで prepare (lefthook install) が失敗するのを避けるため
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

# nginx は安定版 (stable) の系列を使う
FROM nginx:stable-alpine
COPY --from=builder /build/dist /usr/share/nginx/html
COPY ./nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
