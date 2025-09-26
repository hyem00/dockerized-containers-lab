# 빌드 스테이지
FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
RUN npm run build

# 최종 이미지 스테이지
FROM nginx:alpine

# 빌드된 파일들을 Nginx의 기본 웹 루트로 복사
COPY --from=builder /app/dist /usr/share/nginx/html

# 80번 포트 노출
EXPOSE 80

# Nginx 시작 명령
CMD ["nginx", "-g", "daemon off;"]