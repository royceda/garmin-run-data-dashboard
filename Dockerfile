FROM node:20-alpine
WORKDIR /app
# Copy package.json and install dependencies
COPY package.json .
RUN npm install
# Copy server files
COPY server/ ./server/
# Copy the rest of the project files needed
COPY . .
# Expose the API port
EXPOSE 8787
# Start the server
CMD ["node", "server/index.mjs"]
