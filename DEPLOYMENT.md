# MyBookshelf - Development & Deployment Guide

## 📋 Project Overview

MyBookshelf is a **Progressive Web Application (PWA)** for managing a personal book collection with barcode scanning capabilities. It's designed to run on a dedicated Linux server with Docker.

## 🏗️ Architecture

### Stack
- **Frontend**: React PWA with Quagga2 barcode scanner
- **Backend**: Node.js + Express API
- **Database**: PostgreSQL 16
- **Reverse Proxy**: Caddy (handles HTTPS)
- **Containerization**: Docker & Docker Compose
- **External APIs**: OpenLibrary, Google Books

### Components

```
┌─────────────────────────────────────────────────┐
│         Caddy Reverse Proxy (Port 443)          │
│     (manages HTTPS, redirects to backend)       │
└──────────────┬──────────────────────────────────┘
               │
        ┌──────┴──────┐
        ▼              ▼
   Frontend      Backend API
   Port 3001     Port 3000
   (React PWA)   (Express)
                      │
                      ▼
                PostgreSQL
                Port 5432
```

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose (v3.9+)
- Linux server (Ubuntu 20.04+ recommended)
- Domain name (for HTTPS via Caddy)
- Optional: Google Books API key

### 1. Initial Setup

```bash
# Clone or download the project
cd /path/to/mybookshelf

# Create environment file
cp .env.example .env

# Edit configuration
nano .env
```

**Critical settings to update in `.env`:**
```env
DB_PASSWORD=<generate_a_strong_password>
JWT_SECRET=<generate_a_long_random_string>
REACT_APP_API_URL=https://yourdomain.com/api
NODE_ENV=production
```

### 2. Start Services

```bash
# Build and start all containers
docker-compose up -d

# Check logs
docker-compose logs -f

# Verify services are running
docker-compose ps
```

### 3. Configure Caddy

Caddy runs **outside** Docker as a system service. It forwards traffic to your containerized backend.

```bash
# Copy the example Caddyfile
cp Caddyfile.example /etc/caddy/Caddyfile

# Edit with your domain
sudo nano /etc/caddy/Caddyfile
```

Update the domain in Caddyfile:
```caddy
https://your-domain.com {
    reverse_proxy localhost:3001
}
```

Then restart Caddy:
```bash
sudo systemctl restart caddy
```

### 4. Verify Everything Works

1. **Frontend**: Visit `https://your-domain.com` in a browser
2. **Backend Health**: Check `https://your-domain.com/health`
3. **Database**: `docker-compose exec postgres psql -U bookshelf -d mybookshelf -c "SELECT 1;"`

## 📁 Project Structure

```
mybookshelf/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── database.js          # Connection pool
│   │   │   └── init.sql             # Schema initialization
│   │   ├── routes/
│   │   │   ├── authRoutes.js        # Login/Register
│   │   │   ├── bookRoutes.js        # CRUD operations
│   │   │   └── searchRoutes.js      # Book lookup
│   │   ├── services/
│   │   │   ├── authService.js       # JWT, password hashing
│   │   │   └── bookService.js       # OpenLibrary API
│   │   ├── middleware/
│   │   │   └── auth.js              # Auth middleware, error handler
│   │   └── index.js                 # Server entry point
│   ├── Dockerfile
│   ├── package.json
│   └── .dockerignore
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── BarcodeScanner.js    # Quagga2 integration
│   │   ├── modes/
│   │   │   ├── BulkImportMode.js    # Rapid scanning
│   │   │   ├── ReviewMode.js        # Metadata verification
│   │   │   └── PurchasingMode.js    # Before-buying check
│   │   ├── App.js                   # Main component & routing
│   │   ├── App.css
│   │   └── index.js
│   ├── public/
│   │   ├── index.html
│   │   ├── manifest.json            # PWA manifest
│   │   └── serviceWorker.js         # Offline support
│   ├── Dockerfile
│   ├── package.json
│   └── .dockerignore
├── docker-compose.yml               # Orchestration
├── .env.example
├── .gitignore
├── Caddyfile.example                # Caddy reverse proxy config
└── README.md
```

## 🔑 Key Features

### 1. **Bulk Import Mode**
- Scan multiple books rapidly
- Queue books before adding to collection
- Prevents duplicate scanning
- Shows warnings for books already owned

### 2. **Review Mode**
- Verify automatically-fetched book metadata
- Edit title, author, ISBN, condition, notes
- Navigate through recent additions
- Save corrected information

### 3. **Purchasing Mode**
- Scan a book while shopping
- Instant check if you already own it
- View book details and cover
- Links to resale value checkers (ThriftBooks, AbeBooks, Alibris)

## 🔐 Security

