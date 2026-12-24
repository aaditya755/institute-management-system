# Architecture

One Next.js 14 app holds the pages and the API. Prisma connects it to PostgreSQL.

```mermaid
flowchart LR
  Browser --> Middleware[Middleware: role check]
  Middleware --> Pages[Pages]
  Browser --> API[API routes]
  Pages --> Prisma
  API --> Prisma
  Prisma --> DB[(PostgreSQL)]
  API -->|Nova chat| Adaption[Adaption AI]
```

## Code layout

```txt
prisma/
  schema.prisma       database tables
  seed.ts             demo data (deletes everything first)
  create-admin.ts     creates the first admin on a real database
src/
  middleware.ts       sends each role to its own area
  app/(auth)/         sign-in page
  app/(dashboard)/    admin, faculty, student and account pages
  app/api/            API routes
  components/         forms, tables, charts, chat and layout
  hooks/useChatbot.ts Nova chat state
  lib/
    auth.ts           NextAuth setup
    auth-helpers.ts   session check against the database
    api.ts            role check, input parsing and error responses
    access.ts         which batches and exams a user may touch
    validation.ts     Zod schemas for all input
    schedule.ts       timetable clash check
    fees.ts           balances and collections
    dates.ts          dates in the institute's time zone
```

## Database

```mermaid
erDiagram
  User ||--o| Student : "is"
  User ||--o| Faculty : "is"
  Faculty ||--o{ Batch : teaches
  Faculty ||--o{ Timetable : teaches
  Faculty ||--o{ Exam : runs
  Batch ||--o{ Student : has
  Batch ||--o{ Timetable : has
  Batch ||--o{ Exam : has
  Batch ||--o{ Attendance : has
  Student ||--o{ Attendance : has
  Student ||--o{ Fee : owes
  Fee ||--o{ Payment : "paid by"
  Exam ||--o{ Result : has
  Student ||--o{ Result : gets
```

- A student has one attendance record per batch and day, and one result per exam.
- Each payment is its own row, so a fee can be paid in parts. Older fees marked paid before the `Payment` table existed have no rows and count as fully paid.

## Sign-in and permissions

Passwords are hashed with bcrypt. NextAuth keeps the session in an encrypted cookie (JWT). Access is checked in three places:

1. **Middleware** redirects signed-out visitors to the sign-in page, and keeps each role in its own area.
2. **Every page and API route** loads the user from the database again, so a deleted account loses access at once.
3. **Data checks** in `lib/access.ts` limit faculty to their own batches and exams. Students can only read their own records.

## Choices worth knowing

- **Payments** lock the fee row, so a double click cannot record the same payment twice.
- **Dates** follow the institute's time zone, not the server's. Set it with `NEXT_PUBLIC_TIME_ZONE`.
- **Nova** is called from the server, so the API key never reaches the browser. The student's name, batch and subject are sent to Adaption with each question.
