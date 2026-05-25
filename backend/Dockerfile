FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY backend/package.json backend/package.json
COPY contracts/package.json contracts/package.json
COPY frontend/package.json frontend/package.json

RUN npm install --workspace backend

COPY backend backend

WORKDIR /app/backend

EXPOSE 4000

CMD ["npm", "run", "start"]
