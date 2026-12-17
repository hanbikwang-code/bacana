# KalenderKita Deployment Guide

## Overview
KalenderKita is a Next.js application designed for self-hosted deployment on a VPS (e.g., Digital Ocean). This guide covers setup, deployment, and production configuration.

## Technology Stack
- **Frontend**: Next.js 13 (React 18)
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL (production) or SQLite (development)
- **ORM**: Prisma
- **Styling**: Tailwind CSS
- **Authentication**: Session-based with custom HMAC signing

## Prerequisites
- Node.js 18+ 
- PostgreSQL 12+ (for production)
- Docker & Docker Compose (optional, for local dev)
- npm or yarn

## Local Development Setup

### Option 1: Using Docker Compose (Recommended)
```bash
# Start PostgreSQL container
docker compose up -d

# Install dependencies
npm install

# Setup database (create tables)
npx prisma migrate deploy

# Run development server
npm run dev
```

The app will be available at `http://localhost:3000`.

### Option 2: Manual PostgreSQL Setup
1. Install PostgreSQL locally
2. Create a database:
   ```bash
   psql -U postgres
   CREATE DATABASE kalender_kita;
   CREATE USER kalender_user WITH PASSWORD 'your_secure_password';
   GRANT ALL PRIVILEGES ON DATABASE kalender_kita TO kalender_user;
   ```

3. Set DATABASE_URL in .env:
   ```
   DATABASE_URL="postgresql://kalender_user:your_secure_password@localhost:5432/kalender_kita"
   ```

4. Run migrations and start:
   ```bash
   npx prisma migrate deploy
   npm run dev
   ```

## Production Deployment on VPS

### Step 1: VPS Setup (Digital Ocean Example)
1. Create a Droplet (Ubuntu 22.04 LTS recommended)
2. SSH into the VPS:
   ```bash
   ssh root@your_vps_ip
   ```

3. Install dependencies:
   ```bash
   apt update && apt upgrade -y
   apt install -y nodejs npm postgresql postgresql-contrib git
   ```

4. Enable and start PostgreSQL:
   ```bash
   systemctl enable postgresql
   systemctl start postgresql
   ```

### Step 2: Database Setup
```bash
# Create database user and database
sudo -u postgres psql <<EOF
CREATE USER kalender_user WITH PASSWORD 'generate_a_strong_password_here';
CREATE DATABASE kalender_kita OWNER kalender_user;
GRANT ALL PRIVILEGES ON DATABASE kalender_kita TO kalender_user;
EOF
```

**Save the password securely!**

### Step 3: Deploy Application
```bash
# Clone the repository
cd /opt
git clone your-repo-url shared-calendar-app
cd shared-calendar-app

# Install dependencies
npm install

# Setup environment
cp .env.example .env

# Edit .env with production values
nano .env
# Update DATABASE_URL with your PostgreSQL credentials
# Generate a strong SESSION_SECRET: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Set NODE_ENV=production
```

### Step 4: Prisma Migration & Build
```bash
# Run database migrations
npx prisma migrate deploy

# Build the application
npm run build
```

### Step 5: Setup systemd Service
Create `/etc/systemd/system/kalender-kita.service`:
```ini
[Unit]
Description=KalenderKita Calendar App
After=network.target postgresql.service

[Service]
Type=simple
WorkingDirectory=/opt/shared-calendar-app
ExecStart=/usr/bin/node /opt/shared-calendar-app/node_modules/.bin/next start
Restart=always
RestartSec=10
StandardOutput=append:/var/log/kalender-kita/app.log
StandardError=append:/var/log/kalender-kita/error.log
User=root
Environment="NODE_ENV=production"
Environment="DATABASE_URL=postgresql://kalender_user:password@localhost:5432/kalender_kita"
Environment="SESSION_SECRET=your_generated_secret_here"

[Install]
WantedBy=multi-user.target
```

Create log directory:
```bash
mkdir -p /var/log/kalender-kita
chmod 755 /var/log/kalender-kita
```

Enable and start:
```bash
systemctl daemon-reload
systemctl enable kalender-kita
systemctl start kalender-kita

# Check status
systemctl status kalender-kita
```

### Step 6: Reverse Proxy (nginx)
Install nginx:
```bash
apt install -y nginx
```

Create `/etc/nginx/sites-available/kalender-kita`:
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:
```bash
ln -s /etc/nginx/sites-available/kalender-kita /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

### Step 7: SSL Certificate (Let's Encrypt)
```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d your-domain.com -d www.your-domain.com
```

### Step 8: Firewall Setup
```bash
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

## Environment Variables Reference

| Variable | Purpose | Example |
|----------|---------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@localhost:5432/db` |
| `SESSION_SECRET` | Secret key for session signing | Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `NODE_ENV` | Environment mode | `production` or `development` |

## Backup Strategy

### Daily Database Backup
Create `/usr/local/bin/backup-kalender.sh`:
```bash
#!/bin/bash
BACKUP_DIR="/backups/kalender-kita"
mkdir -p $BACKUP_DIR
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

pg_dump -U kalender_user -h localhost kalender_kita | gzip > $BACKUP_DIR/backup_$TIMESTAMP.sql.gz

# Keep only last 30 days of backups
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete
```

Add to crontab:
```bash
crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-kalender.sh
```

## Monitoring & Troubleshooting

### Check Application Status
```bash
systemctl status kalender-kita
tail -f /var/log/kalender-kita/app.log
tail -f /var/log/kalender-kita/error.log
```

### Check Database Connection
```bash
psql -U kalender_user -h localhost -d kalender_kita -c "SELECT 1"
```

### Restart Application
```bash
systemctl restart kalender-kita
```

## Security Best Practices

1. **Environment Variables**: Never commit `.env` to git. Use `.env.example` as template.
2. **Session Secret**: Change `SESSION_SECRET` to a random 32-character string.
3. **HTTPS**: Always use SSL/TLS (Let's Encrypt is free).
4. **Firewall**: Only open necessary ports (22, 80, 443).
5. **Regular Updates**: Keep Node.js, PostgreSQL, and OS packages updated.
6. **Database Backups**: Automated daily backups are essential.
7. **Password Security**: Use strong passwords for database and admin accounts.

## Update & Maintenance

### Update Application Code
```bash
cd /opt/shared-calendar-app
git pull
npm install
npm run build
systemctl restart kalender-kita
```

### Database Migrations
```bash
# After pulling new code with database schema changes:
npx prisma migrate deploy
systemctl restart kalender-kita
```

### PostgreSQL Updates
```bash
# Check for updates
apt update
apt list --upgradable postgresql*

# Install updates (usually minor versions are safe)
apt upgrade postgresql postgresql-contrib
```

## Support & Issues

For issues, check:
1. Application logs: `/var/log/kalender-kita/app.log`
2. PostgreSQL logs: `/var/log/postgresql/`
3. nginx logs: `/var/log/nginx/access.log` and `error.log`

## Scaling (Future)

For more users, consider:
- **Redis**: For session caching and real-time features
- **Load Balancer**: nginx or HAProxy to distribute traffic
- **CDN**: Cloudflare for static assets
- **Monitoring**: Prometheus + Grafana for metrics
