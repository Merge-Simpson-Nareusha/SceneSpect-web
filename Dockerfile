FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL
ARG VITE_MEDIA_BASE_URL
ARG FUSION_UPLOAD_TIMEOUT_SECONDS=7200
# 브라우저와 nginx에 동일한 초 단위 값만 사용합니다.
RUN case "$FUSION_UPLOAD_TIMEOUT_SECONDS" in ""|0*|*[!0-9]*) exit 1 ;; esac && \
    test "$FUSION_UPLOAD_TIMEOUT_SECONDS" -le 2147483 && \
    sed -i "s/__FUSION_UPLOAD_TIMEOUT_SECONDS__/$FUSION_UPLOAD_TIMEOUT_SECONDS/g" deploy/nginx.conf && \
    VITE_FUSION_UPLOAD_TIMEOUT_SECONDS="$FUSION_UPLOAD_TIMEOUT_SECONDS" npm run build

FROM nginx:alpine AS runtime

COPY --from=build /app/deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx-log-format.conf /etc/nginx/conf.d/00-log-format.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
