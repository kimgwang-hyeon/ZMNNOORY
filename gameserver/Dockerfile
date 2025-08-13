FROM node:24-alpine

WORKDIR /app

# 환경
ENV NODE_ENV=production \
    PORT=8080

# 의존성 설치 (레이어 캐시 최적화)
COPY package*.json ./
RUN npm ci --omit=dev

# 앱 소스 복사
COPY src ./src
COPY env.example ./env.example

# 앱 포트
EXPOSE 8080

# 실행
CMD ["node", "src/server.js"]


