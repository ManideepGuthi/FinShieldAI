# 🚀 Production Deployment Guide - FinShieldAI

## Pre-Production Checklist

### 1. Security Configuration
- [ ] Change JWT_SECRET to cryptographically secure random string
- [ ] Update MongoDB credentials for production
- [ ] Enable HTTPS/TLS certificates
- [ ] Configure secure headers (helmet.js)
- [ ] Set up rate limiting
- [ ] Configure CORS whitelist (specific domains)
- [ ] Implement API key authentication for external access
- [ ] Set up Web Application Firewall (WAF)

### 2. Database Configuration
- [ ] Use MongoDB Atlas or managed service
- [ ] Enable database authentication
- [ ] Set up automated backups (daily)
- [ ] Configure backup retention (30 days)
- [ ] Enable encryption at rest
- [ ] Enable audit logging
- [ ] Set up database replication
- [ ] Test restore procedure

### 3. AI Model Configuration
- [ ] Retrain models with production data
- [ ] Validate model accuracy on production set
- [ ] Set up model versioning
- [ ] Configure model persistence
- [ ] Enable model monitoring
- [ ] Set up prediction logging
- [ ] Configure automatic retraining pipeline

### 4. Monitoring & Observability
- [ ] Set up error tracking (Sentry)
- [ ] Configure performance monitoring (New Relic, DataDog)
- [ ] Set up log aggregation (ELK, Splunk)
- [ ] Configure alerting for critical errors
- [ ] Set up uptime monitoring
- [ ] Configure database performance monitoring
- [ ] Set up fraud detection rate monitoring

### 5. Infrastructure
- [ ] Obtain SSL/TLS certificate
- [ ] Set up load balancer
- [ ] Configure auto-scaling groups
- [ ] Set up CDN for static assets
- [ ] Configure DNS and domain
- [ ] Set up VPC and security groups
- [ ] Configure DDoS protection
- [ ] Set up backup infrastructure

---

## Deployment Architecture

```
┌──────────────────────────────────────────────────┐
│                  Load Balancer                    │
│              (nginx / AWS ALB)                    │
└────────────────────┬─────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌────────┐   ┌────────┐   ┌────────┐
   │Backend │   │Backend │   │Backend │
   │Server  │   │Server  │   │Server  │
   │ (Node) │   │ (Node) │   │ (Node) │
   └───┬────┘   └───┬────┘   └───┬────┘
       │            │            │
       └────────────┼────────────┘
                    │
        ┌───────────┼────────────┐
        │           │            │
        ▼           ▼            ▼
   ┌─────────┐ ┌──────────┐ ┌────────┐
   │MongoDB  │ │AI Model  │ │Redis   │
   │Atlas    │ │(Python)  │ │Cache   │
   └─────────┘ └──────────┘ └────────┘
```

---

## Environment Setup

### 1. Backend (.env Production)
```bash
PORT=5000
NODE_ENV=production

# Database
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/finshield?retryWrites=true&w=majority

# Security
JWT_SECRET=use_cryptographically_secure_random_string_here_minimum_32_chars
JWT_EXPIRE=7d

# AI Model
AI_MODEL_URL=https://api-model.finshield.com  # Or internal service
AI_MODEL_TIMEOUT=10000

# Frontend
FRONTEND_URL=https://finshield.com
CORS_ORIGIN=https://finshield.com

# Email Service (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# Monitoring
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
LOG_LEVEL=info

# Redis (optional, for caching)
REDIS_URL=redis://user:password@redis-server:6379

# API Rate Limiting
RATE_LIMIT_WINDOW=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100
```

### 2. AI Model (.env Production)
```bash
FLASK_ENV=production
PORT=5001

# Model Configuration
MODEL_PATH=/var/models/finshield
LOG_LEVEL=INFO

# Monitoring
PROMETHEUS_ENABLED=true
PROMETHEUS_PORT=9090
```

---

## Deployment Steps

### Step 1: Prepare Infrastructure
```bash
# 1. Create production server (AWS EC2, DigitalOcean, etc.)
# 2. Install Node.js v18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 3. Install Python 3.9+
sudo apt-get install -y python3.9 python3.9-venv

# 4. Install MongoDB (if not using Atlas)
sudo apt-get install -y mongodb-org

# 5. Install Nginx (reverse proxy)
sudo apt-get install -y nginx

# 6. Install Git
sudo apt-get install -y git
```

