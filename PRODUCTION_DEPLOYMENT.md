# Production Deployment Guide

This guide provides step-by-step instructions for deploying your Next.js Cognito authentication application to a production server using Docker Compose.

## Prerequisites

- Docker and Docker Compose installed on your production server
- A domain name pointing to your server
- AWS Cognito application configured
- MongoDB access (local container or MongoDB Atlas)
- SSL/TLS certificate (recommended via Nginx reverse proxy)

## Pre-Deployment Checklist

- [ ] Generate secure `BETTER_AUTH_SECRET` (use `openssl rand -base64 32`)
- [ ] Have all Cognito credentials ready
- [ ] Decide on MongoDB setup (local container or MongoDB Atlas)
- [ ] Domain configured with DNS pointing to server
- [ ] SSL certificate obtained (Let's Encrypt recommended)
- [ ] Firewall rules configured to allow ports 80, 443
- [ ] Backup strategy planned

## Step 1: Prepare Production Environment File

```bash
# Create production environment file
cp .env.production.example .env.production
```

Edit `.env.production` with your actual production values:

```bash
nano .env.production
```

**Critical variables to update:**

```env
NEXT_PUBLIC_APP_URL=https://yourdomain.com
BETTER_AUTH_URL=https://yourdomain.com
BETTER_AUTH_SECRET=generate-with-openssl-rand-base64-32
MONGODB_URI=your-production-mongodb-uri
MONGODB_ROOT_PASSWORD=very-secure-password
COGNITO_CLIENT_ID=your-cognito-id
COGNITO_CLIENT_SECRET=your-cognito-secret
COGNITO_DOMAIN=https://your-region.auth.your-region.amazoncognito.com
COGNITO_REGION=us-west-2
COGNITO_USER_POOL_ID=your-pool-id
```

## Step 2: Build and Push Docker Image

Option A: Build on production server:

```bash
# Clone repository
git clone your-repo-url
cd nextjs-better-auth-cognito-authentication-draft

# Build image
docker build -t nextjs-better-auth-cognito-app:latest .

# Or with specific tag
docker build -t nextjs-better-auth-cognito-app:v1.0.0 .
```

Option B: Build locally and push to registry:

```bash
# Build
docker build -t yourusername/nextjs-better-auth-cognito-app:latest .

# Login to Docker Hub (or your registry)
docker login

# Push
docker push yourusername/nextjs-better-auth-cognito-app:latest
```

Then on production server:

```bash
docker pull yourusername/nextjs-better-auth-cognito-app:latest
```

## Step 3: Start Services with Production Compose File

```bash
# Navigate to project directory
cd /path/to/nextjs-better-auth-cognito-authentication-draft

# Start services using production compose file
docker-compose -f docker-compose-production.yml --env-file .env.production up -d

# Verify services are running
docker-compose -f docker-compose-production.yml ps
```

## Step 4: Set Up Nginx Reverse Proxy (Recommended)

Install Nginx:

```bash
sudo apt-get update
sudo apt-get install nginx -y
```

Create Nginx config at `/etc/nginx/sites-available/your-domain.com`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Certificate (use certbot for Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # SSL Best Practices
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts for long connections
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/your-domain.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Step 5: Set Up SSL Certificate with Let's Encrypt

```bash
sudo apt-get install certbot python3-certbot-nginx -y

sudo certbot certonly --nginx -d yourdomain.com -d www.yourdomain.com
```

Follow the prompts and update the Nginx config with certificate paths.

## Step 6: Verify Deployment

Check service status:

```bash
# Check containers
docker-compose -f docker-compose-production.yml ps

# Check app logs
docker-compose -f docker-compose-production.yml logs -f app

# Check MongoDB logs
docker-compose -f docker-compose-production.yml logs -f mongodb

# Test application
curl https://yourdomain.com

# Test health endpoint
curl https://yourdomain.com/api/health
```

## Production Maintenance Commands

### View Logs

```bash
# All services
docker-compose -f docker-compose-production.yml logs -f

# Specific service
docker-compose -f docker-compose-production.yml logs -f app
docker-compose -f docker-compose-production.yml logs -f mongodb

# Logs with timestamp
docker-compose -f docker-compose-production.yml logs --timestamps -f
```

### Backup MongoDB Data

```bash
# Create backup directory
mkdir -p /backups/mongodb

# Backup MongoDB
docker-compose -f docker-compose-production.yml exec mongodb mongodump --out /data/db/backup

# Copy to host
docker cp nextjs_cognito_mongodb_prod:/data/db/backup /backups/mongodb/$(date +%Y%m%d_%H%M%S)
```

### Update Application

```bash
# Pull latest code
git pull origin main

# Rebuild image
docker build -t nextjs-better-auth-cognito-app:latest .

# Restart services
docker-compose -f docker-compose-production.yml down
docker-compose -f docker-compose-production.yml --env-file .env.production up -d
```

### Database Maintenance

```bash
# Connect to MongoDB
docker-compose -f docker-compose-production.yml exec mongodb mongosh -u admin -p $MONGODB_ROOT_PASSWORD

# Run a command
db.adminCommand("ping")
db.stats()
```

### Stop Services

```bash
# Graceful stop
docker-compose -f docker-compose-production.yml stop

# Force stop
docker-compose -f docker-compose-production.yml kill
```

### Remove Services (danger - deletes volumes!)

```bash
# Stop and remove containers (keeps volumes)
docker-compose -f docker-compose-production.yml down

# Stop, remove containers AND volumes (destructive!)
docker-compose -f docker-compose-production.yml down -v
```

## Environment Variables Reference

| Variable                | Required | Example                                                            | Notes                         |
| ----------------------- | -------- | ------------------------------------------------------------------ | ----------------------------- |
| `NEXT_PUBLIC_APP_URL`   | Yes      | `https://yourdomain.com`                                           | Must match your domain        |
| `BETTER_AUTH_URL`       | Yes      | `https://yourdomain.com`                                           | Same as NEXT_PUBLIC_APP_URL   |
| `BETTER_AUTH_SECRET`    | Yes      | Generated string                                                   | Use `openssl rand -base64 32` |
| `MONGODB_URI`           | Yes      | `mongodb://admin:pass@mongodb:27017/task_manager?authSource=admin` | Connection string             |
| `MONGODB_ROOT_PASSWORD` | Yes      | Strong password                                                    | Security critical             |
| `COGNITO_CLIENT_ID`     | Yes      | From AWS                                                           | Cognito app client ID         |
| `COGNITO_CLIENT_SECRET` | Yes      | From AWS                                                           | Keep secret!                  |
| `COGNITO_DOMAIN`        | Yes      | `https://region.auth.region.amazoncognito.com`                     | Cognito domain                |
| `COGNITO_REGION`        | Yes      | `us-west-2`                                                        | AWS region                    |
| `COGNITO_USER_POOL_ID`  | Yes      | `region_PoolId`                                                    | User pool ID                  |

## Security Best Practices

✅ **Implemented in docker-compose-production.yml:**

- Health checks for automatic restart
- Resource limits (CPU/Memory)
- Logging configuration
- `restart: always` for high availability
- Non-root user (in Dockerfile)

✅ **Recommended Additional:**

- Use SSL/TLS (see Nginx setup above)
- Keep Docker and images updated: `docker pull mongo:7.0`
- Use strong passwords for MongoDB
- Rotate `BETTER_AUTH_SECRET` periodically
- Monitor logs for suspicious activity
- Use MongoDB Atlas for managed security
- Keep environment file permissions restricted: `chmod 600 .env.production`
- Consider using secrets management (Docker Swarm, Kubernetes)

## Troubleshooting

### MongoDB Connection Refused

```bash
# Check MongoDB is running
docker-compose -f docker-compose-production.yml ps

# Check MongoDB logs
docker-compose -f docker-compose-production.yml logs mongodb

# Restart MongoDB
docker-compose -f docker-compose-production.yml restart mongodb
```

### Application Won't Start

```bash
# Check app logs for errors
docker-compose -f docker-compose-production.yml logs app

# Verify environment variables
docker-compose -f docker-compose-production.yml config | grep -E "NEXT_PUBLIC|COGNITO"
```

### Health Check Failing

```bash
# Test manually
docker-compose -f docker-compose-production.yml exec app curl http://localhost:3000

# Check if app is responding
curl https://yourdomain.com
```

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Or change docker-compose port mapping
# Edit docker-compose-production.yml ports section
```

## Monitoring and Alerting

Consider adding monitoring tools:

```bash
# Docker stats monitoring
watch docker stats

# Or use monitoring stacks
# - Prometheus + Grafana
# - ELK Stack (Elasticsearch, Logstash, Kibana)
# - Datadog, New Relic, etc.
```

## Need Help?

- Check Docker logs: `docker-compose logs`
- Verify environment: `docker-compose config`
- Test connectivity: `docker exec container curl localhost:3000`
- Review Nginx logs: `sudo tail -f /var/log/nginx/error.log`
