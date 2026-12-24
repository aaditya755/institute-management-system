# Deployment

These steps use [Vercel](https://vercel.com) for the app and [Neon](https://neon.tech) for the database. Any host that runs Next.js and any PostgreSQL database will do.

## First deployment

1. **Create the database.** Make a project in Neon and copy its connection string.
2. **Create the tables** from your computer, with `DATABASE_URL` in `.env` set to that database:

   ```bash
   npm run db:push
   ```

3. **Create the first admin.** Do not use `db:seed` here, because it deletes everything and adds accounts with publicly known passwords.

   ```bash
   ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="a-strong-password" npm run db:create-admin
   ```

4. **Import the repository in Vercel** and set the build command to `prisma generate && next build`.
5. **Add the environment variables** from the [README](../README.md#environment-variables). Set `NEXTAUTH_URL` to the live address, such as `https://your-app.vercel.app`. If it stays on `http://localhost:3000`, signing out sends people to their own computer.
6. **Deploy**, then sign in with the admin account.

If visitors are asked for a Vercel login, turn off Vercel Authentication under Settings → Deployment Protection, or add your own domain.

## Updating

Pushing to `main` deploys to production. If `prisma/schema.prisma` changed, run `npm run db:push` against the live database first. Stop if it warns about data loss.

A new environment variable value only applies after the next deployment.

## Security checklist

- Keep `.env` out of Git.
- Use a different `NEXTAUTH_SECRET` in production than on your computer.
- Replace any key that was ever shared in a chat, a commit or a screenshot.
- Check that no demo account exists on the live database.

## Problems

| What you see | Likely cause |
|---|---|
| "Nova is not configured" | `ADAPTION_API_KEY` is missing |
| "Nova is temporarily unavailable" | The key is wrong or out of credit, or Adaption is down. The Vercel log has the details |
| Errors on fees and dashboards after an update | `npm run db:push` was not run on the live database |
| Signing out opens `localhost` | `NEXTAUTH_URL` is not the live address |
