# Express API Template with MCP

Production-ready Express.js REST API with MCP integration.

## Features

- Express.js 4.x
- TypeScript
- MCP SDK integration
- JWT authentication
- Request validation
- Error handling
- Logging with Winston
- API documentation with Swagger
- Database with Prisma
- Testing with Jest & Supertest
- Docker support

## Quick Start

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `GET /api/auth/me` - Get current user

### Files (MCP)
- `GET /api/files` - List files
- `GET /api/files/:path` - Read file
- `POST /api/files` - Create file
- `PUT /api/files/:path` - Update file
- `DELETE /api/files/:path` - Delete file

### Health
- `GET /health` - Health check
- `GET /metrics` - Metrics

## Environment Variables

See `.env.example`

## Development

```bash
npm run dev          # Start dev server
npm test            # Run tests
npm run lint        # Lint code
npm run build       # Build for production
```

## Production

```bash
npm run build
npm start
```

## Docker

```bash
docker build -t express-mcp-api .
docker run -p 3000:3000 express-mcp-api
```
