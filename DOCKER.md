# Docker Deployment Guide

This guide explains how to run your Next.js Cognito Authentication application in Docker.

## Prerequisites

- Docker installed and running
- Docker Compose installed
- Your environment variables configured

## Quick Start

### 1. Prepare Environment Variables

Copy and update the environment file:

```bash
cp .env.docker .env.docker.local
```

Edit `.env.docker.local` with your actual Cognito and authentication details:

```env
BETTER_AUTH_SECRET=your_better_auth_secret
COGNITO_CLIENT_ID=your_cognito_client_id
COGNITO_CLIENT_SECRET=your_cognito_client_secret
COGNITO_DOMAIN=https://your_region.auth.your_region.amazoncognito.com
COGNITO_REGION=us-west-2
COGNITO_USER_POOL_ID=your_user_pool_id
```

### 2. Build and Run with Docker Compose

Start all services (Next.js app + MongoDB):

```bash
docker-compose up --build
```

Or run in detached mode:

```bash
docker-compose up -d --build
```

### 3. Access the Application

- **Next.js App**: http://localhost:3000
- **MongoDB**: localhost:27017

## Docker Commands

### Build the Docker Image

```bash
docker build -t nextjs-cognito-app .
```

### Run Container Standalone

```bash
docker run -p 3000:3000 \
  --env-file .env.docker.local \
  --name nextjs-app \
  nextjs-cognito-app
```

### View Container Logs

```bash
docker-compose logs -f app
```

### Stop Services

```bash
docker-compose down
```

### Remove Everything (including volumes)

```bash
docker-compose down -v
```

## Environment Variables

The following environment variables are required in your `.env.docker` or `.env.docker.local` file:

| Variable                | Description               | Example                                                                |
| ----------------------- | ------------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`   | Your app's public URL     | `http://localhost:3000`                                                |
| `BETTER_AUTH_SECRET`    | Better Auth secret key    | `your-secret-key`                                                      |
| `BETTER_AUTH_URL`       | Better Auth URL           | `http://localhost:3000`                                                |
| `MONGODB_URI`           | MongoDB connection string | `mongodb://admin:password@mongodb:27017/task_manager?authSource=admin` |
| `COGNITO_CLIENT_ID`     | AWS Cognito client ID     | From AWS Console                                                       |
| `COGNITO_CLIENT_SECRET` | AWS Cognito client secret | From AWS Console                                                       |
| `COGNITO_DOMAIN`        | Cognito domain            | `https://region.auth.region.amazoncognito.com`                         |
| `COGNITO_REGION`        | AWS region                | `us-west-2`                                                            |
| `COGNITO_USER_POOL_ID`  | Cognito user pool ID      | From AWS Console                                                       |

## Docker Compose Services

### App Service

- **Image**: Built from local Dockerfile
- **Port**: 3000
- **Dependencies**: MongoDB (waits for healthy status)
- **Environment**: Loaded from `.env.docker`

### MongoDB Service

- **Image**: mongo:7.0
- **Port**: 27017
- **Default Credentials**: admin / password
- **Database**: task_manager
- **Health Check**: Enabled (10s interval, 5 retries)

## Production Deployment

For production deployment:

1. **Update `NEXT_PUBLIC_APP_URL`** to your production domain:

   ```bash
   NEXT_PUBLIC_APP_URL=https://yourdomain.com
   ```

2. **Update `BETTER_AUTH_URL`** to your production URL:

   ```bash
   BETTER_AUTH_URL=https://yourdomain.com
   ```

3. **Use a managed MongoDB service** instead of container:

   ```bash
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/task_manager
   ```

4. **Build and push to container registry**:
   ```bash
   docker build -t yourusername/nextjs-cognito-app:latest .
   docker push yourusername/nextjs-cognito-app:latest
   ```

## Troubleshooting

### Port 3000 Already in Use

Change the port mapping in docker-compose.yml:

```yaml
ports:
  - "3001:3000" # Maps host 3001 to container 3000
```

### MongoDB Connection Issues

Check MongoDB is healthy:

```bash
docker-compose exec mongodb mongosh -u admin -p password
```

### Environment Variables Not Loading

Ensure your `.env.docker` or `.env.docker.local` file exists and is readable:

```bash
cat .env.docker.local
```

### Container Exits Immediately

Check logs:

```bash
docker-compose logs app
```

## Health Checks

The app includes a health check that verifies the Next.js server is responding:

```bash
docker-compose ps
```

You should see "healthy" status for both services.

## Notes

- The Dockerfile uses a multi-stage build to minimize image size
- A non-root user (`nextjs`) runs the application for security
- `dumb-init` is used to properly handle signals
- Environment variables like `NEXT_PUBLIC_APP_URL` should point to your actual domain in production
