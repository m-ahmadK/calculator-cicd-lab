FROM node:24.21.0-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src/ ./src/
ENV PORT=8080
USER node
EXPOSE 8080
CMD ["node", "src/server.mjs"]
