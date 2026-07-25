# Dev image: hot-reloading server, source mounted as a volume by
# docker-compose.yml. Not intended for production use.
FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

USER node

EXPOSE 3000

CMD ["npm", "run", "dev"]
