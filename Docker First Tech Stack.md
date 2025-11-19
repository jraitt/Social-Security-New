# Docker-First Technology Stack for Web Applications

## Overview

A complete Docker-first development stack for building low-volume financial and tax analysis web applications with clean, modern UI design.

**Core Principle:** All development happens in Docker. No Node.js or npm on your local machine required.

---

## Technology Stack

### Frontend & Backend (Single Container)
- **Next.js 14+** (App Router) - Full-stack React framework
- **React 18+** - UI library
- **TypeScript** - Type safety throughout

### Database
- **SQLite** - File-based database (perfect for low volume)
- **Drizzle ORM** - Type-safe database operations
- **better-sqlite3** - SQLite driver

### UI & Styling
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - Beautiful, customizable React components
- **Recharts** - Charts and data visualization
- **Lucide React** - Icon library

### Development Tools
- **Docker** - Containerization
- **Docker Compose** - Multi-environment orchestration
- **ESLint** - Code linting
- **TypeScript** - Static type checking

---

## Docker Configuration

### Dockerfile

```dockerfile
FROM node:20-alpine AS base

# Dependencies stage
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# Development stage
FROM base AS development
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
ENV HOSTNAME="0.0.0.0"
CMD ["npm", "run", "dev"]

# Builder stage
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Production stage
FROM base AS production
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

RUN mkdir -p /app/data && chown nextjs:nodejs /app/data

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
```

### docker-compose.yml (Development)

```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      target: development
    ports:
      - "3000:3000"
    volumes:
      # Source code - live reload
      - ./src:/app/src:ro
      - ./public:/app/public:ro
      - ./package.json:/app/package.json:ro
      - ./package-lock.json:/app/package-lock.json:ro
      - ./next.config.js:/app/next.config.js:ro
      - ./tsconfig.json:/app/tsconfig.json:ro
      - ./tailwind.config.ts:/app/tailwind.config.ts:ro
      - ./postcss.config.mjs:/app/postcss.config.mjs:ro
      - ./drizzle.config.ts:/app/drizzle.config.ts:ro
      - ./components.json:/app/components.json:ro
      
      # Database persistence
      - ./data:/app/data
      
      # Prevent overwriting these
      - /app/node_modules
      - /app/.next
      
    environment:
      - NODE_ENV=development
      - DATABASE_URL=file:./data/app.db
      - WATCHPACK_POLLING=true
    stdin_open: true
    tty: true
```

### docker-compose.prod.yml (Production)

```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      target: production
    ports:
      - "3000:3000"
    volumes:
      - ./data:/app/data
    environment:
      - NODE_ENV=production
      - DATABASE_URL=file:./data/app.db
    restart: unless-stopped
```

---

## Project Structure

```
financial-app/
├── Dockerfile
├── docker-compose.yml
├── docker-compose.prod.yml
├── package.json
├── package-lock.json
├── next.config.js
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.mjs
├── components.json
├── drizzle.config.ts
├── .gitignore
├── README.md
│
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout
│   │   ├── page.tsx                # Home page
│   │   ├── globals.css             # Global styles
│   │   ├── calculator/
│   │   │   └── page.tsx            # Calculator pages
│   │   └── api/
│   │       └── calculations/
│   │           └── route.ts        # API endpoints
│   │
│   ├── components/
│   │   ├── ui/                     # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   └── ...
│   │   └── Calculator.tsx          # Custom components
│   │
│   ├── lib/
│   │   ├── db.ts                   # Database connection
│   │   └── utils.ts                # Utility functions
│   │
│   └── db/
│       ├── schema.ts               # Drizzle schema
│       └── migrations/             # Database migrations
│
├── public/                          # Static assets
│   ├── favicon.ico
│   └── images/
│
└── data/                            # SQLite database (gitignored)
    └── app.db
```

---

## Configuration Files

### package.json

```json
{
  "name": "financial-app",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio --port 4983"
  },
  "dependencies": {
    "next": "14.2.18",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "drizzle-orm": "^0.33.0",
    "better-sqlite3": "^11.5.0",
    "recharts": "^2.12.7",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.5.4",
    "lucide-react": "^0.451.0"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "@types/better-sqlite3": "^7.6.11",
    "typescript": "^5",
    "eslint": "^8",
    "eslint-config-next": "14.2.18",
    "tailwindcss": "^3.4.1",
    "postcss": "^8",
    "autoprefixer": "^10.0.1",
    "drizzle-kit": "^0.24.0"
  }
}
```

