# Milestone Coaches

An institute management system for coaching centres. Admins run the institute, faculty run their classes, and students follow their own progress, each with their own dashboard.

[![Watch the 1-minute walkthrough](docs/screenshots/walkthrough-poster.webp)](docs/walkthrough.mp4)

*Select the picture to watch the 1-minute walkthrough.*

## Features

**Admin**
- Enroll students, add faculty, and create batches
- Plan the weekly timetable, with a check that no teacher or batch is booked twice
- Set fee installments and record full or part payments
- Schedule exams and enter results
- See collections, attendance trends and overdue fees on one dashboard

**Faculty**
- Mark attendance for a whole class, then change the exceptions
- See monthly attendance reports for their own batches
- Schedule exams and enter marks for their own batches

**Student**
- See attendance, fees, timetable, upcoming exams and results
- Export results to PDF
- Ask Nova, an AI study companion, for explanations and practice questions

Everyone gets notifications for what needs their attention, can change their own password, and can use the app on a phone.

## Screenshots

| Admin dashboard | Results |
|---|---|
| ![Admin dashboard](docs/screenshots/admin-dashboard.webp) | ![Results](docs/screenshots/results.webp) |

| Fees and part payments | Weekly timetable |
|---|---|
| ![Fee management](docs/screenshots/fees.webp) | ![Timetable](docs/screenshots/timetable.webp) |

| Students | Student profile |
|---|---|
| ![Student list](docs/screenshots/students.webp) | ![Student profile](docs/screenshots/student-profile.webp) |

| Faculty: marking attendance | Student dashboard |
|---|---|
| ![Attendance](docs/screenshots/attendance.webp) | ![Student dashboard](docs/screenshots/student-dashboard.webp) |

| Nova, the AI study companion | Student fees |
|---|---|
| ![Nova chat](docs/screenshots/nova-chat.webp) | ![Student fees](docs/screenshots/student-fees.webp) |

<details>
<summary>More screens: sign in, faculty dashboard, phone</summary>

![Sign in](docs/screenshots/login.webp)
![Faculty dashboard](docs/screenshots/faculty-dashboard.webp)

<img src="docs/screenshots/mobile.webp" alt="Student dashboard on a phone" width="320">

</details>

All names and numbers in the screenshots are demo data.

## Quick start

You need Node.js 20 or later and a PostgreSQL database. A free one from [Neon](https://neon.tech) works.

```bash
git clone https://github.com/aaditya755/institute-management-system.git
cd institute-management-system
npm install
cp .env.example .env     # then fill in the values, see below
npm run db:push          # create the tables
npm run db:seed          # add demo data
npm run dev
```

Open <http://localhost:3000>.

> `npm run db:seed` deletes everything in the database first. Never run it on real data.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@milestone.com | Admin@123 |
| Faculty | priya@milestone.com | Faculty@123 |
| Student | arjun@milestone.com | Student@123 |

### Environment variables

| Name | Needed | What it is |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Yes | Random secret for sessions. Create one with `openssl rand -base64 32` |
| `NEXTAUTH_URL` | Yes | The address the app runs on, `http://localhost:3000` on your computer |
| `ADAPTION_API_KEY` | For Nova | API key from [Adaption](https://adaptionlabs.ai/app/auth) |
| `ADAPTION_MODEL` | No | Another Adaption model. Default: `glm-5.3-flash` |
| `NEXT_PUBLIC_TIME_ZONE` | No | Time zone of the institute. Default: `Asia/Kolkata` |

## Documentation

- [User guide](docs/USER_GUIDE.md): how admins, faculty and students use the app
- [Architecture](docs/ARCHITECTURE.md): code layout, database, sign-in and permissions
- [API reference](docs/API.md): every endpoint, who can call it and what it takes
- [Deployment](docs/DEPLOYMENT.md): putting it live on Vercel

## Built with

Next.js 14 (App Router), TypeScript, Prisma, PostgreSQL, NextAuth v5, Tailwind CSS, Radix UI, Recharts, Zod and Adaption AI.

## License

[MIT](LICENSE)
