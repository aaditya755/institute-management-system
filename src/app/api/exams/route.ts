import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { facultyExams, requireBatchAccess } from "@/lib/access";
import { parseBody, requireUser, route } from "@/lib/api";
import { fromDateKey } from "@/lib/dates";
import prisma from "@/lib/prisma";
import { examSchema } from "@/lib/validation";

export const GET = route(async (request) => {
  const user = await requireUser("ADMIN", "FACULTY");
  const { searchParams } = new URL(request.url);

  const where: Prisma.ExamWhereInput =
    user.role === "FACULTY"
      ? facultyExams(user.id)
      : {
          batchId: searchParams.get("batchId") ?? undefined,
          facultyId: searchParams.get("facultyId") ?? undefined,
        };

  const exams = await prisma.exam.findMany({
    where,
    include: {
      batch: {
        select: {
          id: true,
          name: true,
          students: {
            select: { id: true, rollNo: true, user: { select: { name: true } } },
            orderBy: { rollNo: "asc" },
          },
        },
      },
      faculty: { select: { id: true, user: { select: { name: true } } } },
      results: { select: { id: true, studentId: true, marksObtained: true, remarks: true } },
    },
    orderBy: { date: "desc" },
  });

  return NextResponse.json({ exams });
});

export const POST = route(async (request) => {
  const user = await requireUser("ADMIN", "FACULTY");
  const data = await parseBody(request, examSchema);
  const batch = await requireBatchAccess(user, data.batchId);

  const exam = await prisma.exam.create({
    data: { ...data, date: fromDateKey(data.date), facultyId: batch.facultyId },
  });
  return NextResponse.json({ exam }, { status: 201 });
});
