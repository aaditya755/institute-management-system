import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

/**
 * The session, checked against the database so that a deleted account loses
 * access at once and a changed name shows up without signing in again.
 */
export const getServerSession = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true },
  });
  return user ? { ...session, user } : null;
});

/** Any signed-in user. "expired" stops the middleware from bouncing a stale cookie back here. */
export async function requireSession() {
  const session = await getServerSession();
  if (!session) redirect("/login?session=expired");
  return session;
}

export async function requireRole(role: "ADMIN" | "FACULTY" | "STUDENT") {
  const session = await requireSession();
  if (session.user.role !== role) redirect(`/${session.user.role.toLowerCase()}`);
  return session;
}
