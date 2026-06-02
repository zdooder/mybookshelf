# MyBookshelf - Personal Book Collection Manager

A progressive web application (PWA) for managing your personal book collection with barcode scanning capabilities. Scan UPC codes to quickly add books, review metadata, check your collection, and identify good purchases.

## Features

- **📱 Progressive Web App**: Works on any device with a modern browser
- **📷 Barcode Scanning**: Camera-based UPC code scanning with real-time detection
- **📚 Book Metadata**: Automatic lookup via OpenLibrary and Google Books APIs
- **⚡ Bulk Import Mode**: Rapidly scan multiple books at once
- **✅ Review Mode**: Verify and correct book metadata before adding to collection
- **🛒 Purchasing Mode**: Check if a book is already in your library and find resale value
- **🔄 Offline Support**: Works offline with service worker caching
- **🗄️ PostgreSQL Database**: Secure, scalable storage for your collection

## Tech Stack

- **Frontend**: React, Next.js, PWA with service workers, Quagga2 for barcode scanning
- **Backend**: Node.js, Express.js, PostgreSQL
- **Deployment**: Docker & Docker Compose
- **Reverse Proxy**: Caddy (configured separately)

## Prerequisites

- Docker & Docker Compose (version 3.9+)
- Linux server (Ubuntu 20.04+ recommended)
- Caddy reverse proxy (for HTTPS, configured separately)
- Optional: Google Books API key (for enhanced book metadata)

## Quick Start

### 1. Clone and Setup

```bash
cd /path/to/mybookshelf
cp .env.example .env
```

### 2. Edit Configuration

```bash
nano .env
```

Update these critical values:
```env
DB_PASSWORD=your_secure_password
JWT_SECRET=your_long_random_secret
REACT_APP_API_URL=https://your-domain.com/api
```

### 3. Start Services

```bash
docker-compose up -d
```

### 4. Initialize Database

The database schema is automatically initialized on first run via `init.sql`.

### 5. Configure Caddy

Point your Caddy configuration to the backend container:

```caddy
https://your-domain.com {
  reverse_proxy localhost:3000
}

https://www.your-domain.com {
  reverse_proxy localhost:3001
}
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create user account
- `POST /api/auth/login` - Login and get JWT token

### Books
- `GET /api/books` - List user's books
- `POST /api/books` - Add a new book
- `GET /api/books/:id` - Get book details
- `PUT /api/books/:id` - Update book metadata
- `DELETE /api/books/:id` - Remove book from collection

### Search & Lookup
- `GET /api/books/search?isbn=:isbn` - Search for book by ISBN/UPC
- `GET /api/books/exists?isbn=:isbn` - Check if book is in collection
- `POST /api/books/lookup-metadata` - Fetch book details from external API

### Collections
- `GET /api/collections` - Get user's collections
- `POST /api/collections` - Create new collection
- `POST /api/collections/:id/add-book` - Add book to collection

## Usage Modes

### 1. Bulk Import Mode
- Rapidly scan multiple books
- Press space or tap "Add" to capture each UPC
- System queues books and adds them in batch
- Review before finalizing

### 2. Review New Additions
- View recently added books
- Verify title, author, ISBN, cover image
- Edit metadata if API returned incorrect info
- Confirm or discard

### 3. Purchasing Mode
- Scan a book's UPC while shopping
- See if you already own it
- View cover and details for quick comparison
- See resale value estimates (ThriftBooks, AbeBooks lookup)

## Project Structure

```
mybookshelf/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── db/             # Database schema & migrations
│   │   ├── routes/         # API route handlers
│   │   ├── services/       # Business logic (book lookup, auth)
│   │   ├── middleware/     # Auth, error handling
│   │   └── index.js        # Server entry point
│   ├── Dockerfile
│   └── package.json
├── frontend/                # React PWA
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── modes/          # Mode-specific views (Bulk, Review, Purchase)
│   │   ├── App.js
│   │   └── index.js
│   ├── public/
│   │   ├── manifest.json   # PWA manifest
│   │   └── serviceWorker.js
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml       # Orchestration
├── .env.example            # Environment template
└── README.md
```

## Docker Commands

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres

# Rebuild images
docker-compose build --no-cache

# Access PostgreSQL CLI
docker-compose exec postgres psql -U bookshelf -d mybookshelf
```

## Environment Variables

See `.env.example` for all available options. Key variables:

| Variable | Purpose | Required |
|----------|---------|----------|
| `DB_PASSWORD` | PostgreSQL password | Yes |
| `JWT_SECRET` | Session token signing | Yes |
| `REACT_APP_API_URL` | Backend API URL | Yes |
| `GOOGLE_BOOKS_API_KEY` | Google Books metadata | No |
| `NODE_ENV` | Environment (development/production) | No |

## Development vs Production

### Development
```bash
NODE_ENV=development docker-compose up
```
- Hot module reloading
- Verbose logging
- Debug endpoints

### Production
```bash
NODE_ENV=production docker-compose up -d
```
- Optimized builds
- Security hardening
- No debug endpoints

## First Time Setup - Database

The `backend/src/db/init.sql` file automatically creates:
- `users` table (authentication)
- `books` table (book metadata)
- `user_books` table (collection membership)
- `book_reviews` table (metadata verification)
- Indexes on ISBN and user_id for performance

## API Authentication

All protected endpoints require a JWT token in the Authorization header:

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  https://your-domain.com/api/books
```

## Performance Notes

- Book metadata is cached in the database after first lookup
- Cover images are cached from OpenLibrary CDN
- Bulk imports queue books and use batch inserts
- Database has indexes on ISBN and user_id

## Troubleshooting

### Database Connection Issues
```bash
docker-compose logs postgres
docker-compose exec postgres pg_isready
```

### Backend Won't Start
```bash
docker-compose logs backend
# Check DATABASE_URL in .env
# Ensure postgres service is healthy first
```

### Frontend Not Loading
```bash
docker-compose logs frontend
# Verify REACT_APP_API_URL is correct
# Check browser console for CORS issues
```

### Camera Permission Issues
- iOS 14.5+: Settings > Safari > Camera > Allow
- Android: Grant camera permission when prompted
- Must be HTTPS in production (unless localhost)

## Resale Value Integration

Currently supported:
- **OpenLibrary**: Free, has some pricing data
- **ThriftBooks API**: Limited public API
- **Manual lookup**: App provides ISBN for user to check ThriftBooks/AbeBooks directly

To add commercial resale price APIs:
- Add API keys to `.env`
- Create service in `backend/src/services/priceService.js`
- Add route to fetch prices

## Security Considerations

- All backend endpoints require JWT authentication
- Passwords are bcrypt-hashed
- HTTPS enforced via Caddy reverse proxy
- Database credentials should be strong and rotated
- JWT_SECRET should be a long, random value
- Never commit `.env` to version control

## Contributing & Future Enhancements

Potential features:
- [ ] Export collection to CSV/PDF
- [ ] Reading statistics (books read per month)
- [ ] Wishlist mode
- [ ] Social sharing (compare collections with friends)
- [ ] Mobile app (React Native)
- [ ] Advanced resale value tracking
- [ ] Book recommendations based on collection

## License

[Your License Here]

## Support

For issues, questions, or feature requests, please open an issue or contact the maintainer.
