import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";
import { createFacultySchema } from "@/lib/validation";

export const GET = route(async () => {
  const user = await requireUser("ADMIN", "FACULTY");

  const faculty = await prisma.faculty.findMany({
    where: user.role === "FACULTY" ? { userId: user.id } : undefined,
    include: {
      user: { select: { name: true, email: true } },
      batches: { select: { id: true, name: true } },
    },
    orderBy: { joinedAt: "desc" },
  });

  return NextResponse.json({ faculty: faculty.map((item) => ({ ...item, batchCount: item.batches.length })) });
});

export const POST = route(async (request) => {
  await requireUser("ADMIN");
  const { name, email, password, ...details } = await parseBody(request, createFacultySchema);
  const hashedPassword = await bcrypt.hash(password, 10);

  const faculty = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { name, email, password: hashedPassword, role: "FACULTY" } });
    return tx.faculty.create({
      data: { ...details, userId: user.id },
      include: { user: { select: { name: true, email: true } } },
    });
  });
  return NextResponse.json({ faculty }, { status: 201 });
});
