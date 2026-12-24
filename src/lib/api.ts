import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth-helpers";

type Role = "ADMIN" | "FACULTY" | "STUDENT";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function toErrorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = String(error.meta?.target ?? "");
      const field = target.includes("email") ? "Email" : target.includes("rollNo") ? "Roll number" : "Record";
      return NextResponse.json({ error: `${field} already exists` }, { status: 409 });
    }
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }
    if (error.code === "P2003") {
      return NextResponse.json({ error: "A linked record does not exist or is still in use" }, { status: 409 });
    }
  }
  console.error(error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

/** Turns anything a route throws into a JSON response with a readable error. */
export function route<Context>(handler: (request: NextRequest, context: Context) => Promise<Response>) {
  return async (request: NextRequest, context: Context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      // Next.js throws its own signals, marked with a digest, and has to receive them.
      if (error instanceof Error && "digest" in error) throw error;
      return toErrorResponse(error);
    }
  };
}

/** The signed-in user, who must have one of the given roles (any role if none given). */
export async function requireUser(...roles: Role[]) {
  const session = await getServerSession();
  if (!session?.user) throw new ApiError(401, "Please sign in again");
  if (roles.length > 0 && !roles.includes(session.user.role)) {
    throw new ApiError(403, "You do not have access to this");
  }
  return session.user;
}

export async function parseBody<Schema extends z.ZodTypeAny>(
  request: NextRequest,
  schema: Schema,
): Promise<z.output<Schema>> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.join(".");
    throw new ApiError(400, field ? `${field}: ${issue.message}` : issue.message);
  }
  return parsed.data;
}

export function parseMonth(searchParams: URLSearchParams) {
  const month = Number(searchParams.get("month"));
  const year = Number(searchParams.get("year"));
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new ApiError(400, "month and year are required");
  }
  return { month, year };
}
