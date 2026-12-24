# Milestone Coaches

Premium Institute Management System for Milestone Coaches.

Tagline: `Every Step Forward Counts`

Built with:
- Next.js 14 App Router
- TypeScript
- Prisma + PostgreSQL
- NextAuth v5
- Tailwind CSS
- Radix UI
- Recharts
- Adaption AI API

## Features

- Role-based dashboards for `Admin`, `Faculty`, and `Student`
- Student enrollment and profile management
- Faculty management and assignment tracking
- Batches with an editable weekly timetable and clash checks
- Attendance marking and monthly reports
- Fee installments, part payments, and overdue tracking
- Exam scheduling and result entry
- Student-facing academic analytics
- Notifications for fees, exams, and results
- Nova AI study companion for students

## Tech Stack

- Framework: `Next.js 14`
- Database: `PostgreSQL (Neon)`
- ORM: `Prisma`
- Auth: `NextAuth.js v5`
- UI: `Tailwind CSS + Radix UI`
- Forms: `react-hook-form + zod`
- Charts: `Recharts`
- Toasts: `sonner`
- Dates: `date-fns`
- Passwords: `bcryptjs`

## Environment Variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://user:password@host/db?sslmode=require"
NEXTAUTH_SECRET="your-secret"
NEXTAUTH_URL="http://localhost:3000"
ADAPTION_API_KEY="your-adaption-key"

NEXT_PUBLIC_APP_NAME="Milestone Coaches"
NEXT_PUBLIC_APP_TAGLINE="Every Step Forward Counts"
```

## Getting Started

Install dependencies:

```bash
npm install
```

Generate Prisma client:

```bash
npx prisma generate
```

Push schema to the database:

```bash
npm run db:push
```

Seed demo data:

```bash
npm run db:seed
```

Start the development server:

```bash
npm run dev
```

Open:

```txt
http://localhost:3000
```

## Default Login Credentials

These demo accounts come from `npm run db:seed`. New students and faculty are added by an admin, who gives them their first password. Everyone can change their own password under Settings in the top right menu.

| Role    | Email                | Password    |
|---------|----------------------|-------------|
| Admin   | admin@milestone.com  | Admin@123   |
| Faculty | priya@milestone.com  | Faculty@123 |
| Faculty | rahul@milestone.com  | Faculty@123 |
| Faculty | ananya@milestone.com | Faculty@123 |
| Student | arjun@milestone.com  | Student@123 |
| Student | sneha@milestone.com  | Student@123 |

## Database Setup

1. Create a project in [Neon](https://neon.tech)
2. Copy the connection string
3. Paste it into `DATABASE_URL`
4. Run:

```bash
npm run db:push
npm run db:seed
```

## Adaption AI Setup

1. Sign in to [Adaption](https://adaptionlabs.ai/app/auth) and create an API key
2. Add it to:

```env
ADAPTION_API_KEY="your-key"
```

## Production Deployment

1. Push this code to GitHub
2. Import the repository into Vercel
3. Add these environment variables in Vercel:
   - `DATABASE_URL`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL`
   - `ADAPTION_API_KEY`
   - `NEXT_PUBLIC_APP_NAME`
   - `NEXT_PUBLIC_APP_TAGLINE`
4. Set build command:

```bash
prisma generate && next build
```

5. Deploy
6. Run `npm run db:push` against the production database, before the first deploy and again after any change to `prisma/schema.prisma`
7. Create the first admin account:

```bash
ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="a-strong-password" npm run db:create-admin
```

Do not run `npm run db:seed` on a database with real data. It deletes everything first.

## Project Structure

```txt
src/
  app/
  components/
  hooks/
  lib/
  types/
prisma/
```

## Notes

- Keep `.env` out of Git
- Do not expose `DATABASE_URL`, `NEXTAUTH_SECRET`, or `ADAPTION_API_KEY`
- Rotate secrets before production if they were shared anywhere publicly

## License

Private project for Milestone Coaches.
