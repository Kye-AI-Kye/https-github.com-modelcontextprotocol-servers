# Full-Stack Application with MCP

A complete full-stack web application demonstrating MCP integration across frontend, backend, and database layers.

## Architecture

```
┌─────────────────┐
│   React Frontend │
│   (Port 3000)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Express Backend │
│   (Port 5000)   │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐  ┌──────────┐
│  MCP   │  │PostgreSQL│
│Servers │  │  (5432)  │
└────────┘  └──────────┘
```

## Features

- User authentication and authorization
- File upload and management (MCP Filesystem)
- Database operations (MCP PostgreSQL)
- GitHub integration (MCP GitHub)
- Real-time updates with WebSockets
- RESTful API
- Responsive UI

## Tech Stack

### Frontend
- React 18
- TypeScript
- Tailwind CSS
- React Query
- Axios

### Backend
- Express.js
- TypeScript
- MCP SDK
- JWT authentication
- Winston logging

### Database
- PostgreSQL 14+
- Prisma ORM

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. Clone and install:
```bash
npm install
```

2. Set up environment:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Initialize database:
```bash
npm run db:migrate
npm run db:seed
```

4. Start development:
```bash
# Start all services
npm run dev

# Or start individually
npm run dev:backend   # Backend on :5000
npm run dev:frontend  # Frontend on :3000
```

## Project Structure

```
full-stack-app/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Express middleware
│   │   ├── mcp/            # MCP client integrations
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   └── index.ts        # Entry point
│   ├── tests/
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── hooks/          # Custom hooks
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── utils/          # Utilities
│   │   └── App.tsx         # Root component
│   ├── public/
│   └── package.json
├── shared/
│   └── types/              # Shared TypeScript types
├── docker-compose.yml
└── package.json
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Files
- `GET /api/files` - List files
- `POST /api/files/upload` - Upload file
- `GET /api/files/:id` - Get file
- `DELETE /api/files/:id` - Delete file

### Projects
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project
- `GET /api/projects/:id` - Get project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### GitHub Integration
- `GET /api/github/repos` - List repositories
- `POST /api/github/repos/:owner/:repo/issues` - Create issue
- `GET /api/github/repos/:owner/:repo/pulls` - List PRs

## Environment Variables

```env
# Backend
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://user:pass@localhost:5432/myapp
JWT_SECRET=your-secret-key
ALLOWED_ORIGINS=http://localhost:3000

# MCP Configuration
MCP_FILESYSTEM_ALLOWED_DIRS=/path/to/uploads
GITHUB_TOKEN=your-github-token

# Frontend
REACT_APP_API_URL=http://localhost:5000
```

## Development

### Run tests
```bash
npm test                 # All tests
npm run test:backend    # Backend only
npm run test:frontend   # Frontend only
npm run test:e2e        # E2E tests
```

### Code quality
```bash
npm run lint            # Lint code
npm run format          # Format code
npm run type-check      # TypeScript check
```

### Database
```bash
npm run db:migrate      # Run migrations
npm run db:seed         # Seed data
npm run db:reset        # Reset database
npm run db:studio       # Open Prisma Studio
```

## Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Production Build

```bash
# Build all
npm run build

# Build individually
npm run build:backend
npm run build:frontend

# Start production
npm start
```

## Testing

### Unit Tests
```bash
npm run test:unit
```

### Integration Tests
```bash
npm run test:integration
```

### E2E Tests
```bash
npm run test:e2e
```

## Performance

- Backend response time: <100ms (avg)
- Frontend bundle size: ~200KB (gzipped)
- Database query optimization with indexes
- Redis caching for frequent queries
- CDN for static assets

## Security

- JWT authentication
- CORS configuration
- Rate limiting
- Input validation
- SQL injection prevention
- XSS protection
- HTTPS in production

## Monitoring

- Winston logging
- Error tracking with Sentry
- Performance monitoring
- Database query logging
- API metrics

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md)

## License

MIT
