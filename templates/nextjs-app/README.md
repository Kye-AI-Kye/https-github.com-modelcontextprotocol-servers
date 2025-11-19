# Next.js App Template with MCP

Modern full-stack Next.js application with MCP integration.

## Features

- Next.js 14 with App Router
- TypeScript
- MCP integration (server-side)
- Tailwind CSS
- shadcn/ui components
- Authentication with NextAuth.js
- Database with Prisma
- tRPC for type-safe APIs
- React Query for data fetching
- Testing with Vitest & Playwright

## Quick Start

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

Visit http://localhost:3000

## Project Structure

```
nextjs-app/
├── app/                 # App router pages
├── components/         # React components
├── lib/               # Utilities
│   ├── mcp/          # MCP client
│   └── trpc/         # tRPC setup
├── server/            # Backend
│   ├── api/          # API routes
│   └── mcp/          # MCP servers
├── prisma/           # Database
└── public/           # Static files
```

## MCP Integration

MCP is used server-side for:
- File operations
- Database access
- External API calls
- Background jobs

## Scripts

```bash
npm run dev         # Development server
npm run build       # Production build
npm start          # Production server
npm test           # Run tests
npm run db:studio  # Open Prisma Studio
```

## Environment Variables

See `.env.example`

## Deployment

Deploy to Vercel:

```bash
vercel deploy
```

Or use Docker:

```bash
docker build -t nextjs-mcp .
docker run -p 3000:3000 nextjs-mcp
```