### next.config.js

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
}

module.exports = nextConfig
```

### tsconfig.json

```json
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

### tailwind.config.ts

```typescript
import type { Config } from "tailwindcss"

const config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config
```

### postcss.config.mjs

```javascript
/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};

export default config;
```

### components.json (shadcn/ui config)

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/app/globals.css",
    "baseColor": "slate",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

### drizzle.config.ts

```typescript
import type { Config } from "drizzle-kit";

export default {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  driver: "better-sqlite",
  dbCredentials: {
    url: "./data/app.db",
  },
} satisfies Config;
```

### .gitignore

```
# dependencies
/node_modules
/.pnp
.pnp.js

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# local env files
.env*.local

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts

# database
/data
*.db
*.db-journal

# drizzle
/drizzle
```

---

## Core Source Files

### src/app/layout.tsx

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Financial Calculator",
  description: "Financial and tax analysis tools",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
```

### src/app/page.tsx

```tsx
export default function Home() {
  return (
    <main className="container mx-auto p-8">
      <h1 className="text-4xl font-bold mb-4">Financial Calculator</h1>
      <p className="text-muted-foreground">
        Your financial and tax analysis tools
      </p>
    </main>
  );
}
```

### src/app/globals.css

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 221.2 83.2% 53.3%;
    --radius: 0.5rem;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

### src/lib/utils.ts

```typescript
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

### src/lib/db.ts

```typescript
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "@/db/schema";

const sqlite = new Database("./data/app.db");
export const db = drizzle(sqlite, { schema });
```

### src/db/schema.ts

```typescript
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const calculations = sqliteTable("calculations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type").notNull(),
  input: text("input").notNull(),
  result: text("result").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .$defaultFn(() => new Date()),
});
```

---

## Development Workflow

### First-Time Setup

```bash
# 1. Create project directory
mkdir my-financial-app
cd my-financial-app

# 2. Create all configuration files (listed above)

# 3. Create directory structure
mkdir -p src/app src/components/ui src/lib src/db public data

# 4. Build and start Docker container (installs all dependencies)
docker-compose up --build

# 5. Visit http://localhost:3000
```

### Daily Development

```bash
# Start development environment
docker-compose up

# Application runs at http://localhost:3000
# Edit files locally - changes auto-reload in browser

# Stop when done
docker-compose down
# or Ctrl+C
```

### Adding NPM Packages

```bash
# NEVER run npm install on local machine!
# Install inside container:
docker-compose exec app npm install <package-name>

# Restart to pick up changes
docker-compose restart app
```

### Adding shadcn/ui Components

```bash
# Add components (runs inside container)
docker-compose exec app npx shadcn@latest add button
docker-compose exec app npx shadcn@latest add card
docker-compose exec app npx shadcn@latest add input
docker-compose exec app npx shadcn@latest add label
docker-compose exec app npx shadcn@latest add table

# Components are added to src/components/ui/
# Edit them directly to customize
```

### Database Operations

```bash
# Generate migration from schema changes
docker-compose exec app npm run db:generate

# Run migrations
docker-compose exec app npm run db:migrate

# Open Drizzle Studio (database GUI)
docker-compose exec app npm run db:studio
# Visit http://localhost:4983
```

### Viewing Logs

```bash
# Follow logs in real-time
docker-compose logs -f app

# View last 100 lines
docker-compose logs --tail=100 app
```

### Accessing Container Shell

```bash
# Access container bash
docker-compose exec app sh

# Now you're inside the container
# Can run any commands: ls, cat, npm, etc.
```

### Rebuilding Container

```bash
# When Dockerfile changes or major dependency updates
docker-compose up --build

# Force clean rebuild
docker-compose build --no-cache
docker-compose up
```

---

## Production Deployment

### On Your Production Server

```bash
# 1. Copy project files to production server
# (via git, scp, rsync, etc.)

# 2. Build and start production container
docker-compose -f docker-compose.prod.yml up -d --build

# 3. View logs
docker-compose -f docker-compose.prod.yml logs -f app

# 4. Stop/restart
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d
```

### Updating Production