- **Passwords**: bcrypt-hashed (cost factor 10)
- **Authentication**: JWT tokens (7-day expiry)
- **HTTPS**: Enforced via Caddy (auto-renews Let's Encrypt certs)
- **Database**: Credentials in `.env` (never committed to git)
- **CORS**: Restricted to frontend origin

### Security Checklist

- [ ] Change `JWT_SECRET` to a long random string (32+ chars)
- [ ] Set strong `DB_PASSWORD`
- [ ] Update domain in Caddyfile
- [ ] Enable HTTPS in Caddy (automatic with Let's Encrypt)
- [ ] Never commit `.env` file
- [ ] Regularly update Docker images: `docker-compose pull && docker-compose up -d`

## 🔄 Common Docker Commands

```bash
# Start services in background
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres

# Restart a service
docker-compose restart backend

# Open PostgreSQL shell
docker-compose exec postgres psql -U bookshelf -d mybookshelf

# Rebuild images
docker-compose build --no-cache

# Remove all data and start fresh
docker-compose down -v
docker-compose up -d

# Check disk usage
docker system df
```

## 🐛 Troubleshooting

### Frontend shows "Cannot connect to API"
1. Check backend is running: `docker-compose logs backend`
2. Verify Caddy is forwarding: `curl https://your-domain.com/health`
3. Check CORS in backend: Review `CORS_ORIGIN` in code
4. Check `REACT_APP_API_URL` in `.env`

### Database connection error
```bash
docker-compose logs postgres
docker-compose exec postgres pg_isready
docker-compose down
docker-compose up -d  # Rebuild
```

### Camera not working
- iOS 14.5+: Settings > Safari > Camera > Ask or Allow
- Android: Grant camera permission when prompted
- Must be HTTPS (except localhost)
- Browser must support `getUserMedia` API

### Service won't start
```bash
# Check error logs
docker-compose logs -f <service-name>

# Rebuild from scratch
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

## 📊 Database Schema

### Tables
- **users**: Authentication (username, email, password_hash)
- **books**: Metadata (isbn, title, author, cover_url, etc.)
- **user_books**: Collection (user_id, book_id, condition, notes)
- **book_reviews**: Metadata verification status
- **collections**: Custom groupings of books
- **import_sessions**: Track bulk import operations

All tables have indexed foreign keys for performance.

## 🔌 API Endpoints

### Authentication
```
POST   /api/auth/register           # Create account
POST   /api/auth/login              # Get JWT token
```

### Books (all require Authorization header)
```
GET    /api/books                   # List user's books
GET    /api/books/:id               # Get book details
POST   /api/books                   # Add book to collection
PUT    /api/books/:id               # Update metadata
DELETE /api/books/:id               # Remove from collection
GET    /api/books/exists/:isbn      # Check if owned
```

### Search & Lookup
```
POST   /api/search/lookup           # Lookup single book
POST   /api/search/bulk-lookup      # Lookup multiple ISBNs
```

## 🌐 Resale Price Integration

Currently supports manual lookup links to:
- ThriftBooks
- AbeBooks  
- Alibris

To add automatic price APIs:
1. Register for API keys
2. Create `backend/src/services/priceService.js`
3. Add routes to fetch prices
4. Update `.env` with API keys

## 📱 PWA Features

- **Installable**: Add to home screen on mobile
- **Offline-first**: Service worker caches app shell
- **Responsive**: Works on phones, tablets, desktops
- **Camera Access**: Live barcode scanning

## 🚀 Production Checklist

- [ ] Domain name configured
- [ ] SSL certificate auto-renewed by Caddy
- [ ] `NODE_ENV=production` in `.env`
- [ ] Strong JWT_SECRET (32+ random characters)
- [ ] Strong DB_PASSWORD
- [ ] Database backups configured
- [ ] Docker images tagged with version numbers
- [ ] Monitoring/alerts set up (optional)
- [ ] Rate limiting configured (future enhancement)

## 📈 Future Enhancements

- [ ] Advanced resale value tracking
- [ ] Export collection to CSV/PDF
- [ ] Reading statistics
- [ ] Wishlist mode
- [ ] Social sharing (compare collections)
- [ ] Mobile app (React Native)
- [ ] Book recommendations
- [ ] Advanced search filters

## 🆘 Support & Issues

For debugging:
1. Check logs: `docker-compose logs -f`
2. Verify containers: `docker-compose ps`
3. Test connectivity: `curl -I https://your-domain.com`
4. Check database: `docker-compose exec postgres psql -U bookshelf -d mybookshelf`

## 📄 License

[Your License Here]

## 🤝 Contributing

[Contribution guidelines]

---

**Version**: 1.0.0  
**Last Updated**: 2026  
**Maintained By**: [Your Name]