### Step 2: Setup Backend
```bash
# Clone repository
git clone <repository-url>
cd FinShieldAI/backend

# Install dependencies
npm install

# Create .env file with production values
nano .env

# Install PM2 for process management
npm install -g pm2

# Start backend with PM2
pm2 start server.js --name "finshield-backend"
pm2 startup
pm2 save

# Verify it's running
pm2 logs finshield-backend
```

### Step 3: Setup AI Model
```bash
# Navigate to AI model directory
cd FinShieldAI/ai-model

# Create Python virtual environment
python3.9 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start AI model with PM2
pm2 start app.py --name "finshield-ai" --interpreter python3

# Verify it's running
pm2 logs finshield-ai
```

### Step 4: Setup Frontend
```bash
# Navigate to frontend directory
cd FinShieldAI/frontend

# Install dependencies
npm install

# Build for production
npm run build

# Output is in dist/ directory
```

### Step 5: Configure Nginx
```bash
# Create Nginx configuration
sudo nano /etc/nginx/sites-available/finshield

# Add configuration:
```

**Nginx Configuration:**
```nginx
upstream backend {
    server 127.0.0.1:5000;
    server 127.0.0.1:5001;  # AI Model
}

server {
    listen 80;
    server_name finshield.com www.finshield.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name finshield.com www.finshield.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/finshield.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/finshield.com/privkey.pem;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Rate Limiting
    limit_req_zone $binary_remote_addr zone=general:10m rate=100r/m;
    limit_req_zone $binary_remote_addr zone=api:10m rate=1000r/m;
    limit_req zone=general burst=20 nodelay;

    # Frontend
    location / {
        root /var/www/finshield/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # API Backend
    location /api/ {
        limit_req zone=api burst=100 nodelay;
        
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health Check
    location /health {
        access_log off;
        proxy_pass http://127.0.0.1:5000;
    }

    # Error pages
    error_page 404 /index.html;
    error_page 500 502 503 504 /error.html;
}
```

**Enable Nginx Configuration:**
```bash
sudo ln -s /etc/nginx/sites-available/finshield /etc/nginx/sites-enabled/
sudo nginx -t  # Test configuration
sudo systemctl restart nginx
```

### Step 6: Setup SSL Certificate
```bash
# Install Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Create SSL certificate
sudo certbot certonly --nginx -d finshield.com -d www.finshield.com

# Auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

### Step 7: Database Initialization
```bash
# Connect to MongoDB
mongosh "mongodb+srv://user:password@cluster.mongodb.net"

# Create database
use finshield

# Create indexes for performance
db.users.createIndex({ email: 1 }, { unique: true })
db.transactions.createIndex({ userId: 1, timestamp: -1 })
db.alerts.createIndex({ userId: 1, status: 1 })

# Initialize demo users
node scripts/init-demo-users.js
```

---

## Monitoring & Maintenance

### 1. Process Monitoring
```bash
# View all processes
pm2 list

# View logs
pm2 logs

# Restart process
pm2 restart finshield-backend

# Stop process
pm2 stop finshield-backend

# Delete process
pm2 delete finshield-backend
```

### 2. Database Monitoring
```bash
# Check MongoDB connection
mongosh "mongodb+srv://..." --eval "db.runCommand('ping')"

# View slow queries
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().sort({ millis: -1 }).limit(10)
```

### 3. AI Model Monitoring
```bash
# Check model health
curl https://finshield.com/api/health

# Check model metrics
curl https://finshield.com/api/model-info

# Monitor prediction latency
# (Implement in model endpoint)
```

### 4. System Monitoring
```bash
# Check server resources
top
free -h
df -h

# Check Nginx status
sudo systemctl status nginx

# View Nginx access logs
sudo tail -f /var/log/nginx/access.log

# View Nginx error logs
sudo tail -f /var/log/nginx/error.log
```

---

## Backup & Recovery

### Automated Backups
```bash
# Daily MongoDB backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --uri="mongodb+srv://user:password@cluster..." \
          --out=/backups/finshield_$DATE

