# CodeMechanic

> Zero-setup, multi-genre 2D game creation sandbox for desktop web browsers

## 🎮 About

CodeMechanic is a browser-based game development platform that allows users to:
- Design custom pixel-art sprites
- Define vector hitbox masks
- Configure physics and economy parameters via interactive UI
- Instantly playtest and share creations
- Remix existing projects

## 🏗️ Architecture

The system follows a strict decoupled layered architecture:

```
React 18 UI Overlay
    ↓ Emits Validated Events
Type-Safe Event Bus (Zustand + Zod)
    ↓ Consumes Runtime Changes
Phaser 3 Game Engine
```

## 📁 Project Structure

```
codemechanic/
├── src/
│   ├── schemas/           # Zod validation schemas
│   │   └── projectSchemas.ts
│   ├── types/             # TypeScript type definitions
│   └── ...
├── src/app/api/            # Authenticated profile and project APIs
├── src/db/schema.sql       # PostgreSQL schema (apply to your provider)
├── src/lib/db.ts           # Server-only PostgreSQL connection
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── README.md
```

## ⚙️ Tech Stack

- **Frontend**: React 18+, Next.js, Tailwind CSS, Phaser 3
- **State Management**: Zustand
- **Validation**: Zod
- **Authentication**: Netlify Identity
- **Database**: PostgreSQL (Neon or any managed provider)
- **Deployment**: Netlify

## 🚀 Getting Started

### Prerequisites

- Node.js 20.9+
- npm or yarn
- A Netlify site with Identity enabled, and a PostgreSQL database
  (e.g. Neon via Netlify's database integration) with `DATABASE_URL`
  configured in Netlify's environment variables

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Stavros-H/CodeMechanic.git
cd CodeMechanic
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

Guests can build and playtest without an account; saving requires signing
in through Netlify Identity. In local development, point the widget and
API at a deployed site's Identity endpoint (see `.env.example`).

> The editor and gameplay views are still being built. Sprite file storage
> and the complete project-saving workflow are not yet implemented.

## Authentication and Database

Netlify Identity manages CodeMechanic accounts. The sign-in and sign-up
pages open the Netlify Identity widget; API routes verify the Identity JWT
against the site's Identity endpoint before touching the database.
PostgreSQL stores profiles, projects, and likes; authenticated API routes
enforce ownership checks.

The schema is in `src/db/schema.sql` — apply it to your database provider
once (Netlify → Neon: use the database integration, then run the schema
against the pooled connection string). Sprite file storage is a later
feature; this database schema stores project data, not uploaded image
files.

## 📝 Validation Schemas

The Zod schemas in `src/schemas/projectSchemas.ts` provide:

- Type-safe project data structures
- Validation before API calls
- Server-side validation in API routes
- Comprehensive type definitions for TypeScript

### Example Usage

```typescript
import { ProjectSchema, CreateProjectSchema } from '@/schemas/projectSchemas';

// Validate incoming project data
const parsedProject = ProjectSchema.parse(projectData);

// Validate project creation
const parsedCreate = CreateProjectSchema.parse(newProject);
```

## 🔒 Security Features

- **Ownership checks**: API routes verify the signed-in Netlify Identity user
- **Unique Constraints**: Prevent duplicate likes
- **Server-only database access**: PostgreSQL credentials are never exposed to the browser
- **Validation**: Zod schemas ensure data integrity

## 📞 License

MIT
