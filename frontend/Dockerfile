FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY src src
RUN npm run build && mkdir -p node_modules/.vite-temp && chown node:node node_modules/.vite-temp
USER node
CMD ["./node_modules/.bin/vite","preview","--host","0.0.0.0","--strictPort"]
