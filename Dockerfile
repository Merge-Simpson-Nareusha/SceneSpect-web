FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL
RUN VITE_API_BASE_URL="$VITE_API_BASE_URL" npm run build

FROM nginx:alpine AS runtime

ENV NGINX_ENVSUBST_FILTER=^VITE_API_BASE_URL$
COPY deploy/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