# Keep 30-day rolling backups
find /backups -type d -mtime +30 -exec rm -rf {} \;
```

### Recovery Procedure
```bash
# Restore from backup
mongorestore --uri="mongodb+srv://user:password@cluster..." \
             /backups/finshield_20240115_120000

# Verify restoration
mongo "mongodb+srv://user:password@cluster..." --eval "db.stats()"
```

---

## Security Hardening

### 1. Firewall Rules
```bash
# Allow only necessary ports
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable

# Disable unnecessary services
sudo systemctl disable bluetooth
sudo systemctl disable cups
```

### 2. System Hardening
```bash
# Update system
sudo apt-get update && sudo apt-get upgrade -y

# Install security tools
sudo apt-get install -y fail2ban ufw

# Configure fail2ban
sudo nano /etc/fail2ban/jail.local
# Set maxretry = 3, bantime = 3600
sudo systemctl restart fail2ban
```

### 3. Application Security
```javascript
// Add helmet.js for security headers
const helmet = require('helmet');
app.use(helmet());

// Add rate limiting
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Input validation
const { body, validationResult } = require('express-validator');

// SQL/NoSQL injection prevention (Mongoose handles this)
// XSS prevention (helmet handles this)
// CSRF protection (if needed)
```

---

## Performance Optimization

### 1. Caching
```bash
# Install Redis
sudo apt-get install -y redis-server

# Configure Redis
sudo nano /etc/redis/redis.conf
# Set: maxmemory 512mb
# Set: maxmemory-policy allkeys-lru

# Start Redis
sudo systemctl start redis-server
```

### 2. Database Optimization
```javascript
// Connection pooling
mongoose.connect(MONGODB_URI, {
  maxPoolSize: 10,
  minPoolSize: 5
});

// Query optimization
// Always use indexes
// Use projection to limit fields
// Use pagination for large datasets

// Example optimized query
User.find({ status: 'active' })
  .select('name email role')
  .limit(10)
  .skip((page - 1) * 10)
  .lean() // For read-only queries
```

### 3. API Optimization
```javascript
// Enable gzip compression
const compression = require('compression');
app.use(compression());

// Implement pagination
app.get('/api/transactions', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  // ... implement pagination
});

// Use caching headers
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  }
  next();
});
```

---

## Troubleshooting

### Issue: Requests Timing Out
```bash
# Check backend service
pm2 logs finshield-backend

# Check database connection
mongosh "mongodb+srv://..." --eval "db.runCommand('ping')"

# Check AI model service
curl http://localhost:5001/health

# Increase timeouts in .env if needed
AI_MODEL_TIMEOUT=15000  # 15 seconds
```

### Issue: High Memory Usage
```bash
# Check process memory
ps aux | grep node

# Identify memory leaks
pm2 monitor

# Restart process
pm2 restart finshield-backend

# Check database connections
db.currentOp()
```

### Issue: High Database Load
```bash
# Check slow queries
db.setProfilingLevel(1, { slowms: 100 })

# Analyze query performance
db.transactions.find(...).explain("executionStats")

# Add missing indexes
db.transactions.createIndex({ userId: 1, timestamp: -1 })
```

---

## Monitoring Dashboard

### Key Metrics to Monitor
1. **API Response Time**: Target < 200ms
2. **Error Rate**: Target < 0.1%
3. **Database Connection Pool**: Monitor usage
4. **Memory Usage**: Alert if > 80%
5. **Disk Space**: Alert if < 10% remaining
6. **Fraud Detection Rate**: Track performance
7. **False Positive Rate**: Track accuracy
8. **Prediction Latency**: Target < 50ms

### Alerting Rules
```
Critical:
- API Error Rate > 5%
- Database Disconnected
- Disk Space < 5%
- Server Down

Warning:
- Response Time > 500ms
- Memory Usage > 80%
- Database Query Time > 1s
- Fraud Detection Rate < 90%
```

---

## Post-Deployment Verification

- [ ] Frontend loads at https://finshield.com
- [ ] Can register and login
- [ ] Transactions process correctly
- [ ] AI model returns predictions
- [ ] Alerts generate in real-time
- [ ] Role-based access works
- [ ] SSL certificate valid
- [ ] Monitoring active
- [ ] Backups running
- [ ] Security headers present
- [ ] Rate limiting working
- [ ] Error tracking functional

---

**Status**: ✅ PRODUCTION READY - Complete deployment guide

