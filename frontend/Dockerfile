FROM node:20-alpine AS deps

WORKDIR /app
COPY package.json package-lock.json* ./
COPY backend/package.json backend/package.json
COPY contracts/package.json contracts/package.json
COPY frontend/package.json frontend/package.json
RUN npm install --workspace frontend

FROM node:20-alpine

WORKDIR /app
COPY --from=deps /app/node_modules node_modules
COPY --from=deps /app/frontend/node_modules frontend/node_modules
COPY frontend frontend

WORKDIR /app/frontend
EXPOSE 5173
CMD ["npm", "run", "dev"]
