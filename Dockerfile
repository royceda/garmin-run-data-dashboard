# Multi-stage build for Stride Running Dashboard
# Stage 1: Build frontend with Vite
FROM node:20-alpine AS frontend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Build backend
FROM node:20-alpine AS backend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server/ ./server/

# Stage 3: Production image with Nginx for frontend + Node for API
FROM nginx:alpine AS production
WORKDIR /app

# Copy Nginx config
COPY nginx.conf /etc/nginx/nginx.conf

# Copy frontend build
COPY --from=frontend-builder /app/dist /usr/share/nginx/html

# Copy backend
COPY --from=backend-builder /app/node_modules ./node_modules
COPY --from=backend-builder /app/server ./server
COPY --from=backend-builder /app/package.json ./package.json

# Create startup script
RUN echo '#!/bin/sh\nnode server/index.mjs &\nnginx -g "daemon off;"' > /start.sh && chmod +x /start.sh

EXPOSE 80 8787
CMD ["/start.sh"]