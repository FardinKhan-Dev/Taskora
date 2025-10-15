# Dockerfile (Production)

# === STAGE 1: Builder ===
# Uses a full Node environment to install dependencies
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Install ONLY production dependencies to keep the final image smaller
RUN npm install --only=production

# Copy all source code
COPY . .

# Run any necessary build steps (e.g., if you had TypeScript to compile)
# RUN npm run build

# === STAGE 2: Production ===
# Uses a minimal base image for security and size
FROM node:20-alpine AS production

# Set the working directory
WORKDIR /usr/src/app

# Copy only the necessary files from the builder stage:
# 1. node_modules (production dependencies only)
COPY --from=builder /usr/src/app/node_modules ./node_modules
# 2. Source code (built or raw JS)
COPY --from=builder /usr/src/app/backend ./backend
COPY --from=builder /usr/src/app/package.json ./package.json
COPY --from=builder /usr/src/app/.env.example ./.env.example

# Set the environment variable to ensure production optimizations
ENV NODE_ENV=production

# The port the application listens on
EXPOSE 3000

# Command to run the production build using the standard 'start' script
CMD ["npm", "start"]