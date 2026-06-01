# Stage 1: Build the client
FROM node:18-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

# Stage 2: Setup the server and serve the client
FROM node:18-alpine
WORKDIR /app
COPY server/package*.json ./
RUN npm install
COPY server/ ./

# Copy the built client to the server's public folder
COPY --from=client-builder /app/client/dist ./public/client

# Create uploads directory
RUN mkdir -p public/uploads

EXPOSE 5000

CMD ["node", "server.js"]
