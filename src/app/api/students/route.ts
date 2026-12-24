import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";
import { createStudentSchema } from "@/lib/validation";

const studentSummary = {
  user: { select: { name: true, email: true } },
  batch: { select: { name: true, subject: true } },
};

export const GET = route(async (request) => {
  await requireUser("ADMIN");
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() ?? "";
  const page = Math.max(1, Math.trunc(Number(searchParams.get("page"))) || 1);
  const limit = Math.min(500, Math.max(1, Math.trunc(Number(searchParams.get("limit"))) || 10));

  const contains = { contains: search, mode: "insensitive" as const };
  const where: Prisma.StudentWhereInput = {
    batchId: searchParams.get("batchId") || undefined,
    ...(search ? { OR: [{ rollNo: contains }, { user: { name: contains } }, { user: { email: contains } }] } : {}),
  };

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { enrolledAt: "desc" },
      include: studentSummary,
    }),
    prisma.student.count({ where }),
  ]);

  return NextResponse.json({ students, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

export const POST = route(async (request) => {
  await requireUser("ADMIN");
  const { name, email, password, ...details } = await parseBody(request, createStudentSchema);
  const hashedPassword = await bcrypt.hash(password, 10);

  const student = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { name, email, password: hashedPassword, role: "STUDENT" } });
    return tx.student.create({ data: { ...details, userId: user.id }, include: studentSummary });
  });
  return NextResponse.json({ student }, { status: 201 });
});
