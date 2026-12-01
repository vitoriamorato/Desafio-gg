# Etapa 1: gera o site estático (pasta dist) com Node.
FROM node:lts-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2: só o Caddy servindo os arquivos prontos. Node e node_modules ficam de fora da imagem final.
FROM caddy:2-alpine
WORKDIR /srv
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist ./dist
EXPOSE 3000
