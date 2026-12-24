import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import { feeTotals } from "@/lib/fees";
import prisma from "@/lib/prisma";
import { updateStudentSchema } from "@/lib/validation";

type Context = { params: { id: string } };

export const GET = route<Context>(async (_request, { params }) => {
  await requireUser("ADMIN");

  const student = await prisma.student.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { id: true, name: true, email: true, createdAt: true } },
      batch: { select: { id: true, name: true, subject: true } },
      attendance: { orderBy: { date: "desc" }, take: 30 },
      fees: { orderBy: { dueDate: "asc" }, include: { payments: true } },
      results: {
        include: { exam: { select: { id: true, name: true, subject: true, date: true, totalMarks: true } } },
        orderBy: { exam: { date: "desc" } },
      },
    },
  });
  if (!student) throw new ApiError(404, "Student not found");

  return NextResponse.json({ student, feeSummary: feeTotals(student.fees) });
});

export const PUT = route<Context>(async (request, { params }) => {
  await requireUser("ADMIN");
  const { name, email, password, batchId, ...details } = await parseBody(request, updateStudentSchema);
  const hashedPassword = password ? await bcrypt.hash(password, 10) : undefined;

  const student = await prisma.student.update({
    where: { id: params.id },
    data: {
      ...details,
      batch: { connect: { id: batchId } },
      user: { update: { name, email, password: hashedPassword } },
    },
    include: {
      user: { select: { name: true, email: true } },
      batch: { select: { id: true, name: true, subject: true } },
    },
  });
  return NextResponse.json({ student });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  await requireUser("ADMIN");
  const student = await prisma.student.findUnique({ where: { id: params.id }, select: { userId: true } });
  if (!student) throw new ApiError(404, "Student not found");
  await prisma.user.delete({ where: { id: student.userId } });
  return NextResponse.json({ success: true });
});