```bash
# Pull latest changes
git pull

# Rebuild and restart
docker-compose -f docker-compose.prod.yml up -d --build

# View logs to ensure successful start
docker-compose -f docker-compose.prod.yml logs -f app
```

### Database Backups

```bash
# Backup SQLite database
cp data/app.db data/app.db.backup

# Or create timestamped backup
cp data/app.db data/app.db.$(date +%Y%m%d_%H%M%S)

# Restore from backup
cp data/app.db.backup data/app.db
docker-compose restart app
```

---

## Common Commands Reference

### Docker Compose Commands

```bash
# Start services
docker-compose up                     # Start in foreground
docker-compose up -d                  # Start in background (detached)
docker-compose up --build             # Rebuild and start

# Stop services
docker-compose down                   # Stop and remove containers
docker-compose stop                   # Stop containers (don't remove)
docker-compose restart app            # Restart specific service

# View status
docker-compose ps                     # List running services
docker-compose logs app               # View logs
docker-compose logs -f app            # Follow logs (real-time)

# Execute commands
docker-compose exec app sh            # Shell access
docker-compose exec app npm install   # Run npm command

# Cleanup
docker-compose down -v                # Remove containers and volumes
docker system prune -a                # Clean up Docker (use carefully)
```

### NPM Commands (Inside Container)

```bash
# Install package
docker-compose exec app npm install <package>

# Install dev dependency
docker-compose exec app npm install -D <package>

# Update packages
docker-compose exec app npm update

# Run scripts
docker-compose exec app npm run dev
docker-compose exec app npm run build
docker-compose exec app npm run lint
```

### Database Commands

```bash
# Drizzle ORM commands
docker-compose exec app npm run db:generate    # Generate migration
docker-compose exec app npm run db:migrate     # Run migrations
docker-compose exec app npm run db:studio      # Open GUI (port 4983)

# Direct SQLite access
docker-compose exec app sqlite3 /app/data/app.db
```

---

## Architecture Benefits

### Single Container Advantages
- ✅ Simple deployment - one container to manage
- ✅ No network complexity - everything in one process
- ✅ Easier debugging - all logs in one place
- ✅ Lower resource usage - no orchestration overhead
- ✅ Perfect for low-volume applications

### Docker-First Approach
- ✅ Consistent environment (dev = prod)
- ✅ No "works on my machine" issues
- ✅ Easy to share and collaborate
- ✅ Simple deployment to any Docker host
- ✅ Isolation from host system

### Technology Choices
- ✅ **Next.js**: Full-stack in one framework
- ✅ **SQLite**: Zero configuration, file-based
- ✅ **Drizzle ORM**: Type-safe, excellent DX
- ✅ **Tailwind**: Rapid, consistent styling
- ✅ **shadcn/ui**: Beautiful, customizable components
- ✅ **TypeScript**: Type safety throughout

---

## Troubleshooting

### Port Already in Use

```bash
# Find what's using port 3000
lsof -i :3000

# Change port in docker-compose.yml
ports:
  - "3001:3000"  # Use different local port
```

### Hot Reload Not Working

Ensure `WATCHPACK_POLLING=true` is set in docker-compose.yml environment variables.

### Database Locked

```bash
# Stop all containers
docker-compose down

# Check for stale locks
rm data/app.db-journal

# Restart
docker-compose up
```

### Permission Issues with data/ folder

```bash
# Fix permissions
chmod -R 777 data/
```

### Container Won't Start

```bash
# View logs
docker-compose logs app

# Rebuild from scratch
docker-compose down
docker-compose build --no-cache
docker-compose up
```

---

## Next Steps

1. **Learn the Stack**: Familiarize yourself with Next.js App Router, Drizzle ORM, and shadcn/ui
2. **Build Your First Calculator**: Start with a simple mortgage or tax calculator
3. **Add Components**: Install shadcn/ui components as needed
4. **Database Integration**: Create schemas and API routes for data persistence
5. **Deploy**: Push to your production server and run with docker-compose

---

## Resources

- **Next.js Documentation**: https://nextjs.org/docs
- **Drizzle ORM**: https://orm.drizzle.team/
- **shadcn/ui**: https://ui.shadcn.com/
- **Tailwind CSS**: https://tailwindcss.com/docs
- **Recharts**: https://recharts.org/
- **Docker Documentation**: https://docs.docker.com/

---

## License

MIT (or your preferred license)

---

**Last Updated**: November 2024