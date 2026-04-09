# ClaimKit

Insurance claim evidence organizer for consumers, public adjusters, and restoration contractors. Centralize photos, videos, receipts, incident timelines, damage inventories, communication logs, and exportable evidence packets so a claim is easy to present and update.

> **Important:** ClaimKit is an organization tool. It does not provide legal or insurance advice. It does not guarantee claim approval. Consult a licensed professional for guidance on your specific situation.

## Target Users

- **Homeowners & Renters** — Organize evidence for personal insurance claims
- **Public Adjusters** — Manage multiple claims with structured documentation
- **Restoration Professionals** — Track damage inventory and contractor communications

## Pricing

| Plan | Price | For |
|------|-------|-----|
| Personal Claim | $79 one-time | Single claim for homeowners/renters |
| Adjuster Starter | $49/month | Multiple claims for adjusters |
| Pro Team | $199/month | Team access for restoration companies |

## Features

### Core MVP
- **Claim Workspace** — Create and manage insurance claims with full details (policy, insurer, incident info)
- **Evidence Upload** — Upload photos, videos, receipts, PDFs, and email notes with room/category tagging
- **Incident Timeline** — Build a chronological timeline of events (incidents, inspections, repairs, communications)
- **Damage Inventory** — Room-by-room or category-by-category damage tracking with estimated values
- **Communication Log** — Track all interactions with insurers, adjusters, and contractors with follow-up reminders
- **Documentation Checklist** — Track missing documentation with priority levels and progress tracking
- **Evidence Export** — Download structured JSON export of all claim data with disclaimer
- **Shared Access** — Invite contractors, family members, or adjusters with role-based access tokens
- **Dark Mode** — Full light/dark mode support

### Technical
- Secure file handling with uuid-based filenames
- 50MB max file upload
- RESTful API with input validation (Zod)
- Sample data seeding for demos
- Responsive design with sidebar navigation

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Express.js, Node.js |
| Database | SQLite (better-sqlite3) + Drizzle ORM |
| Routing | wouter (hash-based for iframe compatibility) |
| Data Fetching | TanStack Query v5 |
| Forms | react-hook-form + Zod validation |
| File Upload | multer |
| Icons | lucide-react |
| Font | General Sans (Fontshare) |

## Getting Started

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
git clone https://github.com/<your-username>/claimkit.git
cd claimkit
npm install
```

### Development

```bash
npm run dev
```

The dev server starts on `http://localhost:5000` with hot module replacement.

### Production Build

```bash
npm run build
NODE_ENV=production node dist/index.cjs
```

## Project Structure

```
claimkit/
├── client/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   │   ├── app-sidebar.tsx
│   │   │   ├── claim-form.tsx
│   │   │   ├── stat-card.tsx
│   │   │   └── theme-provider.tsx
│   │   ├── pages/           # Page components
│   │   │   ├── dashboard.tsx
│   │   │   ├── claim-workspace.tsx
│   │   │   ├── evidence.tsx
│   │   │   ├── timeline.tsx
│   │   │   ├── inventory.tsx
│   │   │   ├── communications.tsx
│   │   │   ├── checklist.tsx
│   │   │   ├── export-page.tsx
│   │   │   └── sharing.tsx
│   │   ├── lib/             # Utilities
│   │   ├── hooks/           # Custom hooks
│   │   └── index.css        # Design tokens + Tailwind
│   └── index.html
├── server/
│   ├── routes.ts            # API routes
│   ├── storage.ts           # Database layer
│   └── index.ts             # Server entry
├── shared/
│   └── schema.ts            # Database schema + types
└── uploads/                 # Uploaded files (gitignored)
```

## API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user (auto-creates demo user) |

### Claims
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/claims` | List all claims |
| POST | `/api/claims` | Create claim |
| GET | `/api/claims/:id` | Get claim details |
| PATCH | `/api/claims/:id` | Update claim |
| DELETE | `/api/claims/:id` | Delete claim |

### Evidence Files
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/claims/:id/files` | Upload file (multipart) |
| GET | `/api/claims/:id/files` | List files (optional `?category=`) |
| DELETE | `/api/claims/:id/files/:fileId` | Delete file |
| GET | `/api/files/:fileName` | Serve uploaded file |

### Timeline, Inventory, Communications, Checklist, Sharing
All follow the same CRUD pattern under `/api/claims/:id/<resource>`.

### Special
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/claims/:id/export` | Export claim data as JSON |
| POST | `/api/claims/:id/seed` | Seed sample data for demo |

## Deployment

### Docker (Recommended)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY dist/ dist/
COPY uploads/ uploads/
EXPOSE 5000
CMD ["node", "dist/index.cjs"]
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment | development |

### Static Deploy

Build the frontend and deploy `dist/public/` to any static host. The backend must be running separately for API calls.

## Sample Data

Click "Add Sample Data" on any claim workspace to populate it with realistic demo data including:
- 4 timeline events (incident discovery through adjuster visit)
- 6 inventory items across multiple categories
- 3 communication log entries with adjusters and contractors
- 6 checklist items (mix of completed and pending)

## Security Notes

- File uploads use UUID-based filenames to prevent path traversal
- Input validation on all API endpoints via Zod
- File size limited to 50MB
- Production deployments should add authentication (Clerk recommended), HTTPS, rate limiting, and CORS configuration

## License

MIT
